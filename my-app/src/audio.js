export function createAudioPlayer() {
    let audioQueue= [];
    let isPlaying = false;
  
    function playNext() {
      if (audioQueue.length === 0) {
        isPlaying = false;
        return;
      }
  
      isPlaying = true;
      const chunk = audioQueue.shift();
      const audio = new Audio(URL.createObjectURL(chunk));
  
      audio.onended = () => {
        URL.revokeObjectURL(audio.src);
        playNext();
      };
  
      audio.play();
    }
  
    return {
      addChunk(blob) {
        audioQueue.push(blob);
        if (!isPlaying) playNext();
      },
      clear() {
        audioQueue = [];
        isPlaying = false;
      }
    };
  }
  