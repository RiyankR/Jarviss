import { useEffect, useRef } from 'react';
import { supabase } from './supabase';
import { playAlarmChime } from './jarvisVoice';

export interface AlarmRow {
  id: string;
  label: string;
  alarm_time: string;
  days: number[];
  is_active: boolean;
}

// Checks every 20 seconds; alarms fire within that window of their minute.
export function useAlarmScheduler(userId: string | null, onFired?: (label: string) => void) {
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!userId) return;
    let alarms: AlarmRow[] = [];
    let cancelled = false;

    async function load() {
      const { data, error } = await supabase.from('alarms').select('id, label, alarm_time, days, is_active').eq('user_id', userId!).eq('is_active', true);
      if (!cancelled && !error && data) alarms = data;
    }
    load();
    const reload = setInterval(load, 120000);

    const tick = setInterval(() => {
      const now = new Date();
      const minute = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const key = `${minute}-${now.toDateString()}`;
      alarms.forEach(alarm => {
        const fireKey = `${alarm.id}-${key}`;
        if (alarm.alarm_time.slice(0, 5) !== minute) return;
        if (!alarm.days.includes(now.getDay())) return;
        if (firedRef.current.has(fireKey)) return;
        firedRef.current.add(fireKey);
        playAlarmChime();
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(alarm.label, { body: `It is ${minute}. ${alarm.label}`, tag: alarm.id });
          } catch { /* notification unavailable */ }
        }
        onFired?.(alarm.label);
      });
      if (firedRef.current.size > 200) firedRef.current = new Set(Array.from(firedRef.current).slice(-100));
    }, 20000);

    return () => { cancelled = true; clearInterval(tick); clearInterval(reload); };
  }, [userId, onFired]);
}
