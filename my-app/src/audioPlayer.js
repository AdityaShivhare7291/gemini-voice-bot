import { useState } from "react";
import { createAudioPlayer } from "./audio.js";

const player = createAudioPlayer();

export default function AudioPlayer({ blob }) {
  const [isPlaying, setIsPlaying] = useState(false);

  const handlePlay = () => {
    if (blob) {
      player.addChunk(blob);
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    player.clear();
    setIsPlaying(false);
  };

  return (
    <div className="flex gap-4 items-center">
      <button
        onClick={handlePlay}
        disabled={!blob || isPlaying}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
      >
        ▶ Play
      </button>
      <button
        onClick={handleStop}
        className="px-4 py-2 bg-red-500 text-white rounded-lg"
      >
        ⏹ Stop
      </button>
    </div>
  );
}
