export type AmbientTrack = {
  id: string;
  label: string;
  emoji: string;
  url: string;
};

// Royalty-free Pixabay tracks (loopable ambient)
export const AMBIENT_TRACKS: AmbientTrack[] = [
  {
    id: "jazz",
    label: "Jazz feutré",
    emoji: "🎷",
    url: "https://cdn.pixabay.com/download/audio/2022/10/14/audio_8e3e5b1c95.mp3",
  },
  {
    id: "lofi",
    label: "Lo-fi beat",
    emoji: "🎧",
    url: "https://cdn.pixabay.com/download/audio/2023/06/12/audio_9ddc4f8e8d.mp3",
  },
  {
    id: "perc",
    label: "Percussions",
    emoji: "🥁",
    url: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_28b7d3e1a8.mp3",
  },
  {
    id: "piano",
    label: "Piano mélancolique",
    emoji: "🎹",
    url: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
  },
];

export type AmbientHandle = { stop: () => void; duck: (v: number) => void };

export function playAmbient(trackUrl: string, volume = 0.4): AmbientHandle {
  const audio = new Audio(trackUrl);
  audio.loop = true;
  audio.volume = volume;
  audio.crossOrigin = "anonymous";
  void audio.play().catch(() => {
    /* autoplay blocked — caller will surface */
  });
  return {
    stop: () => {
      const fadeMs = 600;
      const start = audio.volume;
      const steps = 12;
      let i = 0;
      const t = setInterval(() => {
        i++;
        audio.volume = Math.max(0, start * (1 - i / steps));
        if (i >= steps) {
          clearInterval(t);
          audio.pause();
          audio.src = "";
        }
      }, fadeMs / steps);
    },
    duck: (v: number) => {
      audio.volume = Math.max(0, Math.min(1, v));
    },
  };
}