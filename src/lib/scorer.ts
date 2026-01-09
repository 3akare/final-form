import type { NormalizedProduct, ScoredProduct, ProductSnapshot } from '../types';

/**
 * Cash-flow scoring formula (deterministic):
 * 
 * score = 
 *   normalized_MRR * 0.35
 * + profit_margin * 0.30
 * + subscription_model * 0.15
 * + simplicity_score * 0.10
 * + competition_density_inverse * 0.10
 */

// MRR normalization: $10k+ = 1.0, $0 = 0.0
function normalizeMRR(revenue: number | null): number {
    if (revenue === null || revenue <= 0) return 0;
    return Math.min(revenue / 10000, 1.0);
}

// Profit margin: already 0-100, convert to 0-1
function normalizeMargin(margin: number | null): number {
    if (margin === null || margin <= 0) return 0;
    return Math.min(margin / 100, 1.0);
}

// Subscription = 1, Hybrid = 0.7, One-time/Unknown = 0
function getSubscriptionScore(model: NormalizedProduct['business_model']): number {
    switch (model) {
        case 'subscription': return 1.0;
        case 'hybrid': return 0.7;
        default: return 0;
    }
}

// Simplicity: inferred from tech stack size and description complexity
function inferSimplicityScore(product: NormalizedProduct): number {
    let score = 0.5; // baseline

    // Fewer technologies = simpler
    const techCount = product.tech_stack.length;
    if (techCount <= 2) score += 0.3;
    else if (techCount <= 4) score += 0.1;
    else score -= 0.1;

    // Shorter description often means simpler product
    const descLength = product.description.length;
    if (descLength < 200) score += 0.1;
    else if (descLength > 500) score -= 0.1;

    // Modern stack bonuses (easier to maintain)
    const modernTech = ['react', 'next', 'vue', 'firebase', 'vercel', 'supabase'];
    const hasModerrn = product.tech_stack.some(t =>
        modernTech.some(m => t.toLowerCase().includes(m))
    );
    if (hasModerrn) score += 0.1;

    return Math.max(0, Math.min(1, score));
}

// Competition: inferred from industry (placeholder - could use Gemini later)
function inferCompetitionScore(product: NormalizedProduct): number {
    const desc = product.description.toLowerCase();

    // High competition industries
    const highCompetition = ['social media', 'crm', 'email marketing', 'project management'];
    // Low competition niches
    const lowCompetition = ['specific industry', 'niche', 'specialized', 'unique'];

    if (highCompetition.some(k => desc.includes(k))) return 0.3;
    if (lowCompetition.some(k => desc.includes(k))) return 0.8;

    return 0.5; // default medium competition
}

export function scoreProduct(product: NormalizedProduct): ScoredProduct {
    const mrr_score = normalizeMRR(product.revenue);
    const margin_score = normalizeMargin(product.profit_margin);
    const subscription_score = getSubscriptionScore(product.business_model);
    const simplicity_score = inferSimplicityScore(product);
    const competition_score = inferCompetitionScore(product);

    const score =
        mrr_score * 0.35 +
        margin_score * 0.30 +
        subscription_score * 0.15 +
        simplicity_score * 0.10 +
        competition_score * 0.10;

    return {
        ...product,
        score: Math.round(score * 100) / 100, // 2 decimal places
        score_breakdown: {
            mrr_score: Math.round(mrr_score * 100) / 100,
            margin_score: Math.round(margin_score * 100) / 100,
            subscription_score,
            simplicity_score: Math.round(simplicity_score * 100) / 100,
            competition_score: Math.round(competition_score * 100) / 100,
        },
    };
}

export function scoreAndRank(products: NormalizedProduct[]): ScoredProduct[] {
    console.log(`[Scorer] Scoring ${products.length} products...`);

    const scored = products.map(scoreProduct);

    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);

    console.log(`[Scorer] Top 3 scores: ${scored.slice(0, 3).map(p => p.score).join(', ')}`);

    return scored;
}

export function selectTop3(products: ScoredProduct[]): ScoredProduct[] {
    return products.slice(0, 3);
}

export function toSnapshot(product: ScoredProduct, snapshotDate: string): ProductSnapshot {
    return {
        product_id: product.product_id,
        acquire_listing_url: product.acquire_listing_url,
        title: product.title,
        description: product.description,
        revenue: product.revenue,
        revenue_band: product.revenue_band,
        profit_margin: product.profit_margin,
        churn: product.churn,
        business_model: product.business_model,
        tech_stack: product.tech_stack,
        growth_opportunities: product.growth_opportunities,
        snapshot_date: snapshotDate,
        score: product.score,
    };
}
