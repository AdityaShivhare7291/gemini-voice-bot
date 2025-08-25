import axios from "axios";
import chalk from "chalk";

const apiKey = process.env.GOOGLE_APPLICATION_CREDENTIALS;

export async function detectLanguage(text) {
    try {
        const url = `https://translation.googleapis.com/language/translate/v2/detect?key=${apiKey}`;
        const response = await axios.post(url, { q: text });
        const detection = response.data.data.detections[0][0];
        console.log(chalk.red('language'), detection.language)
        return detection.language;
    } catch(e) {
        console.log("error", e)
    }
}
