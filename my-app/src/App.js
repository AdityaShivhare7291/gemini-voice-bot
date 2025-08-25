import { useEffect, useRef, useState } from "react";

export default function VoiceRecorder() {
  const [wsConnected, setWsConnected] = useState(false);
  const [isStarted, setIsStarted] = useState(false);

  const wsRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const speakingRef = useRef(false);

  const [audioQueue, setAudioQueue] = useState([]);   // ✅ state
  const [sendedQueue, setSendedQueue] = useState([]); // ✅ state

  const isPlayingRef = useRef(false);
  const MIN_BUFFER_CHUNKS = 7;
  function playNextChunk(queue, setQueue) {
    console.log("queue length", {queue})
    if (queue.length === 0) {
      isPlayingRef.current = false;
      return;
    }
  
    isPlayingRef.current = true;
    //const chunk = queue[0]; // 👈 get first blob
  
    const audio = new Audio(URL.createObjectURL(queue));
  
    audio.onended = () => {
      URL.revokeObjectURL(audio.src);
      // setQueue(prev => prev.slice(1)); // remove first blob
      //playNextChunk(queue.slice(1), setQueue); // play next
    };
  
    audio.play();
  }
  
  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = async (e) => {
        if (e.data.size > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
          const buffer = await e.data.arrayBuffer();
          wsRef.current.send(buffer);
        }
      };

      recorder.start(250);
      detectSpeech(stream, recorder);
      setIsStarted(true);
    } catch (err) {
      console.error("🎙️ Mic access error:", err);
    }
  }

  function detectSpeech(stream, recorder) {
    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    source.connect(analyser);
  
    const data = new Uint8Array(analyser.fftSize);
  
    let silenceTimer = null;
  
    function checkVolume() {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        let sample = (data[i] - 128) / 128;
        sum += sample * sample;
      }
      let rms = Math.sqrt(sum / data.length);
  
      if (rms > 0.02) {
        // 🎤 Speaking detected
        if (!speakingRef.current) {
          console.log("🎤 User started speaking...");
          speakingRef.current = true;
          try {
            recorder.start?.();
          } catch(e) {
            console.log(e)
          }
          
        }
  
        // agar silence timer chal raha hai toh cancel kar do
        if (silenceTimer) {
          clearTimeout(silenceTimer);
          silenceTimer = null;
        }
  
      } else {
        // 🔇 Silence detected
        if (speakingRef.current && !silenceTimer) {
          // 2 sec ka delay rakho stop karne se pehle
          silenceTimer = setTimeout(() => {
            console.log("🔇 Silence (2s), stop sending...");
            speakingRef.current = false;
            recorder.stop?.();
            silenceTimer = null;
          }, 2000);
        }
      }
  
      requestAnimationFrame(checkVolume);
    }
  
    checkVolume();
  }
  

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");
    ws.binaryType = "arraybuffer";
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("✅ WebSocket connected");
      setWsConnected(true);
    };

    ws.onmessage = (event) => {
      console.log("event data", event)
      let chunk;
      if (event.data instanceof Blob) {
        chunk = event.data;
      } else if (event.data instanceof ArrayBuffer) {
        chunk = new Blob([event.data]);
      } else {
        console.warn("Unknown ws message type", event.data);
        return;
      }

      
        playNextChunk(chunk);
      };

    ws.onerror = (err) => {
      console.error("❌ WebSocket error:", err);
      setWsConnected(false);
    };

    ws.onclose = () => {
      console.log("🔌 WebSocket closed");
      setWsConnected(false);
    };

    return () => {
      ws.close();
    };
  }, []);

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f9fafb",
        gap: "20px",
      }}
    >
      <button
        onClick={startRecording}
        disabled={!wsConnected || isStarted}
        style={{
          width: "140px",
          height: "140px",
          borderRadius: "50%",
          border: "none",
          background: "#3b82f6",
          color: "white",
          fontSize: "1.25rem",
          fontWeight: "bold",
          cursor: wsConnected && !isStarted ? "pointer" : "not-allowed",
          boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
          transition: "all 0.3s ease",
        }}
      >
        {isStarted ? "Listening..." : "Start"}
      </button>

      {/* <button
        onClick={() => {
          if ( sendedQueue.length > 0) {
            playNextChunk(sendedQueue, setSendedQueue);
          }
        }}
      >
        Play Sent ({sendedQueue.length})
      </button> */}
    </div>
  );
}
