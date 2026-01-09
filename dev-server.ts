/**
 * Local development server for testing API routes
 * Run with: bun run dev:server
 */

const mockDashboardData = {
    last_run: {
        run_id: 'run_local_test',
        run_date: new Date().toISOString().split('T')[0],
        listing_count: 5,
        top_product_ids: ['prod_1', 'prod_2', 'prod_3'],
        status: 'success' as const,
    },
    top_products: [
        {
            product_id: 'prod_1',
            title: 'AI-Powered Email Analytics SaaS',
            description: 'B2B email analytics platform helping sales teams track engagement and optimize outreach.',
            revenue: 4200,
            profit_margin: 74,
            score: 0.78,
            acquire_listing_url: 'https://acquire.com/startup/example-1',
            business_model: 'subscription',
            tech_stack: ['React', 'Node.js', 'PostgreSQL'],
        },
        {
            product_id: 'prod_2',
            title: 'Remote Team Check-in Tool',
            description: 'Async standup and check-in tool for remote teams with Slack integration.',
            revenue: 2100,
            profit_margin: 86,
            score: 0.72,
            acquire_listing_url: 'https://acquire.com/startup/example-2',
            business_model: 'subscription',
            tech_stack: ['Next.js', 'Firebase'],
        },
        {
            product_id: 'prod_3',
            title: 'Invoice Automation for Freelancers',
            description: 'Simple invoicing and payment tracking with recurring billing support.',
            revenue: 1500,
            profit_margin: 80,
            score: 0.65,
            acquire_listing_url: 'https://acquire.com/startup/example-3',
            business_model: 'subscription',
            tech_stack: ['React', 'Stripe'],
        },
    ],
    analyses: [
        { product_id: 'prod_1', product_summary: 'Mock analysis for testing', notion_page_id: null },
        { product_id: 'prod_2', product_summary: 'Mock analysis for testing', notion_page_id: null },
        { product_id: 'prod_3', product_summary: 'Mock analysis for testing', notion_page_id: null },
    ],
    history: [
        { run_id: 'run_local_test', run_date: new Date().toISOString().split('T')[0], listing_count: 5, top_product_ids: [], status: 'success' as const },
    ],
};

const server = Bun.serve({
    port: 3001,
    async fetch(req) {
        const url = new URL(req.url);

        // CORS headers
        const headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Content-Type': 'application/json',
        };

        // Handle CORS preflight
        if (req.method === 'OPTIONS') {
            return new Response(null, { headers });
        }

        // Dashboard API
        if (url.pathname === '/api/dashboard') {
            return new Response(JSON.stringify({
                success: true,
                data: mockDashboardData,
            }), { headers });
        }

        // Trigger API (mock)
        if (url.pathname === '/api/trigger') {
            console.log('[Dev Server] Pipeline trigger received (mock mode)');
            return new Response(JSON.stringify({
                success: true,
                run_id: `run_${Date.now().toString(36)}`,
                run_date: new Date().toISOString().split('T')[0],
                listing_count: 5,
                top_products: mockDashboardData.top_products.map(p => ({ title: p.title, score: p.score })),
            }), { headers });
        }

        // 404
        return new Response(JSON.stringify({ error: 'Not found' }), {
            status: 404,
            headers
        });
    },
});

console.log(`🚀 Dev API server running at http://localhost:${server.port}`);
console.log('   Endpoints:');
console.log('   - GET  /api/dashboard');
console.log('   - POST /api/trigger');
