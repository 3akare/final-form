import { Client } from '@notionhq/client';
import type { ProductSnapshot, Analysis } from '../types';

let notion: Client | null = null;

export function getNotionClient(): Client {
    if (notion) return notion;

    const token = process.env.NOTION_TOKEN;
    if (!token) {
        throw new Error('Missing NOTION_TOKEN environment variable');
    }

    notion = new Client({ auth: token });
    return notion;
}

export async function createDatabase(parentPageId: string): Promise<string> {
    const client = getNotionClient();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await client.databases.create({
        parent: { type: 'page_id', page_id: parentPageId },
        title: [{ type: 'text', text: { content: 'Final Form - Product Analysis' } }],
        properties: {
            Name: { title: {} },
            Revenue: { number: { format: 'dollar' } },
            Margin: { number: { format: 'percent' } },
            Churn: { number: { format: 'percent' } },
            Score: { number: { format: 'number' } },
            'Listing URL': { url: {} },
            'Business Model': {
                select: {
                    options: [
                        { name: 'subscription', color: 'green' },
                        { name: 'one-time', color: 'blue' },
                        { name: 'hybrid', color: 'yellow' },
                        { name: 'unknown', color: 'gray' },
                    ],
                },
            },
            'Run Date': { date: {} },
        },
    } as Parameters<typeof client.databases.create>[0]);

    console.log(`[Notion] Created database: ${response.id}`);
    return response.id;
}

function createRichText(content: string): Array<{
    type: 'text';
    text: { content: string };
}> {
    // Notion has a 2000 character limit per text block
    const chunks = [];
    for (let i = 0; i < content.length; i += 2000) {
        chunks.push({
            type: 'text' as const,
            text: { content: content.slice(i, i + 2000) },
        });
    }
    return chunks;
}

function createToggleBlock(title: string, content: string) {
    return {
        object: 'block' as const,
        type: 'toggle' as const,
        toggle: {
            rich_text: [{ type: 'text' as const, text: { content: title } }],
            children: [
                {
                    object: 'block' as const,
                    type: 'paragraph' as const,
                    paragraph: {
                        rich_text: createRichText(content),
                    },
                },
            ],
        },
    };
}

export async function createProductPage(
    databaseId: string,
    product: ProductSnapshot,
    analysis: Analysis,
    runDate: string
): Promise<string> {
    const client = getNotionClient();

    const response = await client.pages.create({
        parent: { database_id: databaseId },
        properties: {
            Name: {
                title: [{ type: 'text', text: { content: product.title } }],
            },
            Revenue: { number: product.revenue },
            Margin: { number: product.profit_margin ? product.profit_margin / 100 : null },
            Churn: { number: product.churn ? product.churn / 100 : null },
            Score: { number: product.score },
            'Listing URL': { url: product.acquire_listing_url || null },
            'Business Model': { select: { name: product.business_model } },
            'Run Date': { date: { start: runDate } },
        },
        children: [
            // Header
            {
                object: 'block',
                type: 'heading_1',
                heading_1: {
                    rich_text: [{ type: 'text', text: { content: '📊 Analysis Overview' } }],
                },
            },
            // Product Summary
            {
                object: 'block',
                type: 'heading_2',
                heading_2: {
                    rich_text: [{ type: 'text', text: { content: '🎯 Product Summary' } }],
                },
            },
            {
                object: 'block',
                type: 'paragraph',
                paragraph: {
                    rich_text: createRichText(analysis.product_summary),
                },
            },
            // Competitive Landscape
            {
                object: 'block',
                type: 'heading_2',
                heading_2: {
                    rich_text: [{ type: 'text', text: { content: '🏆 Competitive Landscape' } }],
                },
            },
            {
                object: 'block',
                type: 'paragraph',
                paragraph: {
                    rich_text: createRichText(analysis.competitive_landscape),
                },
            },
            // Cash-Flow Rationale
            {
                object: 'block',
                type: 'heading_2',
                heading_2: {
                    rich_text: [{ type: 'text', text: { content: '💰 Cash-Flow Rationale' } }],
                },
            },
            {
                object: 'block',
                type: 'paragraph',
                paragraph: {
                    rich_text: createRichText(analysis.cashflow_rationale),
                },
            },
            // Risk Factors
            {
                object: 'block',
                type: 'heading_2',
                heading_2: {
                    rich_text: [{ type: 'text', text: { content: '⚠️ Risk Factors' } }],
                },
            },
            {
                object: 'block',
                type: 'paragraph',
                paragraph: {
                    rich_text: createRichText(analysis.risk_factors),
                },
            },
            // Implementation Plan Header
            {
                object: 'block',
                type: 'heading_1',
                heading_1: {
                    rich_text: [{ type: 'text', text: { content: '🛠️ 7-Day Implementation Plan' } }],
                },
            },
            // Implementation Plan Toggles
            createToggleBlock('Day 1: Architecture', analysis.implementation_plan.day1_architecture),
            createToggleBlock('Day 2-3: Core Feature Build', analysis.implementation_plan.day2_3_core_build),
            createToggleBlock('Day 4: Auth, Billing, Webhooks', analysis.implementation_plan.day4_auth_billing),
            createToggleBlock('Day 5: Edge Cases & Failure Modes', analysis.implementation_plan.day5_edge_cases),
            createToggleBlock('Day 6: Differentiation Features', analysis.implementation_plan.day6_differentiation),
            createToggleBlock('Day 7: Deployment & Validation', analysis.implementation_plan.day7_deployment),
        ],
    });

    console.log(`[Notion] Created page for ${product.title}: ${response.id}`);
    return response.id;
}

export async function createPagesForProducts(
    databaseId: string,
    products: ProductSnapshot[],
    analyses: Analysis[],
    runDate: string
): Promise<Map<string, string>> {
    const pageIds = new Map<string, string>();

    for (const product of products) {
        const analysis = analyses.find(a => a.product_id === product.product_id);
        if (!analysis) {
            console.warn(`[Notion] No analysis found for ${product.product_id}`);
            continue;
        }

        try {
            const pageId = await createProductPage(databaseId, product, analysis, runDate);
            pageIds.set(product.product_id, pageId);
        } catch (error) {
            console.error(`[Notion] Failed to create page for ${product.title}:`, error);
        }
    }

    return pageIds;
}

export async function ensureDatabase(): Promise<string> {
    let databaseId = process.env.NOTION_DATABASE_ID;

    if (!databaseId || databaseId === '') {
        const parentPageId = process.env.NOTION_PARENT_PAGE_ID;
        if (!parentPageId) {
            throw new Error('Either NOTION_DATABASE_ID or NOTION_PARENT_PAGE_ID must be set');
        }
        databaseId = await createDatabase(parentPageId);
    }

    return databaseId;
}
