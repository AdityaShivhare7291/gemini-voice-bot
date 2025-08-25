//import { runChat } from "./services/chatService.js";
import { WebSocketServer } from "ws";
import { transcribeAudio } from "./services/audioTranscription.js";
import { geminiResponse } from "./services/chatService.js";
import { detectLanguage } from "./services/detectLanguage.js";
import { synthesizeText } from "./services/audioTranscription.js";
import fs from "fs";

// Define event types as a frozen object (enum-like)
const WSEvents = Object.freeze({
    START: "start",
    DATA: "data",
    END: "end",
    ERROR: "error",   // extra suggestion
    HEARTBEAT: "heartbeat" // keep connection alive
  });


function addToArrayInMapObject(storageMap, key, data) {
    // Check if the key already exists in the Map
    // console.log("mapped",{storageMap, key, data} )
    if (!storageMap.has(key)) {
        // If not, set an empty array for this key
        storageMap.set(key, []);
    }
    // Get the array and add the data to it
    storageMap.get(key).push(data);
    console.log(`Added data to key '${key}'. Current state:`, storageMap.get(key));
}

const myMapObject = new Map();
const userObject = new Map();

const wss = new WebSocketServer({ port: 8080 });
let idx = 0;

async function processData (ws, data) {
    if(!data) {
        return ;
    }

    const transcription = await transcribeAudio(data);
    if(transcription) {
      const result = await geminiResponse(transcription);
    const language = await detectLanguage(result)
    const audioBlob = await synthesizeText(result, language)
    ws.send(audioBlob)
    }
    
}

wss.on("connection", (ws) => {
  console.log("Client connected ✅");
  idx++;
  userObject.set(ws, idx);

  // Store a silence timer per connection
  let silenceTimer = null;

  // Utility to reset silence timer
  const resetSilenceTimer = () => {
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = setTimeout(() => {
      // No data received for 2 sec → treat as END
      const websocketId = userObject.get(ws);
      const datas = myMapObject.get(websocketId);
      console.log("⏱️ No data for 2s → ending stream");

      if (datas && datas.length > 0) {
        processData(ws, datas);
      }
      // clear buffer for next session
      myMapObject.set(websocketId, []);
    }, 2000);
  };

  ws.on("message", (data, isBinary) => {
    const event = isBinary ? WSEvents.DATA : WSEvents.END;
    console.log("Received event:", event);

    let websocketId = userObject.get(ws);

    if (event === WSEvents.DATA) {
      addToArrayInMapObject(myMapObject, websocketId, data);

      // reset silence detection since we got data
      resetSilenceTimer();

    } else if (event === WSEvents.END) {
      const datas = myMapObject.get(websocketId);
      if (datas && datas.length > 0) {
        processData(ws, datas);
      }
      myMapObject.set(websocketId, []);
      if (silenceTimer) clearTimeout(silenceTimer);
    }
  });

  ws.on("close", () => {
    console.log("Client disconnected ❌");
    if (silenceTimer) clearTimeout(silenceTimer);
  });
});


console.log("WebSocket server running on ws://localhost:8080 🎙️");


//runChat();
