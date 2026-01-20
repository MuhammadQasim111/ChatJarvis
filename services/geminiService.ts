
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { SYSTEM_PROMPT } from "../constants";

const getAI = () => {
  const apiKey = process.env.API_KEY?.trim() || '';
  return new GoogleGenAI({ apiKey });
};

export interface StreamResult {
  text?: string;
  groundingChunks?: any[];
}

export async function* chatWithJarvisStream(
  message: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  isAutonomous: boolean = false
) {
  const ai = getAI();
  // Standardize on the most reliable Gemini 3 models
  const modelName = isAutonomous ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';

  const contents = [
    ...history.map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }]
    })),
    {
      role: 'user',
      parts: [{ text: message }]
    }
  ];

  try {
    const responseStream = await ai.models.generateContentStream({
      model: modelName,
      contents: contents as any,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        topP: 0.95,
        tools: isAutonomous ? [{ googleSearch: {} }] : undefined,
      }
    });

    for await (const chunk of responseStream) {
      const text = chunk.text;
      const grounding = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
      
      if (text || grounding) {
        yield { text, groundingChunks: grounding };
      }
    }
  } catch (error: any) {
    console.error("STARK UPLINK ERROR DETECTED:", error);
    // Log specific details to help the user identify missing API keys or wrong models
    if (error.message?.includes('401') || error.message?.includes('API_KEY')) {
      console.warn("DIAGNOSTIC: API Key is missing or invalid in process.env.API_KEY.");
    }
    throw error;
  }
}
