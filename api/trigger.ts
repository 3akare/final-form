import type { VercelRequest, VercelResponse } from '@vercel/node';

// Proxy to weekly-pipeline for manual triggering
export default async function handler(
    req: VercelRequest,
    res: VercelResponse
) {
    // Import dynamically to avoid cold start issues
    const { default: weeklyPipeline } = await import('./weekly-pipeline');

    console.log('[Trigger] Manual pipeline trigger received');

    return weeklyPipeline(req, res);
}
