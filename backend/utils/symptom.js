import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3.6-flash"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const symptom = async (desc) => {
  const prompt = `
You are an experienced medical AI assistant.

A patient reports:

${desc}

Return ONLY this format:

🩺 Possible Causes
• Cause 1
• Cause 2

💊 Recommended Actions
• Action 1
• Action 2

⚠️ Emergency Signs
• Sign 1
• Sign 2

Keep the answer below 250 words.
`;

  let lastError;

  for (const model of MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
        });
        if (response?.text) {
          return response.text;
        }
      } catch (error) {
        lastError = error;
        const status = error?.status ?? error?.code;
        const isTransient = status === 503 || status === 429;
        const isModelUnavailable = status === 404;
        console.error(`Gemini Error (${model}, attempt ${attempt}):`, error?.message || error);

        if (!isTransient && !isModelUnavailable) {
          throw error;
        }
        if (isModelUnavailable) {
          break;
        }
        if (attempt < 2) {
          await sleep(800 * attempt);
        }
      }
    }
  }

  throw lastError;
};
