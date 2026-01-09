import { ApifyClient } from 'apify-client';
import type { RawListing } from '../types';

// Mock data for development/testing
const MOCK_LISTINGS: RawListing[] = [
    {
        url: 'https://acquire.com/startup/example-saas-1',
        title: 'AI-Powered Email Analytics SaaS',
        description: 'B2B email analytics platform helping sales teams track engagement and optimize outreach. 2 years old with strong retention.',
        asking_price: 85000,
        monthly_revenue: 4200,
        monthly_profit: 3100,
        profit_margin: 74,
        churn_rate: 3.5,
        tech_stack: 'React, Node.js, PostgreSQL, AWS',
        industry: 'Sales & Marketing',
        business_type: 'SaaS',
    },
    {
        url: 'https://acquire.com/startup/example-saas-2',
        title: 'Subscription Box Management Platform',
        description: 'All-in-one platform for subscription box businesses. Handles orders, shipping, and customer management.',
        asking_price: 120000,
        monthly_revenue: 6800,
        monthly_profit: 4500,
        profit_margin: 66,
        churn_rate: 5.2,
        tech_stack: 'Vue.js, Python, MongoDB, GCP',
        industry: 'E-commerce',
        business_type: 'SaaS',
    },
    {
        url: 'https://acquire.com/startup/example-saas-3',
        title: 'Remote Team Check-in Tool',
        description: 'Async standup and check-in tool for remote teams. Integrates with Slack and Teams.',
        asking_price: 45000,
        monthly_revenue: 2100,
        monthly_profit: 1800,
        profit_margin: 86,
        churn_rate: 2.1,
        tech_stack: 'Next.js, Firebase, Vercel',
        industry: 'Productivity',
        business_type: 'SaaS',
    },
    {
        url: 'https://acquire.com/startup/example-saas-4',
        title: 'Invoice Automation for Freelancers',
        description: 'Simple invoicing and payment tracking for freelancers. Recurring billing support.',
        asking_price: 35000,
        monthly_revenue: 1500,
        monthly_profit: 1200,
        profit_margin: 80,
        churn_rate: 4.0,
        tech_stack: 'React, Express, Stripe, PostgreSQL',
        industry: 'Finance',
        business_type: 'SaaS',
    },
    {
        url: 'https://acquire.com/startup/example-saas-5',
        title: 'Social Media Scheduling Tool',
        description: 'Schedule and analyze social media posts across platforms. AI caption suggestions.',
        asking_price: 75000,
        monthly_revenue: 3800,
        monthly_profit: 2600,
        profit_margin: 68,
        churn_rate: 6.5,
        tech_stack: 'Angular, Django, PostgreSQL, Heroku',
        industry: 'Marketing',
        business_type: 'SaaS',
    },
];

export async function fetchListings(): Promise<RawListing[]> {
    const useMockData = process.env.USE_MOCK_DATA === 'true';

    if (useMockData) {
        console.log('[Fetcher] Using mock data');
        return MOCK_LISTINGS;
    }

    const apifyToken = process.env.APIFY_TOKEN;

    if (!apifyToken) {
        console.log('[Fetcher] No Apify token, falling back to mock data');
        return MOCK_LISTINGS;
    }

    try {
        console.log('[Fetcher] Fetching from Apify...');
        const client = new ApifyClient({ token: apifyToken });

        // Run the Acquire.com scraper actor
        const run = await client.actor('apify/acquire-com-scraper').call({
            maxItems: 50,
            categories: ['saas', 'software'],
        });

        // Fetch results from the default dataset
        const { items } = await client.dataset(run.defaultDatasetId).listItems();

        const listings: RawListing[] = items.map((item: Record<string, unknown>) => ({
            url: (item.url as string) || '',
            title: (item.title as string) || '',
            description: (item.description as string) || '',
            asking_price: item.askingPrice as number | undefined,
            monthly_revenue: item.monthlyRevenue as number | undefined,
            monthly_profit: item.monthlyProfit as number | undefined,
            profit_margin: item.profitMargin as number | undefined,
            churn_rate: item.churnRate as number | undefined,
            tech_stack: item.techStack as string | undefined,
            industry: item.industry as string | undefined,
            business_type: item.businessType as string | undefined,
        }));

        console.log(`[Fetcher] Fetched ${listings.length} listings from Apify`);
        return listings;
    } catch (error) {
        console.error('[Fetcher] Apify fetch failed, using mock data:', error);
        return MOCK_LISTINGS;
    }
}
