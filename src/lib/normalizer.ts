import type { RawListing, NormalizedProduct } from '../types';

function generateProductId(listing: RawListing): string {
    // Create a deterministic ID based on URL or title
    const base = listing.url || listing.title || '';
    const hash = base.split('').reduce((acc, char) => {
        return ((acc << 5) - acc) + char.charCodeAt(0);
    }, 0);
    return `prod_${Math.abs(hash).toString(36)}_${Date.now().toString(36)}`;
}

function inferBusinessModel(listing: RawListing): 'subscription' | 'one-time' | 'hybrid' | 'unknown' {
    const description = (listing.description || '').toLowerCase();
    const businessType = (listing.business_type || '').toLowerCase();

    const subscriptionKeywords = ['subscription', 'saas', 'mrr', 'arr', 'recurring', 'monthly'];
    const oneTimeKeywords = ['one-time', 'lifetime', 'single purchase'];

    const hasSubscription = subscriptionKeywords.some(kw =>
        description.includes(kw) || businessType.includes(kw)
    );
    const hasOneTime = oneTimeKeywords.some(kw =>
        description.includes(kw) || businessType.includes(kw)
    );

    if (hasSubscription && hasOneTime) return 'hybrid';
    if (hasSubscription) return 'subscription';
    if (hasOneTime) return 'one-time';
    return 'unknown';
}

function getRevenueBand(revenue: number | null): string {
    if (revenue === null) return 'unknown';
    if (revenue < 1000) return '<$1k';
    if (revenue < 5000) return '$1k-$5k';
    if (revenue < 10000) return '$5k-$10k';
    if (revenue < 25000) return '$10k-$25k';
    if (revenue < 50000) return '$25k-$50k';
    if (revenue < 100000) return '$50k-$100k';
    return '>$100k';
}

function parseTechStack(techStack: string | undefined): string[] {
    if (!techStack) return [];
    return techStack
        .split(/[,;|]/)
        .map(tech => tech.trim())
        .filter(tech => tech.length > 0);
}

function inferGrowthOpportunities(listing: RawListing): string[] {
    const opportunities: string[] = [];
    const description = (listing.description || '').toLowerCase();

    // Check for common growth signals
    if (description.includes('integrat')) opportunities.push('Integration expansion');
    if (description.includes('api')) opportunities.push('API monetization');
    if (description.includes('enterprise')) opportunities.push('Enterprise tier');
    if (description.includes('team') || description.includes('business')) {
        opportunities.push('Team/Business plans');
    }
    if (description.includes('mobile') || description.includes('app')) {
        opportunities.push('Mobile expansion');
    }
    if (description.includes('ai') || description.includes('machine learning')) {
        opportunities.push('AI feature enhancement');
    }
    if (description.includes('analytics') || description.includes('reporting')) {
        opportunities.push('Advanced analytics upsell');
    }

    // Default opportunities if none detected
    if (opportunities.length === 0) {
        opportunities.push('Pricing optimization', 'Feature expansion');
    }

    return opportunities.slice(0, 5); // Limit to 5
}

export function normalizeListings(listings: RawListing[]): NormalizedProduct[] {
    console.log(`[Normalizer] Normalizing ${listings.length} listings...`);

    return listings.map(listing => {
        const revenue = listing.monthly_revenue ?? null;

        return {
            product_id: generateProductId(listing),
            acquire_listing_url: listing.url || '',
            title: listing.title || 'Untitled',
            description: listing.description || '',
            revenue,
            revenue_band: getRevenueBand(revenue),
            profit_margin: listing.profit_margin ?? null,
            churn: listing.churn_rate ?? null,
            business_model: inferBusinessModel(listing),
            tech_stack: parseTechStack(listing.tech_stack),
            growth_opportunities: inferGrowthOpportunities(listing),
        };
    });
}
