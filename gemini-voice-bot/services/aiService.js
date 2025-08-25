import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GENERATION_CONFIG, SAFETY_SETTINGS } from "../config/aiConfig.js";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: process.env.MODEL_NAME });

const chat = model.startChat({
  generationConfig: GENERATION_CONFIG,
  safetySettings: SAFETY_SETTINGS,
  history: [],
});

/**
 * Get AI response for given input text
 * @param {string} userInput - User's message
 * @returns {Promise<string>} - AI response text
 */
export async function getAIResponse(userInput) {
  try {
    const result = await chat.sendMessage(userInput);
    if (result.error) {
      throw new Error(result.error.message);
    }
    return result.response.text();
  } catch (error) {
    throw new Error(`AI Error: ${error.message}`);
  }
}
