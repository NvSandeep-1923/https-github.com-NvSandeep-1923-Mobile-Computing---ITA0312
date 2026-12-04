import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.ts';

let cachedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!env.geminiApiKey) return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export interface TrafficBriefInput {
  mode: 'traffic_summary' | 'route_comparison';
  contextData: unknown;
}

export async function generateTrafficBrief(input: TrafficBriefInput): Promise<string> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const systemInstruction =
    'You are the TrafficConnect Mobility Analyst. Summarize ONLY the retrieved traffic corridors, incidents, or route comparison metrics provided in the user JSON payload. ' +
    'NEVER invent coordinates, road closures, incidents, speeds, or travel times not present in the input. ' +
    'Mention clearly if the input states isDemo=true. Keep the response concise (3-4 crisp sentences) and actionable for a driver or commuter.';

  const prompt =
    input.mode === 'route_comparison'
      ? `Compare these retrieved route options and explain why the recommended route is best based strictly on the provided numbers and conditions:\n${JSON.stringify(input.contextData)}`
      : `Summarize the current traffic situation and key incidents based strictly on this retrieved snapshot:\n${JSON.stringify(input.contextData)}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
    },
  });

  return (response.text ?? '').trim() || 'No summary generated.';
}
