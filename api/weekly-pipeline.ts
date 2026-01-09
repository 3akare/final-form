import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchListings } from '../src/lib/fetcher';
import { normalizeListings } from '../src/lib/normalizer';
import { scoreAndRank, selectTop3, toSnapshot } from '../src/lib/scorer';
import { analyzeTopProducts } from '../src/lib/analyzer';
import { saveWeeklyRun, saveProductSnapshots, saveAnalyses } from '../src/lib/firestore';
import { ensureDatabase, createPagesForProducts } from '../src/lib/notion';
import { sendWeeklyDigest, sendFailureAlert } from '../src/lib/email';
import type { WeeklyRun } from '../src/types';

const MAX_RETRIES = 3;

async function withRetry<T>(fn: () => Promise<T>, name: string): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            console.log(`[Pipeline] ${name} - attempt ${attempt}/${MAX_RETRIES}`);
            return await fn();
        } catch (error) {
            lastError = error as Error;
            console.error(`[Pipeline] ${name} failed (attempt ${attempt}):`, error);

            if (attempt < MAX_RETRIES) {
                await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
            }
        }
    }

    throw lastError;
}

export default async function handler(
    req: VercelRequest,
    res: VercelResponse
) {
    // Verify this is a cron job or authorized request
    const authHeader = req.headers.authorization;
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
        // Allow without auth in development
        if (process.env.NODE_ENV === 'production') {
            return res.status(401).json({ error: 'Unauthorized' });
        }
    }

    const runDate = new Date().toISOString().split('T')[0];
    const runId = `run_${Date.now().toString(36)}`;
    const emailTo = process.env.EMAIL_TO;

    console.log(`[Pipeline] Starting weekly run: ${runId} (${runDate})`);

    try {
        // Step 1: Fetch listings
        const rawListings = await withRetry(
            () => fetchListings(),
            'Fetch listings'
        );
        console.log(`[Pipeline] Fetched ${rawListings.length} listings`);

        // Step 2: Normalize
        const normalized = normalizeListings(rawListings);
        console.log(`[Pipeline] Normalized ${normalized.length} products`);

        // Step 3: Score and rank
        const scored = scoreAndRank(normalized);
        const top3 = selectTop3(scored);
        console.log(`[Pipeline] Selected top 3 products`);

        // Step 4: Create snapshots
        const snapshots = top3.map(p => toSnapshot(p, runDate));

        // Step 5: Save snapshots to Firestore
        await withRetry(
            () => saveProductSnapshots(snapshots),
            'Save snapshots'
        );

        // Step 6: Gemini analysis
        const analyses = await withRetry(
            () => analyzeTopProducts(snapshots),
            'Gemini analysis'
        );

        // Step 7: Save analyses to Firestore
        await withRetry(
            () => saveAnalyses(analyses),
            'Save analyses'
        );

        // Step 8: Create Notion pages
        let notionPageIds = new Map<string, string>();
        try {
            const databaseId = await ensureDatabase();
            notionPageIds = await createPagesForProducts(databaseId, snapshots, analyses, runDate);

            // Update analyses with Notion page IDs
            for (const analysis of analyses) {
                const pageId = notionPageIds.get(analysis.product_id);
                if (pageId) {
                    analysis.notion_page_id = pageId;
                }
            }
        } catch (error) {
            console.error('[Pipeline] Notion integration failed:', error);
            // Continue without Notion - partial success
        }

        // Step 9: Save weekly run metadata
        const weeklyRun: WeeklyRun = {
            run_id: runId,
            run_date: runDate,
            listing_count: rawListings.length,
            top_product_ids: snapshots.map(p => p.product_id),
            status: notionPageIds.size === 3 ? 'success' : 'partial',
        };

        await withRetry(
            () => saveWeeklyRun(weeklyRun),
            'Save weekly run'
        );

        // Step 10: Send email digest
        if (emailTo) {
            const products = snapshots.map(p => ({
                title: p.title,
                revenue: p.revenue,
                margin: p.profit_margin,
                score: p.score,
                notionUrl: notionPageIds.get(p.product_id)
                    ? `https://notion.so/${notionPageIds.get(p.product_id)?.replace(/-/g, '')}`
                    : undefined,
            }));

            await sendWeeklyDigest(emailTo, runDate, products);
        }

        console.log(`[Pipeline] Completed successfully: ${runId}`);

        return res.status(200).json({
            success: true,
            run_id: runId,
            run_date: runDate,
            listing_count: rawListings.length,
            top_products: snapshots.map(p => ({ title: p.title, score: p.score })),
        });

    } catch (error) {
        console.error('[Pipeline] Fatal error:', error);

        // Send failure alert
        if (emailTo) {
            await sendFailureAlert(
                emailTo,
                runDate,
                error instanceof Error ? error.message : String(error)
            );
        }

        // Try to save failed run
        try {
            const failedRun: WeeklyRun = {
                run_id: runId,
                run_date: runDate,
                listing_count: 0,
                top_product_ids: [],
                status: 'failed',
                error_message: error instanceof Error ? error.message : String(error),
            };
            await saveWeeklyRun(failedRun);
        } catch {
            // Ignore save failure
        }

        return res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
}
