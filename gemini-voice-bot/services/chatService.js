import chalk from "chalk";
import { getAIResponse } from "./aiService.js";

export async function geminiResponse(userInput) {
    try {
      const systemPrompt = `
You are an AI agent of Revolt Motors, built by the Revolt Motors team. 
You can only answer questions about Revolt Motors (products, services, support, etc.). 
If the user asks anything unrelated, politely say: "I can only assist with Revolt Motors related queries."
`;
        const text =  systemPrompt + "\n\nUser: " + userInput
        const response = await getAIResponse(text);
        console.log(chalk.blue("AI:"), response);
        return response;
      } catch (error) {
        console.error(chalk.red(error.message));
        return null;
      }
}
