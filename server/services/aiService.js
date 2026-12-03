import { GoogleGenAI, Type } from '@google/genai';

const MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite'
];

/**
 * Sends policy text to Gemini and gets back structured JSON analysis
 */
export async function analyzeLegalText(documentText) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing in server/.env');
  }

  const ai = new GoogleGenAI({ apiKey });

  // Trim to 15,000 chars so Gemini processes in 2-4 seconds instead of 30+
 // Preserve both the opening clauses and the bottom dispute/arbitration clauses
  let processedText = documentText;
  if (documentText.length > 24000) {
    const head = documentText.slice(0, 12000);
    const tail = documentText.slice(-12000);
    processedText = `${head}\n\n[...middle boilerplate omitted...]\n\n${tail}`;
  }

  const prompt = `Analyze this legal text (Terms of Service or Privacy Policy) for consumer-rights risks:
---
${processedText}
---`;

  const config = {
    thinkingConfig: { thinkingBudget: 0 },
    systemInstruction: `You are an expert consumer-rights legal auditor.
Evaluate the agreement on a scale of 0-100 (100 = completely consumer-friendly, 0 = predatory).
Return the top 5 most important consumer risks categorized into:
1. Data Monetization & Tracking
2. Dispute & Legal Rights Waiver
3. Billing & Dark Patterns
4. Content Ownership & IP

Rules:
- High severity: Mandatory binding arbitration, class-action waivers, selling sensitive user data, perpetual IP transfer.
- Medium severity: Targeted ads based on behavioral data, unilateral policy changes without notice.
- Low severity: Standard crash logging, cookies for authentication.
- For every flag, supply the EXACT verbatim quote copied directly from the text as proof.`,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        fairnessScore: { type: Type.INTEGER },
        summary: { type: Type.STRING },
        flags: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                enum: [
                  'Data Monetization & Tracking',
                  'Dispute & Legal Rights Waiver',
                  'Billing & Dark Patterns',
                  'Content Ownership & IP'
                ]
              },
              severity: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
              title: { type: Type.STRING },
              explanation: { type: Type.STRING },
              verbatimQuote: { type: Type.STRING }
            },
            required: ['category', 'severity', 'title', 'explanation', 'verbatimQuote']
          }
        }
      },
      required: ['fairnessScore', 'summary', 'flags']
    }
  };

  let lastError;

  for (const model of MODELS) {
    try {
      const isLite = model.includes('lite');

const response = await ai.models.generateContent({
  model: model,
  contents: prompt,
  config: {
    responseMimeType: 'application/json',
    responseSchema: analysisSchema,
    ...(!isLite && { thinkingConfig: { thinkingBudget: 0 } })
  }
});

      return JSON.parse(response.text);
    } catch (error) {
      lastError = error;
      if (error.message?.includes('503') || error.message?.includes('UNAVAILABLE')) {
        console.warn(`⚠️ ${model} overloaded (503). Trying next model...`);
        continue;
      }
      throw new Error(`AI Analysis failed: ${error.message}`);
    }
  }

  throw new Error(`AI Analysis failed across all models: ${lastError.message}`);
}
