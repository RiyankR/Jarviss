import { useEffect, useRef, useState } from 'react';
import { AlarmClock, BellRing, Image as ImageIcon, Plus, Settings as SettingsIcon, SlidersHorizontal, Trash2, Volume2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { saveSettings, playSuitUpSound, speakGreeting, type JarvisSettings } from '../lib/jarvisVoice';

interface Props {
  userId: string;
  profileName: string;
  settings: JarvisSettings;
  onSettingsChange: (settings: JarvisSettings) => void;
}

interface Alarm {
  id: string;
  user_id: string;
  label: string;
  alarm_time: string;
  days: number[];
  is_active: boolean;
  created_at: string;
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MAX_WALLPAPER_BYTES = 5 * 1024 * 1024;

function formatTime(value: string): string {
  const [hourRaw, minute] = value.split(':');
  const hour = Number(hourRaw);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${minute} ${suffix}`;
}

export default function Settings({ userId, profileName, settings, onSettingsChange }: Props) {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showAlarmForm, setShowAlarmForm] = useState(false);
  const [label, setLabel] = useState('');
  const [time, setTime] = useState('07:00');
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [nameDraft, setNameDraft] = useState(settings.jarvis_name || profileName);
  const [rate, setRate] = useState(settings.voice_rate);
  const [pitch, setPitch] = useState(settings.voice_pitch);
  const [wallpaperUrl, setWallpaperUrl] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const effectiveName = settings.jarvis_name || profileName;

  useEffect(() => {
    setNameDraft(settings.jarvis_name || profileName);
    setRate(settings.voice_rate);
    setPitch(settings.voice_pitch);
  }, [settings, profileName]);

  useEffect(() => {
    let objectUrl: string | null = null;
    async function loadWallpaper() {
      if (!settings.wallpaper_path) { setWallpaperUrl(null); return; }
      const { data, error: urlError } = await supabase.storage.from('wallpapers').createSignedUrl(settings.wallpaper_path, 3600);
      if (urlError || !data) { setWallpaperUrl(null); return; }
      setWallpaperUrl(data.signedUrl);
    }
    loadWallpaper();
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [settings.wallpaper_path]);

  useEffect(() => {
    async function loadAlarms() {
      const { data, error: loadError } = await supabase.from('alarms').select('*').eq('user_id', userId).order('alarm_time');
      if (loadError) setError('Your alarms could not be loaded. Please try again.');
      if (data) setAlarms(data);
      setLoading(false);
    }
    loadAlarms();
  }, [userId]);

  async function persist(next: JarvisSettings, successMessage?: string) {
    setSaving(true);
    setError('');
    const ok = await saveSettings(userId, next);
    if (!ok) setError('Your settings could not be saved. Please try again.');
    else {
      onSettingsChange(next);
      if (successMessage) setNotice(successMessage);
    }
    setSaving(false);
  }

  async function handleUpload(file: File) {
    setError('');
    setNotice('');
    if (!file.type.startsWith('image/')) { setError('Please choose an image file for your wallpaper.'); return; }
    if (file.size > MAX_WALLPAPER_BYTES) { setError('That image is too large. Please pick one under 5 MB.'); return; }
    setUploading(true);
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${userId}/${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('wallpapers').upload(path, file, { upsert: true });
    if (uploadError) { setError('Your wallpaper could not be uploaded. Please try again.'); setUploading(false); return; }
    if (settings.wallpaper_path && settings.wallpaper_path !== path) {
      await supabase.storage.from('wallpapers').remove([settings.wallpaper_path]);
    }
    await persist({ ...settings, wallpaper_path: path }, 'Wallpaper updated.');
    setUploading(false);
  }

  async function removeWallpaper() {
    if (!settings.wallpaper_path) return;
    setError('');
    const { error: removeError } = await supabase.storage.from('wallpapers').remove([settings.wallpaper_path]);
    if (removeError) { setError('Your wallpaper could not be removed. Please try again.'); return; }
    await persist({ ...settings, wallpaper_path: null });
  }

  async function addAlarm() {
    const cleanLabel = label.trim();
    if (!cleanLabel || !time) { setError('Give your alarm a name and a time first.'); return; }
    setError('');
    const { data, error: saveError } = await supabase.from('alarms').insert({
      user_id: userId,
      label: cleanLabel.slice(0, 60),
      alarm_time: time,
      days,
      is_active: true,
    }).select().single();
    if (saveError || !data) { setError('That alarm could not be saved. Please try again.'); return; }
    setAlarms(prev => [...prev, data].sort((a, b) => a.alarm_time.localeCompare(b.alarm_time)));
    setLabel('');
    setTime('07:00');
    setDays([0, 1, 2, 3, 4, 5, 6]);
    setShowAlarmForm(false);
    requestNotificationPermission();
  }

  async function toggleAlarm(alarm: Alarm) {
    const { error: updateError } = await supabase.from('alarms').update({ is_active: !alarm.is_active }).eq('id', alarm.id);
    if (updateError) { setError('That alarm could not be updated. Please try again.'); return; }
    setAlarms(prev => prev.map(item => item.id === alarm.id ? { ...item, is_active: !item.is_active } : item));
  }

  async function deleteAlarm(id: string) {
    const { error: deleteError } = await supabase.from('alarms').delete().eq('id', id);
    if (deleteError) { setError('That alarm could not be removed. Please try again.'); return; }
    setAlarms(prev => prev.filter(item => item.id !== id));
  }

  function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  async function enableNotifications() {
    if (!('Notification' in window)) { setError('This device does not support notifications.'); return; }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') setNotice('Notifications are on. Alarms will alert you.');
    else setError('Notifications were blocked. Enable them in your browser settings.');
  }

  function previewVoice() {
    playSuitUpSound();
    window.setTimeout(() => speakGreeting(effectiveName, { voice_rate: rate, voice_pitch: pitch }), 900);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <div className="section-title"><SettingsIcon size={18} /> System / Settings</div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">Tune your JARVIS experience.</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">Your greeting, your voice, your wallpaper, your alarms — all in one place.</p>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
          <span>{error}</span>
          <button onClick={() => setError('')} className="btn-ghost px-3 py-2 text-xs">Dismiss</button>
        </div>
      )}
      {notice && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="btn-ghost px-3 py-2 text-xs">Dismiss</button>
        </div>
      )}

      <section className="glass-card p-6">
        <div className="section-title"><SlidersHorizontal size={14} /> Voice greeting</div>
        <div className="grid gap-5">
          <div>
            <label className="label mb-2 block">Name JARVIS calls you</label>
            <input className="input-jarvis" value={nameDraft} maxLength={40} onChange={event => setNameDraft(event.target.value)} placeholder={profileName || 'Sir'} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label mb-2 block">Voice speed · {rate.toFixed(2)}x</label>
              <input type="range" min="0.5" max="2" step="0.05" value={rate} onChange={event => setRate(Number(event.target.value))} className="w-full accent-fuchsia-400" />
            </div>
            <div>
              <label className="label mb-2 block">Voice tone · {pitch.toFixed(2)}</label>
              <input type="range" min="0.5" max="2" step="0.05" value={pitch} onChange={event => setPitch(Number(event.target.value))} className="w-full accent-fuchsia-400" />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => persist({ ...settings, jarvis_name: nameDraft.trim(), voice_rate: rate, voice_pitch: pitch }, 'Voice settings saved.')}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Saving...' : 'Save voice settings'}
            </button>
            <button onClick={previewVoice} className="btn-ghost flex items-center gap-2"><Volume2 size={15} /> Hear a preview</button>
          </div>
        </div>
      </section>

      <section className="glass-card p-6">
        <div className="section-title"><ImageIcon size={14} /> Wallpaper</div>
        {wallpaperUrl && (
          <div className="relative mb-5 overflow-hidden rounded-2xl border border-white/10">
            <img src={wallpaperUrl} alt="Current wallpaper" className="h-40 w-full object-cover" />
            <button onClick={removeWallpaper} aria-label="Remove wallpaper" className="absolute right-3 top-3 rounded-xl bg-black/60 p-2 text-white/70 hover:text-rose-300">
              <X size={16} />
            </button>
          </div>
        )}
        <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={event => { const file = event.target.files?.[0]; if (file) handleUpload(file); event.target.value = ''; }} />
        <button onClick={() => fileInput.current?.click()} disabled={uploading} className="btn-primary">
          {uploading ? 'Uploading...' : wallpaperUrl ? 'Change wallpaper' : 'Upload wallpaper'}
        </button>
        <p className="mt-3 text-xs leading-5 text-white/35">Images only, up to 5 MB. Stored privately — only your account can see it.</p>
      </section>

      <section className="glass-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="section-title"><AlarmClock size={14} /> Alarms</div>
            <p className="text-xs leading-5 text-white/35">Alarms ring while your workspace is open. Keep the tab running for the best experience.</p>
          </div>
          <button onClick={() => setShowAlarmForm(value => !value)} className="btn-primary flex shrink-0 items-center gap-2">
            {showAlarmForm ? <X size={15} /> : <Plus size={15} />}{showAlarmForm ? 'Close' : 'New alarm'}
          </button>
        </div>

        {!('Notification' in window) || Notification.permission !== 'granted' ? (
          <button onClick={enableNotifications} className="btn-ghost mt-5 flex items-center gap-2"><BellRing size={14} /> Turn on notifications</button>
        ) : null}

        {showAlarmForm && (
          <div className="mt-5 rounded-2xl border border-white/[0.07] bg-black/20 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label mb-2 block">Alarm name</label>
                <input className="input-jarvis" value={label} maxLength={60} onChange={event => setLabel(event.target.value)} placeholder="Morning routine" />
              </div>
              <div>
                <label className="label mb-2 block">Time</label>
                <input className="input-jarvis" type="time" value={time} onChange={event => setTime(event.target.value)} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              {DAY_LABELS.map((dayLabel, index) => (
                <button
                  key={index}
                  onClick={() => setDays(prev => prev.includes(index) ? prev.filter(d => d !== index) : [...prev, index].sort())}
                  className={`h-9 w-9 rounded-full border text-xs font-semibold transition-all ${days.includes(index) ? 'border-fuchsia-300/50 bg-fuchsia-400/25 text-white' : 'border-white/10 text-white/35 hover:text-white/70'}`}
                  aria-pressed={days.includes(index)}
                  aria-label={DAY_NAMES[index]}
                >
                  {dayLabel}
                </button>
              ))}
            </div>
            <button onClick={addAlarm} className="btn-primary mt-5">Save alarm</button>
          </div>
        )}

        <div className="mt-6 space-y-2">
          {loading ? (
            <p className="text-sm text-white/40">Loading your alarms...</p>
          ) : alarms.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-xs leading-5 text-white/35">
              No alarms yet. Add one to start your day on schedule.
            </div>
          ) : alarms.map(alarm => (
            <div key={alarm.id} className="flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3">
              <button
                onClick={() => toggleAlarm(alarm)}
                aria-label={alarm.is_active ? `Turn off ${alarm.label}` : `Turn on ${alarm.label}`}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${alarm.is_active ? 'bg-fuchsia-500/70' : 'bg-white/10'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${alarm.is_active ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white/85">{alarm.label}</div>
                <div className="mt-0.5 text-[11px] text-white/35">
                  {formatTime(alarm.alarm_time)} · {alarm.days.length === 7 ? 'Every day' : alarm.days.length === 0 ? 'Once' : alarm.days.map(d => DAY_NAMES[d].slice(0, 3)).join(', ')}
                </div>
              </div>
              <button onClick={() => deleteAlarm(alarm.id)} aria-label={`Delete ${alarm.label}`} className="rounded-lg p-2 text-white/20 hover:bg-rose-400/10 hover:text-rose-300">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
