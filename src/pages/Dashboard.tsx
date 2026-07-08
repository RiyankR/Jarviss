import { useEffect, useState, useRef } from 'react';
import { CheckSquare, CalendarDays, FileText, Heart, Users, MessageSquare, Sparkles, Timer, Plus, X, ChevronRight, Target, Zap } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Task, TimetableSlot, Exam, Profile, Note, Event } from '../types';

interface HealthEntry {
  id: string;
  user_id: string;
  date: string;
  sleep_hours: number;
  water_glasses: number;
  mood: 'good' | 'okay' | 'bad';
}

interface Props {
  userId: string;
  profile: Profile | null;
}

function daysUntil(dateStr: string) {
  const now = new Date();
  const target = new Date(dateStr);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function todayDow() {
  const d = new Date().getDay();
  return d === 0 ? 6 : d - 1;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Dashboard({ userId, profile }: Props) {
  const [todaySlots, setTodaySlots] = useState<TimetableSlot[]>([]);
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);
  const [upcomingExams, setUpcomingExams] = useState<Exam[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [healthData, setHealthData] = useState<HealthEntry[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showExamModal, setShowExamModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [showHealthModal, setShowHealthModal] = useState(false);

  // Timer
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'work' | 'break'>('work');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Forms
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskDue, setTaskDue] = useState('');
  const [examSubject, setExamSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [slotSubject, setSlotSubject] = useState('');
  const [slotDay, setSlotDay] = useState(0);
  const [slotStart, setSlotStart] = useState('');
  const [slotEnd, setSlotEnd] = useState('');
  const [slotColor] = useState('#8B5CF6');
  const [healthSleep, setHealthSleep] = useState(7);
  const [healthWater, setHealthWater] = useState(8);
  const [healthMood, setHealthMood] = useState<'good' | 'okay' | 'bad'>('good');

  useEffect(() => {
    async function load() {
      const dow = todayDow();
      const today = new Date().toISOString().split('T')[0];
      const weekFromNow = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

      const [slotsRes, tasksRes, examsRes, notesRes, healthRes, eventsRes] = await Promise.all([
        supabase.from('timetable_slots').select('*').eq('user_id', userId).eq('day_of_week', dow).order('start_time'),
        supabase.from('tasks').select('*').eq('user_id', userId).eq('completed', false).order('created_at', { ascending: false }).limit(6),
        supabase.from('exams').select('*').eq('user_id', userId).gte('exam_date', today).order('exam_date').limit(4),
        supabase.from('notes').select('*').eq('user_id', userId).order('updated_at', { ascending: false }).limit(4),
        supabase.from('health_entries').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(7),
        supabase.from('events').select('*').eq('user_id', userId).gte('event_date', today).lte('event_date', weekFromNow).order('event_date'),
      ]);

      if (slotsRes.data) setTodaySlots(slotsRes.data);
      if (tasksRes.data) setPendingTasks(tasksRes.data);
      if (examsRes.data) setUpcomingExams(examsRes.data);
      if (notesRes.data) setNotes(notesRes.data);
      if (healthRes.data) setHealthData(healthRes.data);
      if (eventsRes.data) setEvents(eventsRes.data);
      setLoading(false);
    }
    load();
  }, [userId]);

  // Timer logic
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds(s => {
          if (s === 0) {
            setTimerMinutes(m => {
              if (m === 0) {
                setTimerRunning(false);
                setTimerMode(timerMode === 'work' ? 'break' : 'work');
                const newMins = timerMode === 'work' ? 5 : 25;
                setTimerMinutes(newMins);
                setTimerSeconds(0);
                return newMins;
              }
              return m - 1;
            });
            return 59;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerRunning, timerMode]);

  async function toggleTask(id: string, completed: boolean) {
    await supabase.from('tasks').update({ completed: !completed }).eq('id', id);
    setPendingTasks(prev => prev.filter(t => t.id !== id));
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const { data } = await supabase.from('tasks').insert({ user_id: userId, title: taskTitle, priority: taskPriority, due_date: taskDue || null }).select().single();
    if (data) setPendingTasks(prev => [data, ...prev]);
    setTaskTitle('');
    setTaskPriority('medium');
    setTaskDue('');
    setShowTaskModal(false);
  }

  async function addExam(e: React.FormEvent) {
    e.preventDefault();
    if (!examSubject || !examDate) return;
    const { data } = await supabase.from('exams').insert({ user_id: userId, subject: examSubject, exam_date: examDate }).select().single();
    if (data) setUpcomingExams(prev => [...prev, data].sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime()));
    setExamSubject('');
    setExamDate('');
    setShowExamModal(false);
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    const { data } = await supabase.from('notes').insert({ user_id: userId, title: noteTitle, content: noteContent }).select().single();
    if (data) setNotes(prev => [data, ...prev]);
    setNoteTitle('');
    setNoteContent('');
    setShowNoteModal(false);
  }

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventTitle || !eventDate) return;
    const { data } = await supabase.from('events').insert({ user_id: userId, title: eventTitle, event_date: eventDate, event_time: eventTime || null }).select().single();
    if (data) setEvents(prev => [...prev, data].sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()));
    setEventTitle('');
    setEventDate('');
    setEventTime('');
    setShowEventModal(false);
  }

  async function addSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!slotSubject || !slotStart || !slotEnd) return;
    const { data } = await supabase.from('timetable_slots').insert({ user_id: userId, subject: slotSubject, day_of_week: slotDay, start_time: slotStart, end_time: slotEnd, color: slotColor }).select().single();
    if (data && slotDay === todayDow()) setTodaySlots(prev => [...prev, data].sort((a, b) => a.start_time.localeCompare(b.start_time)));
    setSlotSubject('');
    setSlotStart('');
    setSlotEnd('');
    setShowSlotModal(false);
  }

  async function addHealth(e: React.FormEvent) {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase.from('health_entries').insert({ user_id: userId, date: today, sleep_hours: healthSleep, water_glasses: healthWater, mood: healthMood }).select().single();
    if (data) setHealthData(prev => [data, ...prev.slice(0, 6)]);
    setShowHealthModal(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-6">
          <div className="relative w-20 h-20 mx-auto">
            <div className="absolute inset-0 rounded-2xl bg-purple-500/10 animate-ping" />
            <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/20 flex items-center justify-center">
              <Sparkles size={28} className="text-purple-400 animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-purple-200 font-medium tracking-wide" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Initializing
            </div>
            <div className="flex gap-1 justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statsCards = [
    { label: 'Streak', value: `${profile?.study_streak ?? 0}`, icon: <Zap size={16} className="text-amber-400" />, color: 'from-amber-500/10 to-amber-600/5', accent: '#F59E0B' },
    { label: 'Study Time', value: `${Math.floor((profile?.total_study_minutes ?? 0) / 60)}h`, icon: <Timer size={16} className="text-purple-400" />, color: 'from-purple-500/10 to-purple-600/5', accent: '#8B5CF6' },
    { label: 'Tasks', value: `${pendingTasks.length}`, icon: <CheckSquare size={16} className="text-emerald-400" />, color: 'from-emerald-500/10 to-emerald-600/5', accent: '#10B981' },
    { label: 'Exams', value: `${upcomingExams.length}`, icon: <Target size={16} className="text-pink-400" />, color: 'from-pink-500/10 to-pink-600/5', accent: '#EC4899' },
  ];

  const greet = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header Section */}
      <section className="animate-fade-up">
        <div className="glass-card p-8 relative overflow-hidden">
          <div className="glow-ambient" />
          <div className="relative z-10 flex items-start justify-between">
            <div className="space-y-3">
              <div className="text-purple-400/60 text-xs tracking-[0.2em] uppercase" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </div>
              <h1 className="text-3xl font-medium text-purple-50 tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {greet()}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-purple-300">{profile?.name ?? 'Student'}</span>
              </h1>
              <p className="text-purple-400/70 text-sm max-w-md">
                {todaySlots.length > 0
                  ? `You have ${todaySlots.length} scheduled class${todaySlots.length > 1 ? 'es' : ''} today. Stay focused.`
                  : 'No classes today. A perfect day for deep work.'}
              </p>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-purple-400/50">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              System Online
            </div>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up" style={{ animationDelay: '0.1s' }}>
        {statsCards.map((card, i) => (
          <div
            key={card.label}
            className="glass-card p-5 relative group stagger-item"
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${card.accent}15, ${card.accent}08)` }}>
                {card.icon}
              </div>
            </div>
            <div className="text-2xl font-semibold text-purple-100 tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              {card.value}
            </div>
            <div className="text-xs text-purple-400/60 uppercase tracking-wider mt-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              {card.label}
            </div>
          </div>
        ))}
      </section>

      {/* Exam Countdown - Centerpiece */}
      {upcomingExams.length > 0 && (
        <section className="animate-fade-up" style={{ animationDelay: '0.2s' }}>
          <div className="section-title"><Target size={14} /> Exam Countdown</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upcomingExams.map((exam, i) => {
              const days = daysUntil(exam.exam_date);
              const urgency = days <= 3 ? 'from-pink-500/20 via-pink-500/10 to-transparent' : days <= 7 ? 'from-amber-500/15 via-amber-500/8 to-transparent' : 'from-purple-500/15 via-purple-500/8 to-transparent';
              const accentColor = days <= 3 ? '#EC4899' : days <= 7 ? '#F59E0B' : '#8B5CF6';

              return (
                <div key={exam.id} className="glass-card p-6 relative overflow-hidden group stagger-item" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className={`absolute inset-0 bg-gradient-to-br ${urgency}`} />
                  <div className="relative z-10">
                    <div className="text-xs text-purple-400/50 uppercase tracking-wider mb-3" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                      {new Date(exam.exam_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </div>
                    <div className="text-lg font-medium text-purple-100 mb-4 truncate" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                      {exam.subject}
                    </div>
                    <div className="flex items-end gap-1">
                      <span className="text-4xl font-semibold" style={{ fontFamily: 'Space Grotesk, sans-serif', color: accentColor }}>{days}</span>
                      <span className="text-sm text-purple-400/60 mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>days</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Timer + Today's Schedule */}
      <section className="grid lg:grid-cols-5 gap-6 animate-fade-up" style={{ animationDelay: '0.3s' }}>
        {/* Focus Timer */}
        <div className="lg:col-span-2 glass-card p-8 relative overflow-hidden">
          <div className="section-title mb-6"><Timer size={14} /> Focus Timer</div>
          <div className="relative flex flex-col items-center">
            {/* Timer Ring */}
            <div className="relative w-48 h-48 mb-8">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-purple-500/10 to-indigo-500/10" />
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(139, 92, 246, 0.1)" strokeWidth="6" />
                <circle
                  cx="50" cy="50" r="42" fill="none"
                  stroke="url(#timerGradient)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${((timerMode === 'work' ? 25 : 5) * 60 - (timerMinutes * 60 + timerSeconds)) / ((timerMode === 'work' ? 25 : 5) * 60) * 264} 264`}
                  className="timer-ring transition-all duration-1000"
                />
                <defs>
                  <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#A855F7" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-4xl font-medium text-purple-100 tracking-tight" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                    {String(timerMinutes).padStart(2, '0')}:{String(timerSeconds).padStart(2, '0')}
                  </div>
                  <div className="text-xs text-purple-400/50 uppercase tracking-wider mt-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    {timerMode === 'work' ? 'Focus' : 'Break'}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setTimerRunning(!timerRunning)} className="btn-primary px-6">
                {timerRunning ? 'Pause' : 'Start'}
              </button>
              <button onClick={() => { setTimerRunning(false); setTimerMinutes(25); setTimerSeconds(0); setTimerMode('work'); }} className="btn-ghost">
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Today's Schedule */}
        <div className="lg:col-span-3 glass-card p-6 relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div className="section-title mb-0"><CalendarDays size={14} /> Today's Schedule</div>
            <button onClick={() => setShowSlotModal(true)} className="tag cursor-pointer">
              <Plus size={12} /> Add
            </button>
          </div>
          {todaySlots.length === 0 ? (
            <div className="empty-state">
              <CalendarDays size={48} className="empty-state-icon mx-auto" />
              <p className="text-sm">No classes scheduled for today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySlots.map((slot, i) => (
                <div key={slot.id} className="timeline-item stagger-item pb-3" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className="flex items-center gap-4 p-3 rounded-xl bg-purple-500/5 border border-purple-500/10 hover:border-purple-500/20 transition-all">
                    <div className="text-xs text-purple-400/60 w-14" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                      {slot.start_time}
                    </div>
                    <div className="w-1 h-8 rounded-full flex-shrink-0" style={{ background: slot.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-purple-100 truncate">{slot.subject}</div>
                      <div className="text-xs text-purple-400/50">{slot.start_time} - {slot.end_time}</div>
                    </div>
                    {slot.room && <span className="tag text-[10px]">{slot.room}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tasks + Notes */}
      <section className="grid lg:grid-cols-2 gap-6 animate-fade-up" style={{ animationDelay: '0.4s' }}>
        {/* Tasks */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="section-title mb-0"><CheckSquare size={14} /> Tasks</div>
            <button onClick={() => setShowTaskModal(true)} className="tag cursor-pointer">
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="space-y-2">
            {pendingTasks.length === 0 ? (
              <div className="empty-state py-8">
                <CheckSquare size={40} className="empty-state-icon mx-auto" />
                <p className="text-sm">All tasks completed</p>
              </div>
            ) : (
              pendingTasks.map((task, i) => (
                <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/5 hover:bg-purple-500/8 border border-transparent hover:border-purple-500/10 transition-all group stagger-item" style={{ animationDelay: `${i * 0.05}s` }}>
                  <button
                    onClick={() => toggleTask(task.id, task.completed)}
                    className="w-5 h-5 rounded-lg border-2 border-purple-500/30 hover:border-purple-400/60 hover:bg-purple-500/20 transition-all flex-shrink-0 flex items-center justify-center"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-purple-100 truncate">{task.title}</div>
                    {task.due_date && (
                      <div className="text-xs text-purple-400/50">{new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                    )}
                  </div>
                  <div className={`w-2 h-2 rounded-full ${task.priority === 'high' ? 'bg-pink-400' : task.priority === 'medium' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="section-title mb-0"><FileText size={14} /> Notes</div>
            <button onClick={() => setShowNoteModal(true)} className="tag cursor-pointer">
              <Plus size={12} /> New
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {notes.length === 0 ? (
              <div className="empty-state col-span-2 py-8">
                <FileText size={40} className="empty-state-icon mx-auto" />
                <p className="text-sm">No notes yet</p>
              </div>
            ) : (
              notes.map((note, i) => (
                <div key={note.id} className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/8 to-indigo-500/5 border border-purple-500/10 hover:border-purple-500/20 transition-all stagger-item cursor-pointer" style={{ animationDelay: `${i * 0.08}s` }}>
                  <div className="text-sm font-medium text-purple-100 truncate mb-2">{note.title}</div>
                  <div className="text-xs text-purple-400/60 line-clamp-2">{note.content || 'Empty note'}</div>
                  <div className="text-[10px] text-purple-500/40 mt-3">{new Date(note.updated_at).toLocaleDateString()}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Health + Events */}
      <section className="grid lg:grid-cols-3 gap-6 animate-fade-up" style={{ animationDelay: '0.5s' }}>
        {/* Health */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="section-title mb-0"><Heart size={14} /> Wellness</div>
            <button onClick={() => setShowHealthModal(true)} className="tag cursor-pointer">
              <Plus size={12} />
            </button>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5">
              <div className="text-xs text-purple-400/60 uppercase tracking-wider">Sleep</div>
              <div className="text-xl font-medium text-purple-200" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {healthData[0]?.sleep_hours ?? '-'}<span className="text-xs text-purple-400/50 ml-1">h</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5">
              <div className="text-xs text-purple-400/60 uppercase tracking-wider">Water</div>
              <div className="text-xl font-medium text-purple-200" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {healthData[0]?.water_glasses ?? '-'}<span className="text-xs text-purple-400/50 ml-1">glasses</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5">
              <div className="text-xs text-purple-400/60 uppercase tracking-wider">Mood</div>
              <div className="text-2xl">
                {healthData[0]?.mood === 'good' ? '😊' : healthData[0]?.mood === 'okay' ? '😐' : healthData[0]?.mood === 'bad' ? '😔' : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Events */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="section-title mb-0"><Users size={14} /> Upcoming Events</div>
            <button onClick={() => setShowEventModal(true)} className="tag cursor-pointer">
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {events.length === 0 ? (
              <div className="empty-state col-span-2 py-8">
                <Users size={40} className="empty-state-icon mx-auto" />
                <p className="text-sm">No upcoming events</p>
              </div>
            ) : (
              events.map((event, i) => (
                <div key={event.id} className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/10 hover:border-purple-500/20 transition-all stagger-item" style={{ animationDelay: `${i * 0.08}s` }}>
                  <div className="text-sm font-medium text-purple-100 mb-1">{event.title}</div>
                  <div className="text-xs text-purple-400/60">
                    {new Date(event.event_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    {event.event_time && <span className="ml-2">{event.event_time}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="animate-fade-up" style={{ animationDelay: '0.6s' }}>
        <div className="section-title"><MessageSquare size={14} /> Quick Actions</div>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Add Task', onClick: () => setShowTaskModal(true) },
            { label: 'Add Exam', onClick: () => setShowExamModal(true) },
            { label: 'New Note', onClick: () => setShowNoteModal(true) },
            { label: 'Log Health', onClick: () => setShowHealthModal(true) },
          ].map((action, i) => (
            <button key={action.label} onClick={action.onClick} className="tag cursor-pointer stagger-item" style={{ animationDelay: `${i * 0.05}s` }}>
              {action.label} <ChevronRight size={12} className="ml-1 opacity-50" />
            </button>
          ))}
        </div>
      </section>

      {/* Modals */}
      {showTaskModal && (
        <Modal title="New Task" onClose={() => setShowTaskModal(false)}>
          <form onSubmit={addTask} className="space-y-4">
            <div>
              <label className="label block mb-2">Title</label>
              <input className="input-jarvis" placeholder="What needs to be done?" value={taskTitle} onChange={e => setTaskTitle(e.target.value)} autoFocus />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label block mb-2">Priority</label>
                <select className="input-jarvis" value={taskPriority} onChange={e => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="label block mb-2">Due</label>
                <input type="date" className="input-jarvis" value={taskDue} onChange={e => setTaskDue(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn-primary w-full py-3">Create Task</button>
          </form>
        </Modal>
      )}

      {showExamModal && (
        <Modal title="New Exam" onClose={() => setShowExamModal(false)}>
          <form onSubmit={addExam} className="space-y-4">
            <div>
              <label className="label block mb-2">Subject</label>
              <input className="input-jarvis" placeholder="e.g. Mathematics" value={examSubject} onChange={e => setExamSubject(e.target.value)} autoFocus />
            </div>
            <div>
              <label className="label block mb-2">Date</label>
              <input type="date" className="input-jarvis" value={examDate} onChange={e => setExamDate(e.target.value)} />
            </div>
            <button type="submit" className="btn-primary w-full py-3">Add Exam</button>
          </form>
        </Modal>
      )}

      {showNoteModal && (
        <Modal title="New Note" onClose={() => setShowNoteModal(false)}>
          <form onSubmit={addNote} className="space-y-4">
            <div>
              <label className="label block mb-2">Title</label>
              <input className="input-jarvis" placeholder="Note title" value={noteTitle} onChange={e => setNoteTitle(e.target.value)} autoFocus />
            </div>
            <div>
              <label className="label block mb-2">Content</label>
              <textarea className="input-jarvis" rows={4} placeholder="Write your note..." value={noteContent} onChange={e => setNoteContent(e.target.value)} />
            </div>
            <button type="submit" className="btn-primary w-full py-3">Save Note</button>
          </form>
        </Modal>
      )}

      {showEventModal && (
        <Modal title="New Event" onClose={() => setShowEventModal(false)}>
          <form onSubmit={addEvent} className="space-y-4">
            <div>
              <label className="label block mb-2">Title</label>
              <input className="input-jarvis" placeholder="Event name" value={eventTitle} onChange={e => setEventTitle(e.target.value)} autoFocus />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label block mb-2">Date</label>
                <input type="date" className="input-jarvis" value={eventDate} onChange={e => setEventDate(e.target.value)} />
              </div>
              <div>
                <label className="label block mb-2">Time</label>
                <input type="time" className="input-jarvis" value={eventTime} onChange={e => setEventTime(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn-primary w-full py-3">Add Event</button>
          </form>
        </Modal>
      )}

      {showSlotModal && (
        <Modal title="Add Class" onClose={() => setShowSlotModal(false)}>
          <form onSubmit={addSlot} className="space-y-4">
            <div>
              <label className="label block mb-2">Subject</label>
              <input className="input-jarvis" placeholder="e.g. Physics" value={slotSubject} onChange={e => setSlotSubject(e.target.value)} autoFocus />
            </div>
            <div>
              <label className="label block mb-2">Day</label>
              <select className="input-jarvis" value={slotDay} onChange={e => setSlotDay(Number(e.target.value))}>
                {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label block mb-2">Start</label>
                <input type="time" className="input-jarvis" value={slotStart} onChange={e => setSlotStart(e.target.value)} />
              </div>
              <div>
                <label className="label block mb-2">End</label>
                <input type="time" className="input-jarvis" value={slotEnd} onChange={e => setSlotEnd(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="btn-primary w-full py-3">Add Class</button>
          </form>
        </Modal>
      )}

      {showHealthModal && (
        <Modal title="Log Health" onClose={() => setShowHealthModal(false)}>
          <form onSubmit={addHealth} className="space-y-4">
            <div>
              <label className="label block mb-2">Sleep (hours)</label>
              <input type="number" min={0} max={24} className="input-jarvis" value={healthSleep} onChange={e => setHealthSleep(Number(e.target.value))} />
            </div>
            <div>
              <label className="label block mb-2">Water (glasses)</label>
              <input type="number" min={0} max={20} className="input-jarvis" value={healthWater} onChange={e => setHealthWater(Number(e.target.value))} />
            </div>
            <div>
              <label className="label block mb-2">Mood</label>
              <select className="input-jarvis" value={healthMood} onChange={e => setHealthMood(e.target.value as 'good' | 'okay' | 'bad')}>
                <option value="good">Good 😊</option>
                <option value="okay">Okay 😐</option>
                <option value="bad">Bad 😔</option>
              </select>
            </div>
            <button type="submit" className="btn-primary w-full py-3">Save</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

// Modal Component
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={onClose} />
      <div className="glass-card relative z-10 w-full max-w-md p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-6">
          <h3 className="section-title text-sm mb-0">{title}</h3>
          <button onClick={onClose} className="text-purple-400/60 hover:text-purple-300 transition-colors p-1">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
