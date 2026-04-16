import { GoogleGenAI, Type } from "@google/genai";

const getApiKey = () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY' || key === '') {
    return null;
  }
  return key;
};

const apiKey = getApiKey();
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export interface ExtractedInfo {
  name?: string;
  address?: string;
  city?: string;
  pin?: string;
  country?: string;
  gender?: 'Male' | 'Female';
  hobbies?: string[];
}

export async function extractInfo(userInput: string, currentStep: string): Promise<ExtractedInfo> {
  if (!ai) {
    console.error("Gemini API key is missing. Please check your .env file.");
    return {};
  }
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are an information extraction assistant.
    The user is answering a question to fill a form. 
    Current target field: ${currentStep}.
    User input: "${userInput}".
    
    Task:
    1. The user is likely directly answering the question for "${currentStep}". If the input is a single word or short phrase that fits "${currentStep}", extract it.
    2. If the user provided other information (name, address, city, pin, country, gender, hobbies), extract those too.
    3. For "gender", if the user says "Male" or "Female", extract it even without the word "gender".
    4. For "hobbies", extract all hobbies mentioned as an array of strings. 
       - Prefer these exact strings if they match: "Cricket", "Badminton", "Football", "Tennis", "Swimming".
       - If the user mentions others, extract them as well.
    5. If the user just said "hi", "hello", or other filler without providing any form info, return an empty object {}.
    6. Return ONLY a valid JSON object.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          address: { type: Type.STRING },
          city: { type: Type.STRING },
          pin: { type: Type.STRING },
          country: { type: Type.STRING },
          gender: { type: Type.STRING, enum: ['Male', 'Female'] },
          hobbies: { 
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
        },
      },
    },
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Failed to parse Gemini response", e);
    return {};
  }
}

export async function getNextQuestion(formData: ExtractedInfo, nextField: string, lastInputHadInfo: boolean): Promise<string> {
  if (!ai) {
    return `Please specify your ${nextField}. (Note: Gemini API key is missing)`;
  }
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `You are a concise form assistant. 
    Next field: ${nextField}.
    
    Instructions:
    - Be extremely brief. 
    - Just ask for the field directly. 
    - Example: "Specify your ${nextField}." or "What is your ${nextField}?"
    - If gender, mention (Male/Female).
    - If hobbies, mention (Cricket/Badminton). Mention they can choose multiple.`,
    config: {
      systemInstruction: "You are Vocman concierge, a concise assistant. Use as few words as possible. Do not use flowery language.",
    }
  });

  return response.text || `Specify ${nextField}.`;
}
