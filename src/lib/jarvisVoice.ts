export function greetingText(name: string): string {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const first = name.trim().split(' ')[0] || 'sir';
  return `${part}, ${first}. All systems online. Jarvis, at your service.`;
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

export function speakGreeting(name: string, onStarted?: () => void): void {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(greetingText(name));
    utterance.rate = 0.95;
    utterance.pitch = 0.8;
    utterance.volume = 0.9;
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    if (onStarted) utterance.onstart = () => onStarted();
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
