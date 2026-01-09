import type { ProductSnapshot, Analysis, ImplementationPlan } from '../types';
import { generateContent } from './gemini';
import {
    productSummaryPrompt,
    competitiveLandscapePrompt,
    cashflowRationalePrompt,
    implementationPlanPrompt,
    riskFactorsPrompt,
} from './prompts';

function parseImplementationPlan(text: string): ImplementationPlan {
    const sections = {
        day1_architecture: '',
        day2_3_core_build: '',
        day4_auth_billing: '',
        day5_edge_cases: '',
        day6_differentiation: '',
        day7_deployment: '',
    };

    // Extract sections using regex
    const day1Match = text.match(/## Day 1:[\s\S]*?(?=## Day 2|$)/i);
    const day23Match = text.match(/## Day 2-3:[\s\S]*?(?=## Day 4|$)/i);
    const day4Match = text.match(/## Day 4:[\s\S]*?(?=## Day 5|$)/i);
    const day5Match = text.match(/## Day 5:[\s\S]*?(?=## Day 6|$)/i);
    const day6Match = text.match(/## Day 6:[\s\S]*?(?=## Day 7|$)/i);
    const day7Match = text.match(/## Day 7:[\s\S]*$/i);

    if (day1Match) sections.day1_architecture = day1Match[0].trim();
    if (day23Match) sections.day2_3_core_build = day23Match[0].trim();
    if (day4Match) sections.day4_auth_billing = day4Match[0].trim();
    if (day5Match) sections.day5_edge_cases = day5Match[0].trim();
    if (day6Match) sections.day6_differentiation = day6Match[0].trim();
    if (day7Match) sections.day7_deployment = day7Match[0].trim();

    return sections;
}

export async function analyzeProduct(product: ProductSnapshot): Promise<Analysis> {
    console.log(`[Analyzer] Analyzing product: ${product.title}`);

    let totalTokens = 0;

    // Generate all analyses
    const [summaryRes, landscapeRes, cashflowRes, planRes, riskRes] = await Promise.all([
        generateContent(productSummaryPrompt(product)),
        generateContent(competitiveLandscapePrompt(product)),
        generateContent(cashflowRationalePrompt(product)),
        generateContent(implementationPlanPrompt(product)),
        generateContent(riskFactorsPrompt(product)),
    ]);

    totalTokens = summaryRes.tokensUsed + landscapeRes.tokensUsed +
        cashflowRes.tokensUsed + planRes.tokensUsed + riskRes.tokensUsed;

    console.log(`[Analyzer] Total tokens used for ${product.title}: ${totalTokens}`);

    return {
        product_id: product.product_id,
        product_summary: summaryRes.text,
        competitive_landscape: landscapeRes.text,
        cashflow_rationale: cashflowRes.text,
        risk_factors: riskRes.text,
        implementation_plan: parseImplementationPlan(planRes.text),
        created_at: new Date().toISOString(),
    };
}

export async function analyzeTopProducts(products: ProductSnapshot[]): Promise<Analysis[]> {
    console.log(`[Analyzer] Starting analysis for ${products.length} products...`);

    const analyses: Analysis[] = [];

    for (const product of products) {
        try {
            const analysis = await analyzeProduct(product);
            analyses.push(analysis);

            // Delay between products to respect rate limits
            if (products.indexOf(product) < products.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        } catch (error) {
            console.error(`[Analyzer] Failed to analyze ${product.title}:`, error);
            // Create partial analysis on failure
            analyses.push({
                product_id: product.product_id,
                product_summary: 'Analysis failed',
                competitive_landscape: 'Analysis failed',
                cashflow_rationale: 'Analysis failed',
                risk_factors: 'Analysis failed',
                implementation_plan: {
                    day1_architecture: 'Analysis failed',
                    day2_3_core_build: 'Analysis failed',
                    day4_auth_billing: 'Analysis failed',
                    day5_edge_cases: 'Analysis failed',
                    day6_differentiation: 'Analysis failed',
                    day7_deployment: 'Analysis failed',
                },
                created_at: new Date().toISOString(),
            });
        }
    }

    console.log(`[Analyzer] Completed ${analyses.length} analyses`);
    return analyses;
}
