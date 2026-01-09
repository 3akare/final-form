import type { ProductSnapshot } from '../types';

export function productSummaryPrompt(product: ProductSnapshot): string {
    return `You are a SaaS business analyst. Analyze this product listing and provide a concise summary.

PRODUCT:
Title: ${product.title}
Description: ${product.description}
Revenue: $${product.revenue?.toLocaleString() || 'Unknown'}/month
Profit Margin: ${product.profit_margin ? `${product.profit_margin}%` : 'Unknown'}
Business Model: ${product.business_model}
Tech Stack: ${product.tech_stack.join(', ') || 'Unknown'}

RESPOND WITH EXACTLY THREE SECTIONS (use these exact headers):

## What It Does
[1-2 sentences explaining the core product function]

## Why People Pay
[1-2 sentences on the value proposition and customer pain point solved]

## Why It's Working Now
[1-2 sentences on market timing, trends, or competitive advantages]

Keep each section under 50 words. Be specific, not generic.`;
}

export function competitiveLandscapePrompt(product: ProductSnapshot): string {
    return `You are a market research analyst. Analyze the competitive landscape for this SaaS product.

PRODUCT:
Title: ${product.title}
Description: ${product.description}
Industry: ${product.tech_stack.join(', ') || 'General SaaS'}

RESPOND WITH EXACTLY THREE SECTIONS (use these exact headers):

## Category
[Name the specific SaaS category this fits into]

## Market Saturation
[Low/Medium/High and why in 1-2 sentences]

## Why Incumbents Win
[1-2 sentences on what established players do well and the barriers to entry]

Keep each section under 40 words. Be analytical and specific.`;
}

export function cashflowRationalePrompt(product: ProductSnapshot): string {
    return `You are a cash-flow focused investor. Evaluate this SaaS business for cash-flow potential.

PRODUCT:
Title: ${product.title}
Revenue: $${product.revenue?.toLocaleString() || 'Unknown'}/month
Profit Margin: ${product.profit_margin ? `${product.profit_margin}%` : 'Unknown'}
Churn: ${product.churn ? `${product.churn}%` : 'Unknown'}
Business Model: ${product.business_model}
Growth Opportunities: ${product.growth_opportunities.join(', ')}

RESPOND WITH EXACTLY THREE SECTIONS (use these exact headers):

## Revenue Quality
[1-2 sentences on revenue predictability, diversification, and sustainability]

## Expansion Potential
[1-2 sentences on upsell/cross-sell opportunities and pricing leverage]

## Retention Strength
[1-2 sentences on customer stickiness and churn risk]

Keep each section under 40 words. Focus on cash-flow implications.`;
}

export function implementationPlanPrompt(product: ProductSnapshot): string {
    return `You are a senior full-stack developer. Create a 7-day implementation plan to clone this SaaS product using React + Firebase.

PRODUCT TO CLONE:
Title: ${product.title}
Description: ${product.description}
Tech Stack: ${product.tech_stack.join(', ') || 'Unknown'}
Key Features: Infer from description

Create a detailed, actionable 7-day plan using these EXACT headers:

## Day 1: Architecture
- Data models (Firestore collections)
- API contracts (endpoints needed)
- Component hierarchy
- Third-party integrations needed

## Day 2-3: Core Feature Build
- Main functionality implementation
- React components to build
- Firebase integrations (Auth, Firestore, Storage)
- Key user flows

## Day 4: Auth, Billing, Webhooks
- Authentication setup (Firebase Auth)
- Stripe integration for billing
- Webhook handlers needed
- Customer portal features

## Day 5: Edge Cases & Failure Modes
- Error handling strategy
- Rate limiting
- Input validation
- Offline support considerations

## Day 6: Differentiation Features
- What to add that competitors lack
- Unique value propositions to build
- AI/automation opportunities
- Integration opportunities

## Day 7: Deployment & Validation
- Deployment checklist (Vercel/Firebase)
- Testing strategy
- Monitoring setup
- Launch validation steps

For each day, provide 4-6 specific, actionable tasks. Be technical and precise.`;
}

export function riskFactorsPrompt(product: ProductSnapshot): string {
    return `You are a due diligence analyst. Identify risks for acquiring this SaaS business.

PRODUCT:
Title: ${product.title}
Description: ${product.description}
Revenue: $${product.revenue?.toLocaleString() || 'Unknown'}/month
Churn: ${product.churn ? `${product.churn}%` : 'Unknown'}
Tech Stack: ${product.tech_stack.join(', ') || 'Unknown'}

List the top 5 risks in this EXACT format:

## Risk Factors

1. **[Risk Name]**: [1 sentence explanation]
2. **[Risk Name]**: [1 sentence explanation]
3. **[Risk Name]**: [1 sentence explanation]
4. **[Risk Name]**: [1 sentence explanation]
5. **[Risk Name]**: [1 sentence explanation]

Focus on: technical debt, market risks, customer concentration, platform dependencies, and competitive threats.`;
}
