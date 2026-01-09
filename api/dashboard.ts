import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDashboardData } from '../src/lib/firestore';

export default async function handler(
    _req: VercelRequest,
    res: VercelResponse
) {
    try {
        const data = await getDashboardData();

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        console.error('[Dashboard API] Error:', error);

        return res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
}
