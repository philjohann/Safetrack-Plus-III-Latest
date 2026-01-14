import { useCallback, useRef } from 'react';

export interface ToneSettings {
  volume: number; // 0-100
  duration: number; // seconds
}

type ToneType = 'default' | 'urgent' | 'gentle' | 'siren' | 'bell' | 'digital' | 'melody';

export function useNotificationTones() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const isPlayingRef = useRef(false);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  const playTone = useCallback(async (
    toneType: ToneType,
    settings: ToneSettings = { volume: 80, duration: 2 }
  ) => {
    if (isPlayingRef.current) return;
    isPlayingRef.current = true;

    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const volume = settings.volume / 100;
    const duration = Math.min(settings.duration, 3); // Cap preview at 3 seconds

    const masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);
    masterGain.gain.value = volume * 0.3; // Scale down to prevent loud sounds

    const now = ctx.currentTime;

    switch (toneType) {
      case 'default':
        playDefaultTone(ctx, masterGain, now, duration);
        break;
      case 'urgent':
        playUrgentTone(ctx, masterGain, now, duration);
        break;
      case 'gentle':
        playGentleTone(ctx, masterGain, now, duration);
        break;
      case 'siren':
        playSirenTone(ctx, masterGain, now, duration);
        break;
      case 'bell':
        playBellTone(ctx, masterGain, now, duration);
        break;
      case 'digital':
        playDigitalTone(ctx, masterGain, now, duration);
        break;
      case 'melody':
        playMelodyTone(ctx, masterGain, now, duration);
        break;
    }

    setTimeout(() => {
      isPlayingRef.current = false;
    }, duration * 1000);
  }, [getAudioContext]);

  const stopTone = useCallback(() => {
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    isPlayingRef.current = false;
  }, []);

  return { playTone, stopTone };
}

// Default Alert - Simple beep pattern
function playDefaultTone(ctx: AudioContext, destination: GainNode, startTime: number, duration: number) {
  const beepCount = Math.floor(duration * 2);
  for (let i = 0; i < beepCount; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(destination);
    
    osc.frequency.value = 880;
    osc.type = 'sine';
    
    const beepStart = startTime + i * 0.5;
    gain.gain.setValueAtTime(0, beepStart);
    gain.gain.linearRampToValueAtTime(1, beepStart + 0.05);
    gain.gain.linearRampToValueAtTime(0, beepStart + 0.2);
    
    osc.start(beepStart);
    osc.stop(beepStart + 0.25);
  }
}

// Urgent Alarm - Fast repeating high pitch
function playUrgentTone(ctx: AudioContext, destination: GainNode, startTime: number, duration: number) {
  const beepCount = Math.floor(duration * 4);
  for (let i = 0; i < beepCount; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(destination);
    
    osc.frequency.value = i % 2 === 0 ? 1200 : 1000;
    osc.type = 'square';
    
    const beepStart = startTime + i * 0.25;
    gain.gain.setValueAtTime(0.8, beepStart);
    gain.gain.linearRampToValueAtTime(0, beepStart + 0.15);
    
    osc.start(beepStart);
    osc.stop(beepStart + 0.2);
  }
}

// Gentle Chime - Soft sine waves
function playGentleTone(ctx: AudioContext, destination: GainNode, startTime: number, duration: number) {
  const notes = [523, 659, 784]; // C5, E5, G5
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(destination);
    
    osc.frequency.value = freq;
    osc.type = 'sine';
    
    const noteStart = startTime + i * 0.3;
    gain.gain.setValueAtTime(0, noteStart);
    gain.gain.linearRampToValueAtTime(0.5, noteStart + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, noteStart + 0.8);
    
    osc.start(noteStart);
    osc.stop(noteStart + 1);
  });
}

// Emergency Siren - Sweeping frequency
function playSirenTone(ctx: AudioContext, destination: GainNode, startTime: number, duration: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(destination);
  
  osc.type = 'sawtooth';
  
  const cycles = Math.floor(duration * 2);
  for (let i = 0; i < cycles; i++) {
    const cycleStart = startTime + i * 0.5;
    osc.frequency.setValueAtTime(600, cycleStart);
    osc.frequency.linearRampToValueAtTime(1200, cycleStart + 0.25);
    osc.frequency.linearRampToValueAtTime(600, cycleStart + 0.5);
  }
  
  gain.gain.setValueAtTime(0.6, startTime);
  gain.gain.setValueAtTime(0, startTime + duration);
  
  osc.start(startTime);
  osc.stop(startTime + duration);
}

// Classic Bell - Bell-like harmonics
function playBellTone(ctx: AudioContext, destination: GainNode, startTime: number, duration: number) {
  const bellCount = Math.floor(duration);
  for (let b = 0; b < bellCount; b++) {
    const bellStart = startTime + b * 1;
    const fundamentals = [440, 880, 1320];
    
    fundamentals.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(destination);
      
      osc.frequency.value = freq;
      osc.type = 'sine';
      
      const amplitude = 1 / (i + 1);
      gain.gain.setValueAtTime(0, bellStart);
      gain.gain.linearRampToValueAtTime(amplitude * 0.5, bellStart + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, bellStart + 0.8);
      
      osc.start(bellStart);
      osc.stop(bellStart + 1);
    });
  }
}

// Digital Beep - Electronic beep pattern
function playDigitalTone(ctx: AudioContext, destination: GainNode, startTime: number, duration: number) {
  const beeps = Math.floor(duration * 3);
  for (let i = 0; i < beeps; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(destination);
    
    osc.frequency.value = 1000;
    osc.type = 'square';
    
    const beepStart = startTime + i * 0.33;
    gain.gain.setValueAtTime(0.6, beepStart);
    gain.gain.setValueAtTime(0, beepStart + 0.1);
    
    osc.start(beepStart);
    osc.stop(beepStart + 0.15);
  }
}

// Alert Melody - Musical sequence
function playMelodyTone(ctx: AudioContext, destination: GainNode, startTime: number, duration: number) {
  const notes = [659, 784, 880, 784, 659, 523]; // E5, G5, A5, G5, E5, C5
  const noteDuration = duration / notes.length;
  
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(destination);
    
    osc.frequency.value = freq;
    osc.type = 'triangle';
    
    const noteStart = startTime + i * noteDuration;
    gain.gain.setValueAtTime(0, noteStart);
    gain.gain.linearRampToValueAtTime(0.6, noteStart + 0.05);
    gain.gain.linearRampToValueAtTime(0, noteStart + noteDuration * 0.9);
    
    osc.start(noteStart);
    osc.stop(noteStart + noteDuration);
  });
}
