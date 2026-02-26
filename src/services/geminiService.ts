import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const brandingService = {
  async analyzePersona(data: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this personal branding data and provide a structured persona model including a refined UVP and tone description: ${JSON.stringify(data)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            refinedUVP: { type: Type.STRING },
            toneDescription: { type: Type.STRING },
            strategicAdvice: { type: Type.STRING },
            targetAudienceInsights: { type: Type.STRING }
          },
          required: ["refinedUVP", "toneDescription", "strategicAdvice", "targetAudienceInsights"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  },

  async generateContent(type: string, persona: any, context: string) {
    const prompt = `As a personal branding assistant for ${persona.name}, generate a ${type} draft. 
    Persona: ${persona.uvp}. 
    Tone: ${persona.tone_description}. 
    Context/Topic: ${context}.
    Focus on demonstrating expertise and thought leadership.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });
    return response.text;
  },

  async analyzeTone(trainingContent: string[]) {
    const prompt = `Analyze the following content pieces and describe the unique communication style, tone, and recurring patterns: \n\n${trainingContent.join("\n---\n")}`;
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });
    return response.text;
  },

  async analyzeCompetitor(competitorName: string, userPersona: any) {
    const prompt = `Analyze the personal brand of ${competitorName} and compare it with ${userPersona.name}'s brand (${userPersona.uvp}). 
    Identify their strengths, weaknesses, and suggest a strategy for ${userPersona.name} to differentiate.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { tools: [{ googleSearch: {} }] }
    });
    return response.text;
  },

  async generateMultiFormat(sourceContent: string, formats: string[], persona: any) {
    const prompt = `Based on this source content: "${sourceContent}", generate content in the following formats: ${formats.join(", ")}. 
    Maintain the persona: ${persona.uvp} and tone: ${persona.tone_description}.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING },
              content: { type: Type.STRING }
            },
            required: ["type", "content"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  },

  async analyzeSentimentAndDraftResponse(interaction: any, persona: any) {
    const prompt = `Analyze the sentiment of this interaction: "${interaction.content}" from ${interaction.user_name} on ${interaction.platform}. 
    Then, draft a response that aligns with this persona: ${persona.uvp} and tone: ${persona.tone_description}.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentiment: { type: Type.STRING },
            suggestedResponse: { type: Type.STRING }
          },
          required: ["sentiment", "suggestedResponse"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  },

  async scrapeUrlForTone(url: string) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the writing style and tone of the content at this URL: ${url}`,
      config: { tools: [{ urlContext: {} }] }
    });
    return response.text;
  }
};
