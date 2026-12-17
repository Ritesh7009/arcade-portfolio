import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Web Audio API synthesizer hook for optional retro arcade SFX.
 * Sound stays OFF by default until the visitor explicitly enables it.
 */
export function useGameAudio() {
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);

  const beep = useCallback((freq: number, ms = 45) => {
    if (!soundRef.current) return;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      if (!audioRef.current) audioRef.current = new Ctor();
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.055, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + ms / 1000);
    } catch {
      /* audio blocked by browser policy */
    }
  }, []);

  const suspendAudio = useCallback(() => {
    const ctx = audioRef.current;
    audioRef.current = null;
    // Release pending oscillators as well. A new context is created on the next beep.
    if (ctx) void ctx.close().catch(() => {});
  }, []);

  const toggleSound = useCallback(() => {
    soundRef.current = !soundRef.current;
    setSoundOn(soundRef.current);
    if (!soundRef.current) suspendAudio();
  }, [suspendAudio]);

  useEffect(() => suspendAudio, [suspendAudio]);

  return { soundOn, toggleSound, beep, suspendAudio };
}
