/**
 * Lightweight voice input level meter using Web Audio API.
 * Strictly local microphone energy measurement — sends NO audio to any server.
 * Falls back gracefully when unavailable (e.g., permission denied or headless tests).
 */

export interface VoiceMeter {
  readonly active: boolean;
  start(onLevels: (levels: number[]) => void, onError?: (reason: string) => void): Promise<boolean>;
  stop(): void;
}

const BAR_COUNT = 5;

export function createVoiceMeter(): VoiceMeter {
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let rafId: number | null = null;
  let isActive = false;

  const stop = (): void => {
    isActive = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => undefined);
      audioCtx = null;
    }
    analyser = null;
  };

  const start = async (
    onLevels: (levels: number[]) => void,
    onError?: (reason: string) => void
  ): Promise<boolean> => {
    stop();
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      onError?.("Microphone API unavailable in this environment (using indicator-only mode).");
      return false;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        onError?.("Web Audio API unavailable.");
        stop();
        return false;
      }

      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      isActive = true;

      const tick = (): void => {
        if (!isActive || !analyser) return;
        analyser.getByteFrequencyData(data);
        const step = Math.max(1, Math.floor(data.length / BAR_COUNT));
        const levels: number[] = [];
        for (let i = 0; i < BAR_COUNT; i++) {
          const slice = data.slice(i * step, (i + 1) * step);
          const avg = slice.reduce((acc, v) => acc + v, 0) / Math.max(1, slice.length);
          levels.push(Math.max(0.2, Math.min(1, avg / 180)));
        }
        onLevels(levels);
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      return true;
    } catch {
      onError?.("Microphone permission denied or unavailable (no audio leaves device).");
      stop();
      return false;
    }
  };

  return {
    get active(): boolean {
      return isActive;
    },
    start,
    stop,
  };
}
