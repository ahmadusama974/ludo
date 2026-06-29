import type { GameLogEntry } from "../types/game";

let audioContext: AudioContext | null = null;

export function playGameSound(entry: GameLogEntry | undefined, enabled: boolean) {
  if (!entry || !enabled) return;
  const pattern = soundPattern(entry.type);
  if (!pattern) return;
  playPattern(pattern);
}

function soundPattern(type: string) {
  switch (type) {
    case "dice":
      return [[320, 0.04], [520, 0.05]];
    case "move":
      return [[440, 0.04], [560, 0.04], [700, 0.05]];
    case "capture":
      return [[240, 0.06], [170, 0.09]];
    case "finish":
    case "rank":
      return [[520, 0.06], [680, 0.07], [880, 0.1]];
    case "game":
      return [[390, 0.06], [520, 0.08]];
    default:
      return null;
  }
}

function playPattern(pattern: number[][]) {
  const context = getAudioContext();
  if (!context) return;
  let start = context.currentTime;
  pattern.forEach(([frequency, duration]) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.05, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
    start += duration + 0.025;
  });
}

function getAudioContext() {
  try {
    audioContext ||= new AudioContext();
    return audioContext;
  } catch {
    return null;
  }
}

