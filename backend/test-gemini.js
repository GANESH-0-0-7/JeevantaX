
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

try {
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: "Explain what Java Spring Boot is in two simple sentences.",
  });

  console.log("Gemini API is working!");
  console.log("Response:", response.text);
} catch (error) {
  console.error("Gemini API Error:", error.message);
}
