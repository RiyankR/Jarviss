import { supabase } from './supabase';

export interface JarvisSettings {
  jarvis_name: string;
  voice_rate: number;
  voice_pitch: number;
  wallpaper_path: string | null;
}

export const DEFAULT_SETTINGS: JarvisSettings = {
  jarvis_name: '',
  voice_rate: 0.95,
  voice_pitch: 0.8,
  wallpaper_path: null,
};

export async function loadSettings(userId: string): Promise<JarvisSettings> {
  const { data, error } = await supabase
    .from('user_settings')
    .select('jarvis_name, voice_rate, voice_pitch, wallpaper_path')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return { ...DEFAULT_SETTINGS };
  return {
    jarvis_name: data.jarvis_name ?? '',
    voice_rate: Number(data.voice_rate) || DEFAULT_SETTINGS.voice_rate,
    voice_pitch: Number(data.voice_pitch) || DEFAULT_SETTINGS.voice_pitch,
    wallpaper_path: data.wallpaper_path,
  };
}

export async function saveSettings(userId: string, settings: JarvisSettings): Promise<boolean> {
  const { error } = await supabase
    .from('user_settings')
    .upsert(
      {
        user_id: userId,
        jarvis_name: settings.jarvis_name,
        voice_rate: settings.voice_rate,
        voice_pitch: settings.voice_pitch,
        wallpaper_path: settings.wallpaper_path,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  return !error;
}

export function greetingText(rawName: string): string {
  const name = rawName.trim() || 'sir';
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return `${part}, ${name}. All systems online. Jarvis, at your service.`;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find(v => /en-GB/i.test(v.lang) && /(male|daniel|george|arthur|oliver|ryan)/i.test(v.name)) ||
    voices.find(v => /en-GB/i.test(v.lang)) ||
    voices.find(v => /en-US/i.test(v.lang) && /google/i.test(v.name)) ||
    voices.find(v => v.lang.toLowerCase().startsWith('en')) ||
    null
  );
}

export function speakGreeting(name: string, settings?: Partial<JarvisSettings>): void {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(greetingText(name));
    utterance.rate = settings?.voice_rate ?? DEFAULT_SETTINGS.voice_rate;
    utterance.pitch = settings?.voice_pitch ?? DEFAULT_SETTINGS.voice_pitch;
    utterance.volume = 0.9;
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  } catch {
    /* voice unavailable on this device */
  }
}

export function playSuitUpSound(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.1, now + 0.5);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
    master.connect(ctx.destination);

    const sweep = ctx.createOscillator();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(70, now);
    sweep.frequency.exponentialRampToValueAtTime(640, now + 2.4);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(500, now);
    lowpass.frequency.exponentialRampToValueAtTime(2400, now + 2.4);
    sweep.connect(lowpass);
    lowpass.connect(master);
    sweep.start(now);
    sweep.stop(now + 3.5);

    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const start = now + 1.1 + index * 0.18;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(now + 3.5);
    });

    window.setTimeout(() => ctx.close().catch(() => undefined), 4200);
  } catch {
    /* audio unavailable on this device */
  }
}

export function playAlarmChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    [880, 1108.73, 1318.51].forEach((frequency, index) => {
      const start = now + index * 0.22;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
    window.setTimeout(() => ctx.close().catch(() => undefined), 1600);
  } catch {
    /* audio unavailable on this device */
  }
}
