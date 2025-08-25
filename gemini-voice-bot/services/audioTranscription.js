import chalk from "chalk";
import ora from "ora";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const GOOGLE_API_KEY = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const SPEECH_API_URL = `https://speech.googleapis.com/v1/speech:recognize?key=${GOOGLE_API_KEY}`;

export async function transcribeAudio(bufferChunks) {
    const spinner = ora("Transcribing audio...").start();

    try {
        if (!Array.isArray(bufferChunks) || !bufferChunks.every(Buffer.isBuffer)) {
            throw new Error("Expected an array of Buffer chunks.");
        }

        const fullAudioBuffer = Buffer.concat(bufferChunks);
        const audioBytes = fullAudioBuffer.toString("base64");

        const requestBody = {
            config: {
                encoding: "WEBM_OPUS",
                sampleRateHertz: 48000,
                languageCode: "en-US",
                alternativeLanguageCodes: ["hi-IN"],
                enableAutomaticPunctuation: true,
            },
            audio: {
                content: audioBytes,
            },
        };

        const response = await axios.post(SPEECH_API_URL, requestBody);
        const results = response.data.results || [];

        const transcript = results
            .map(r => r.alternatives?.[0]?.transcript || "")
            .join("\n");

        spinner.succeed("Transcription completed.");
        console.log(chalk.green("User:"), transcript);

        return transcript;
    } catch (error) {
        spinner.fail("Transcription failed.");
        console.error(chalk.red("Error in transcription:"), error.response?.data || error.message);
        throw error;
    }
}

export async function synthesizeText(text, languageCode = "en-US") {
  console.log("text to synthesize", text)
  const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${GOOGLE_API_KEY}`;

  const requestBody = {
    input: { text },
    voice: {
      languageCode: languageCode, // e.g., "en-US", "hi-IN"
      ssmlGender: "NEUTRAL",
    },
    audioConfig: { audioEncoding: "MP3" },
  };

  try {
    const response = await axios.post(url, requestBody);

    // response.data.audioContent is base64 encoded
    const audioContent = response.data.audioContent;
    const buffer = Buffer.from(audioContent, "base64");

    return buffer;
  } catch (err) {
    console.error("❌ Error synthesizing speech:", err.response?.data || err.message);
  }
}

