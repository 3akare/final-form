import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI: GoogleGenerativeAI | null = null;

export function getGeminiClient(): GoogleGenerativeAI {
    if (genAI) return genAI;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('Missing GEMINI_API_KEY environment variable');
    }

    genAI = new GoogleGenerativeAI(apiKey);
    return genAI;
}

export interface GeminiResponse {
    text: string;
    tokensUsed: number;
}

export async function generateContent(prompt: string): Promise<GeminiResponse> {
    const client = getGeminiClient();
    const model = client.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
        },
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Approximate token count (rough estimate)
    const tokensUsed = Math.ceil((prompt.length + text.length) / 4);

    return { text, tokensUsed };
}

export async function generateContentBatch(prompts: string[]): Promise<GeminiResponse[]> {
    // Execute prompts sequentially to avoid rate limits
    const results: GeminiResponse[] = [];

    for (const prompt of prompts) {
        try {
            const result = await generateContent(prompt);
            results.push(result);
            // Small delay between requests
            await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error) {
            console.error('[Gemini] Batch request failed:', error);
            results.push({ text: '', tokensUsed: 0 });
        }
    }

    return results;
}
