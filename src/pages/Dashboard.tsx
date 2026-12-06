import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { CheckSquare, CalendarDays, FileText, Heart, Users, Sparkles, Timer, Plus, X, ChevronRight, Target, Zap, Search, Moon, Sun, Focus, Trash2, Edit3, Check, XCircle } from 'lucide-react';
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

function getTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring' as const, stiffness: 400, damping: 30 }
  }
};

// 3D Card Component with mouse parallax
function Card3D({ children, className = '', glowColor = 'rgba(139, 92, 246, 0.15)' }: { children: React.ReactNode; className?: string; glowColor?: string }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [5, -5]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-5, 5]), { stiffness: 300, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) / rect.width);
    y.set((e.clientY - centerY) / rect.height);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      className={`relative ${className}`}
      style={{
        perspective: 1000,
        transformStyle: 'preserve-3d'
      }}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d'
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileHover={{ scale: 1.02 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="relative"
      >
        {/* Ambient glow behind card */}
        <motion.div
          className="absolute -inset-4 rounded-3xl opacity-0 blur-2xl"
          style={{ background: `radial-gradient(circle, ${glowColor}, transparent 70%)` }}
          whileHover={{ opacity: 1, scale: 1.1 }}
          transition={{ duration: 0.3 }}
        />
        <div className="relative z-10" style={{ transform: 'translateZ(20px)' }}>
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Dashboard({ userId, profile }: Props) {
  const [todaySlots, setTodaySlots] = useState<TimetableSlot[]>([]);
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);
  const [upcomingExams, setUpcomingExams] = useState<Exam[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [healthData, setHealthData] = useState<HealthEntry[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [actionError, setActionError] = useState('');

  // Modals
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showExamModal, setShowExamModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  // Focus Mode
  const [focusMode, setFocusMode] = useState(false);
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  // Time of day for ambient theme
  const [timeOfDay] = useState(getTimeOfDay());

  // Mouse position for global parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Timer
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'work' | 'break'>('work');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Edit states
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editExamSubject, setEditExamSubject] = useState('');
  const [editExamDate, setEditExamDate] = useState('');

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

  // Command palette search
  const [commandSearch, setCommandSearch] = useState('');

  // Productivity score calculation
  const productivityScore = Math.min(100,
    ((profile?.study_streak ?? 0) * 10) +
    (pendingTasks.length === 0 ? 20 : Math.max(0, 20 - pendingTasks.length * 2)) +
    (notes.length * 5) +
    (profile?.total_study_minutes ?? 0) / 60
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setDataError('');
    const dow = todayDow();
    const today = new Date().toISOString().split('T')[0];
    const weekFromNow = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

    try {
      const [slotsRes, tasksRes, examsRes, notesRes, healthRes, eventsRes] = await Promise.all([
        supabase.from('timetable_slots').select('*').eq('user_id', userId).eq('day_of_week', dow).order('start_time'),
        supabase.from('tasks').select('*').eq('user_id', userId).eq('completed', false).order('created_at', { ascending: false }).limit(6),
        supabase.from('exams').select('*').eq('user_id', userId).gte('exam_date', today).order('exam_date').limit(4),
        supabase.from('notes').select('*').eq('user_id', userId).order('updated_at', { ascending: false }).limit(4),
        supabase.from('health_entries').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(7),
        supabase.from('events').select('*').eq('user_id', userId).gte('event_date', today).lte('event_date', weekFromNow).order('event_date'),
      ]);

      const results = [slotsRes, tasksRes, examsRes, notesRes, healthRes, eventsRes];
      const failed = results.find(result => result.error);
      if (failed?.error) setDataError('Some dashboard data could not be loaded. You can still use the workspace and retry here.');
      if (slotsRes.data) setTodaySlots(slotsRes.data);
      if (tasksRes.data) setPendingTasks(tasksRes.data);
      if (examsRes.data) setUpcomingExams(examsRes.data);
      if (notesRes.data) setNotes(notesRes.data);
      if (healthRes.data) setHealthData(healthRes.data);
      if (eventsRes.data) setEvents(eventsRes.data);
    } catch {
      setDataError('Your dashboard data could not be loaded. You can still use the workspace and retry here.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Global mouse tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX / window.innerWidth - 0.5);
      mouseY.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  // Command palette keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(true);
      }
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setFocusMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Mouse position transforms (must be before early return)
  const blobX = useTransform(mouseX, [-0.5, 0.5], [100, -100]);
  const blobY = useTransform(mouseY, [-0.5, 0.5], [100, -100]);

  // Timer logic — single source of truth via ref, no nested setState
  const totalSecondsRef = useRef(timerMode === 'work' ? 25 * 60 : 5 * 60);

  useEffect(() => {
    totalSecondsRef.current = timerMode === 'work' ? 25 * 60 : 5 * 60;
    setTimerMinutes(Math.floor(totalSecondsRef.current / 60));
    setTimerSeconds(totalSecondsRef.current % 60);
  }, [timerMode]);

  useEffect(() => {
    if (!timerRunning) return;
    timerRef.current = setInterval(() => {
      totalSecondsRef.current -= 1;
      if (totalSecondsRef.current <= 0) {
        totalSecondsRef.current = 0;
        setTimerRunning(false);
        setTimerMode(prev => prev === 'work' ? 'break' : 'work');
      }
      setTimerMinutes(Math.floor(totalSecondsRef.current / 60));
      setTimerSeconds(totalSecondsRef.current % 60);
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerRunning]);

  // CRUD Operations
  async function toggleTask(id: string, completed: boolean) {
    const { error } = await supabase.from('tasks').update({ completed: !completed }).eq('id', id);
    if (error) { setActionError('Your task could not be updated. Please try again.'); return; }
    setPendingTasks(prev => prev.filter(t => t.id !== id));
  }

  async function deleteTask(id: string) {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) { setActionError('Your task could not be deleted. Please try again.'); return; }
    setPendingTasks(prev => prev.filter(t => t.id !== id));
  }

  async function updateTask(id: string) {
    if (!editTaskTitle.trim()) return;
    const { error } = await supabase.from('tasks').update({ title: editTaskTitle }).eq('id', id);
    if (error) { setActionError('Your task could not be saved. Please try again.'); return; }
    setPendingTasks(prev => prev.map(t => t.id === id ? { ...t, title: editTaskTitle } : t));
    setEditingTaskId(null);
    setEditTaskTitle('');
  }

  async function deleteExam(id: string) {
    const { error } = await supabase.from('exams').delete().eq('id', id);
    if (error) { setActionError('Your exam could not be deleted. Please try again.'); return; }
    setUpcomingExams(prev => prev.filter(e => e.id !== id));
  }

  async function updateExam(id: string) {
    if (!editExamSubject || !editExamDate) return;
    const { error } = await supabase.from('exams').update({ subject: editExamSubject, exam_date: editExamDate }).eq('id', id);
    if (error) { setActionError('Your exam could not be saved. Please try again.'); return; }
    setUpcomingExams(prev => prev.map(e => e.id === id ? { ...e, subject: editExamSubject, exam_date: editExamDate } : e).sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime()));
    setEditingExamId(null);
    setEditExamSubject('');
    setEditExamDate('');
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const { data, error } = await supabase.from('tasks').insert({ user_id: userId, title: taskTitle, priority: taskPriority, due_date: taskDue || null }).select().single();
    if (error || !data) { setActionError('Your task could not be created. Please try again.'); return; }
    setPendingTasks(prev => [data, ...prev]);
    setActionError('');
    setTaskTitle('');
    setTaskPriority('medium');
    setTaskDue('');
    setShowTaskModal(false);
  }

  async function addExam(e: React.FormEvent) {
    e.preventDefault();
    if (!examSubject || !examDate) return;
    const { data, error } = await supabase.from('exams').insert({ user_id: userId, subject: examSubject, exam_date: examDate }).select().single();
    if (error || !data) { setActionError('Your exam could not be created. Please try again.'); return; }
    setUpcomingExams(prev => [...prev, data].sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime()));
    setActionError('');
    setExamSubject('');
    setExamDate('');
    setShowExamModal(false);
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    const { data, error } = await supabase.from('notes').insert({ user_id: userId, title: noteTitle, content: noteContent }).select().single();
    if (error || !data) { setActionError('Your note could not be created. Please try again.'); return; }
    setNotes(prev => [data, ...prev]);
    setActionError('');
    setNoteTitle('');
    setNoteContent('');
    setShowNoteModal(false);
  }

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventTitle || !eventDate) return;
    const { data, error } = await supabase.from('events').insert({ user_id: userId, title: eventTitle, event_date: eventDate, event_time: eventTime || null }).select().single();
    if (error || !data) { setActionError('Your event could not be created. Please try again.'); return; }
    setEvents(prev => [...prev, data].sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()));
    setActionError('');
    setEventTitle('');
    setEventDate('');
    setEventTime('');
    setShowEventModal(false);
  }

  async function addSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!slotSubject || !slotStart || !slotEnd) return;
    const { data, error } = await supabase.from('timetable_slots').insert({ user_id: userId, subject: slotSubject, day_of_week: slotDay, start_time: slotStart, end_time: slotEnd, color: slotColor }).select().single();
    if (error || !data) { setActionError('Your class could not be added. Please try again.'); return; }
    if (slotDay === todayDow()) setTodaySlots(prev => [...prev, data].sort((a, b) => a.start_time.localeCompare(b.start_time)));
    setActionError('');
    setSlotSubject('');
    setSlotStart('');
    setSlotEnd('');
    setShowSlotModal(false);
  }

  async function addHealth(e: React.FormEvent) {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase.from('health_entries').insert({ user_id: userId, date: today, sleep_hours: healthSleep, water_glasses: healthWater, mood: healthMood }).select().single();
    if (error || !data) { setActionError('Your wellness log could not be saved. Please try again.'); return; }
    setHealthData(prev => [data, ...prev.slice(0, 6)]);
    setActionError('');
    setShowHealthModal(false);
  }

  // Command palette actions
  const commands = [
    { id: 'add-task', label: 'Add a new task', action: () => setShowTaskModal(true), icon: <CheckSquare size={16} /> },
    { id: 'add-exam', label: 'Add a new exam', action: () => setShowExamModal(true), icon: <Target size={16} /> },
    { id: 'add-note', label: 'Create a new note', action: () => setShowNoteModal(true), icon: <FileText size={16} /> },
    { id: 'add-event', label: 'Add an event', action: () => setShowEventModal(true), icon: <Users size={16} /> },
    { id: 'add-class', label: 'Add a class to timetable', action: () => setShowSlotModal(true), icon: <CalendarDays size={16} /> },
    { id: 'focus-mode', label: 'Enter Focus Mode', action: () => { setFocusMode(true); if (pendingTasks[0]) setFocusTaskId(pendingTasks[0].id); }, icon: <Focus size={16} /> },
    { id: 'timer', label: 'Start Focus Timer', action: () => setTimerRunning(true), icon: <Timer size={16} /> },
  ];

  // Parse natural language commands
  const parseCommand = useCallback((input: string) => {
    const lower = input.toLowerCase();

    // Add exam: "Add a chemistry exam next Friday"
    const examMatch = lower.match(/add\s+(?:a\s+)?(\w+)\s+exam\s+(?:on\s+)?(?:next\s+)?(\w+)/i);
    if (examMatch) {
      return {
        action: () => {
          setExamSubject(examMatch[1].charAt(0).toUpperCase() + examMatch[1].slice(1));
          setShowExamModal(true);
        },
        label: `Add ${examMatch[1]} exam`
      };
    }

    // Add task: "Add task to study math"
    const taskMatch = lower.match(/add\s+(?:a\s+)?task\s+(?:to\s+)?(.+)/i);
    if (taskMatch) {
      return {
        action: () => {
          setTaskTitle(taskMatch[1].charAt(0).toUpperCase() + taskMatch[1].slice(1));
          setShowTaskModal(true);
        },
        label: `Add task: ${taskMatch[1]}`
      };
    }

    return null;
  }, []);

  const filteredCommands = commandSearch.trim()
    ? [...commands, parseCommand(commandSearch)].filter((c): c is typeof commands[0] => c !== null)
    : commands;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          className="text-center space-y-6"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <motion.div
            className="relative w-20 h-20 mx-auto"
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          >
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/20 to-indigo-500/20" />
            <div className="absolute inset-2 rounded-xl bg-gradient-to-br from-purple-600/30 to-indigo-600/30 border border-purple-500/20 flex items-center justify-center">
              <Sparkles size={28} className="text-purple-400" />
            </div>
          </motion.div>
          <motion.div
            className="text-purple-200 font-medium tracking-wide"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}
          >
            Initializing
          </motion.div>
        </motion.div>
      </div>
    );
  }

  const statsCards = [
    { label: 'Streak', value: `${profile?.study_streak ?? 0}`, icon: <Zap size={16} className="text-amber-400" />, color: '#F59E0B' },
    { label: 'Study Time', value: `${Math.floor((profile?.total_study_minutes ?? 0) / 60)}h`, icon: <Timer size={16} className="text-purple-400" />, color: '#8B5CF6' },
    { label: 'Tasks', value: `${pendingTasks.length}`, icon: <CheckSquare size={16} className="text-emerald-400" />, color: '#10B981' },
    { label: 'Exams', value: `${upcomingExams.length}`, icon: <Target size={16} className="text-pink-400" />, color: '#EC4899' },
  ];

  const greet = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <motion.div
      className={`max-w-7xl mx-auto space-y-8 pb-12 relative ${focusMode ? 'focus-mode-active' : ''}`}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Ambient lighting overlay */}
      <motion.div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: `radial-gradient(ellipse 80% 50% at 50% 0%, var(--tw-gradient-stops))`
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ duration: 1 }}
      />

      {/* Floating light blobs */}
      <motion.div
        className="fixed w-[800px] h-[800px] rounded-full pointer-events-none z-0"
        style={{
          background: `radial-gradient(circle, rgba(139, 92, 246, 0.08), transparent 60%)`,
          x: blobX,
          y: blobY,
        }}
        animate={{
          x: [0, 50, -30, 0],
          y: [0, -30, 50, 0],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Command Palette */}
      <AnimatePresence>
        {showCommandPalette && (
          <motion.div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
              onClick={() => setShowCommandPalette(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="relative z-10 w-full max-w-xl mx-4 glass-card p-4"
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            >
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-purple-500/10">
                <Search size={18} className="text-purple-400/60" />
                <input
                  className="flex-1 bg-transparent text-purple-100 outline-none placeholder-purple-400/40"
                  placeholder="Type a command or search..."
                  value={commandSearch}
                  onChange={e => setCommandSearch(e.target.value)}
                  autoFocus
                />
                <kbd className="text-[10px] text-purple-400/40 px-2 py-1 rounded-md bg-purple-500/10">ESC</kbd>
              </div>
              <div className="space-y-1 max-h-[50vh] overflow-y-auto">
                {filteredCommands.map((cmd, i) => (
                  <motion.button
                    key={cmd.id}
                    onClick={() => { cmd.action(); setShowCommandPalette(false); setCommandSearch(''); }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-purple-500/10 transition-colors text-left"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <span className="text-purple-400/60">{cmd.icon}</span>
                    <span className="text-sm text-purple-100">{cmd.label}</span>
                    <ChevronRight size={14} className="ml-auto text-purple-400/40" />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Focus Mode Overlay */}
      <AnimatePresence>
        {focusMode && (
          <motion.div
            className="focus-mode-overlay fixed inset-0 z-50 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/95 backdrop-blur-2xl"
              onClick={() => setFocusMode(false)}
            />
            <motion.div
              className="relative z-10 text-center max-w-lg mx-4"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <motion.div
                className="text-purple-400/40 text-xs uppercase tracking-widest mb-4"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                Focus Mode
              </motion.div>
              <motion.div
                className="text-2xl text-purple-100 mb-8"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                {pendingTasks.length === 0
                  ? 'No pending tasks. Add one, then use Focus Mode to zero in on it.'
                  : pendingTasks.find(t => t.id === focusTaskId)?.title ?? pendingTasks[0].title}
              </motion.div>
              <div className="flex gap-4 justify-center">
                <motion.button
                  onClick={() => {
                    const idx = pendingTasks.findIndex(t => t.id === focusTaskId);
                    if (idx < pendingTasks.length - 1) setFocusTaskId(pendingTasks[idx + 1].id);
                  }}
                  className="btn-ghost"
                  disabled={pendingTasks.length < 2}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Next Task
                </motion.button>
                <motion.button
                  onClick={() => setFocusMode(false)}
                  className="btn-primary"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Exit Focus
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {dataError && (
        <motion.div variants={itemVariants} className="flex items-center justify-between gap-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          <span>{dataError}</span>
          <button onClick={loadDashboard} className="btn-ghost shrink-0 px-3 py-2 text-xs">Retry</button>
        </motion.div>
      )}

      {actionError && (
        <motion.div variants={itemVariants} className="flex items-center justify-between gap-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
          <span>{actionError}</span>
          <button onClick={() => setActionError('')} className="btn-ghost shrink-0 px-3 py-2 text-xs">Dismiss</button>
        </motion.div>
      )}

      {/* Header Section */}
      <motion.section variants={itemVariants}>
        <Card3D>
          <div className="glass-card p-8 relative overflow-hidden">
            <div className="glow-ambient" />
            <div className="relative z-10 flex items-start justify-between">
              <div className="space-y-3">
                <motion.div
                  className="text-purple-400/60 text-xs tracking-[0.2em] uppercase flex items-center gap-2"
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                >
                  {timeOfDay === 'night' ? <Moon size={12} /> : <Sun size={12} />}
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </motion.div>
                <motion.h1
                  className="text-3xl font-medium text-purple-50 tracking-tight"
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                >
                  {greet()}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-purple-300">{profile?.name ?? 'Student'}</span>
                </motion.h1>
                <p className="text-purple-400/70 text-sm max-w-md">
                  {todaySlots.length > 0
                    ? `You have ${todaySlots.length} scheduled class${todaySlots.length > 1 ? 'es' : ''} today. Stay focused.`
                    : 'No classes today. A perfect day for deep work.'}
                </p>
              </div>
              <div className="hidden lg:flex items-center gap-4">
                <motion.button
                  onClick={() => setShowCommandPalette(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs hover:bg-purple-500/15 transition-colors"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                >
                  <Search size={14} />
                  Command Palette
                  <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 ml-1">⌘K</kbd>
                </motion.button>
                <motion.button
                  onClick={() => { setFocusMode(true); if (pendingTasks[0]) setFocusTaskId(pendingTasks[0].id); }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-700/20 border border-purple-500/30 text-purple-200 text-xs hover:bg-purple-700/30 transition-colors"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                >
                  <Focus size={14} />
                  Focus Mode
                </motion.button>
              </div>
            </div>
          </div>
        </Card3D>
      </motion.section>

      {/* Stats Grid + Productivity Score */}
      <section className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {statsCards.map((card, i) => (
          <motion.div key={card.label} variants={itemVariants}>
            <Card3D glowColor={`rgba(${card.color === '#F59E0B' ? '245, 158, 11' : card.color === '#8B5CF6' ? '139, 92, 246' : card.color === '#10B981' ? '16, 185, 129' : '236, 72, 153'}, 0.15)`}>
              <div className="glass-card p-5 relative group">
                <div className="flex items-start justify-between mb-4">
                  <motion.div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: `linear-gradient(135deg, ${card.color}15, ${card.color}08)` }}
                    whileHover={{ rotate: 6, scale: 1.1 }}
                    transition={{ type: 'spring', stiffness: 400 }}
                  >
                    {card.icon}
                  </motion.div>
                </div>
                <motion.div
                  className="text-2xl font-semibold text-purple-100 tracking-tight"
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  {card.value}
                </motion.div>
                <div className="text-xs text-purple-400/60 uppercase tracking-wider mt-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  {card.label}
                </div>
              </div>
            </Card3D>
          </motion.div>
        ))}

        {/* Productivity Score */}
        <motion.div variants={itemVariants} className="col-span-2">
          <Card3D glowColor="rgba(139, 92, 246, 0.2)">
            <div className="glass-card p-5 relative">
              <div className="section-title mb-3"><Sparkles size={14} /> Productivity Score</div>
              <div className="flex items-center gap-4">
                <motion.div
                  className="text-4xl font-semibold text-purple-200"
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.3 }}
                >
                  {Math.round(productivityScore)}
                </motion.div>
                <div className="flex-1">
                  <div className="h-2 bg-purple-500/10 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-purple-500 to-purple-400 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${productivityScore}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </Card3D>
        </motion.div>
      </section>

      {/* Exam Countdown - 3D Holographic */}
      {upcomingExams.length > 0 && (
        <motion.section variants={itemVariants}>
          <div className="section-title"><Target size={14} /> Exam Countdown</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upcomingExams.map((exam, i) => {
              const days = daysUntil(exam.exam_date);
              const progress = Math.max(0, Math.min(100, (30 - days) / 30 * 100));
              const urgency = days <= 3 ? '#EC4899' : days <= 7 ? '#F59E0B' : '#8B5CF6';

              return (
                <motion.div key={exam.id} variants={itemVariants}>
                  <Card3D glowColor={`${urgency}20`}>
                    <div className="glass-card p-6 relative overflow-hidden group">
                      {/* Circular progress ring */}
                      <svg className="absolute -top-10 -right-10 w-32 h-32 opacity-20" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="45" fill="none" stroke={urgency} strokeWidth="1" opacity="0.3" />
                        <motion.circle
                          cx="50" cy="50" r="45" fill="none"
                          stroke={urgency}
                          strokeWidth="2"
                          strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: progress / 100 }}
                          transition={{ duration: 1.5, delay: i * 0.2 }}
                          style={{
                            strokeDasharray: '283',
                            strokeDashoffset: '70',
                            transform: 'rotate(-90deg)',
                            transformOrigin: '50% 50%'
                          }}
                        />
                      </svg>

                      <div className="relative z-10">
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-xs text-purple-400/50 uppercase tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                            {new Date(exam.exam_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                          </div>
                          <div className="flex gap-1">
                            <motion.button
                              onClick={() => {
                                setEditingExamId(exam.id);
                                setEditExamSubject(exam.subject);
                                setEditExamDate(exam.exam_date);
                              }}
                              className="p-1.5 rounded-lg text-purple-400/40 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <Edit3 size={12} />
                            </motion.button>
                            <motion.button
                              onClick={() => deleteExam(exam.id)}
                              className="p-1.5 rounded-lg text-purple-400/40 hover:text-pink-400 hover:bg-pink-500/10 transition-all"
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                            >
                              <Trash2 size={12} />
                            </motion.button>
                          </div>
                        </div>

                        {editingExamId === exam.id ? (
                          <div className="space-y-2">
                            <input
                              className="input-jarvis text-sm"
                              value={editExamSubject}
                              onChange={e => setEditExamSubject(e.target.value)}
                              autoFocus
                            />
                            <input
                              type="date"
                              className="input-jarvis text-sm"
                              value={editExamDate}
                              onChange={e => setEditExamDate(e.target.value)}
                            />
                            <div className="flex gap-2">
                              <button onClick={() => updateExam(exam.id)} className="btn-primary flex-1 py-2 text-xs"><Check size={12} className="inline mr-1" />Save</button>
                              <button onClick={() => setEditingExamId(null)} className="btn-ghost flex-1 py-2 text-xs"><XCircle size={12} className="inline mr-1" />Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <motion.div
                              className="text-lg font-medium text-purple-100 mb-4 truncate"
                              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                              animate={{ opacity: [0.7, 1, 0.7] }}
                              transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
                            >
                              {exam.subject}
                            </motion.div>
                            <div className="flex items-end gap-1">
                              <motion.span
                                className="text-4xl font-semibold"
                                style={{ fontFamily: 'Space Grotesk, sans-serif', color: urgency }}
                                initial={{ scale: 1 }}
                                animate={{ scale: [1, 1.05, 1] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                              >
                                {days}
                              </motion.span>
                              <span className="text-sm text-purple-400/60 mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>days</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </Card3D>
                </motion.div>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Timer + Today's Schedule */}
      <motion.section className="grid lg:grid-cols-5 gap-6" variants={itemVariants}>
        {/* Focus Timer */}
        <motion.div className="lg:col-span-2" variants={itemVariants}>
          <Card3D>
            <div className="glass-card p-8 relative overflow-hidden">
              <div className="section-title mb-6"><Timer size={14} /> Focus Timer</div>
              <div className="relative flex flex-col items-center">
                {/* Timer Ring */}
                <motion.div
                  className="relative w-48 h-48 mb-8"
                  style={{ perspective: 500 }}
                >
                  <motion.div
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-purple-500/10 to-indigo-500/10"
                    animate={{ rotateY: mouseY.get() * 20 }}
                  />
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(139, 92, 246, 0.1)" strokeWidth="6" />
                    <motion.circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke="url(#timerGradient)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={`${((timerMode === 'work' ? 25 : 5) * 60 - (timerMinutes * 60 + timerSeconds)) / ((timerMode === 'work' ? 25 : 5) * 60) * 264} 264`}
                      className="timer-ring"
                      animate={{ opacity: timerRunning ? 1 : 0.7 }}
                    />
                    <defs>
                      <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#A855F7" />
                        <stop offset="100%" stopColor="#8B5CF6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <motion.div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ transform: 'translateZ(20px)' }}
                  >
                    <div className="text-center">
                      <motion.div
                        className="text-4xl font-medium text-purple-100 tracking-tight"
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        animate={{ scale: timerRunning && timerSeconds === 0 ? [1, 1.05, 1] : 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        {String(timerMinutes).padStart(2, '0')}:{String(timerSeconds).padStart(2, '0')}
                      </motion.div>
                      <div className="text-xs text-purple-400/50 uppercase tracking-wider mt-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                        {timerMode === 'work' ? 'Focus' : 'Break'}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
                <div className="flex gap-3">
                  <motion.button
                    onClick={() => setTimerRunning(!timerRunning)}
                    className="btn-primary px-6"
                    whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(139, 92, 246, 0.3)' }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {timerRunning ? 'Pause' : 'Start'}
                  </motion.button>
                  <motion.button
                    onClick={() => { setTimerRunning(false); setTimerMode('work'); totalSecondsRef.current = 25 * 60; setTimerMinutes(25); setTimerSeconds(0); }}
                    className="btn-ghost"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Reset
                  </motion.button>
                </div>
              </div>
            </div>
          </Card3D>
        </motion.div>

        {/* Today's Schedule */}
        <motion.div className="lg:col-span-3" variants={itemVariants}>
          <Card3D>
            <div className="glass-card p-6 relative overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <div className="section-title mb-0"><CalendarDays size={14} /> Today's Schedule</div>
                <motion.button
                  onClick={() => setShowSlotModal(true)}
                  className="tag cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Plus size={12} /> Add
                </motion.button>
              </div>
              {todaySlots.length === 0 ? (
                <div className="empty-state">
                  <CalendarDays size={48} className="empty-state-icon mx-auto" />
                  <p className="text-sm">No classes scheduled for today</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todaySlots.map((slot, i) => (
                    <motion.div
                      key={slot.id}
                      className="timeline-item pb-3"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <motion.div
                        className="flex items-center gap-4 p-3 rounded-xl bg-purple-500/5 border border-purple-500/10"
                        whileHover={{ borderColor: 'rgba(139, 92, 246, 0.3)', scale: 1.02 }}
                      >
                        <div className="text-xs text-purple-400/60 w-14" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                          {slot.start_time}
                        </div>
                        <motion.div
                          className="w-1 h-8 rounded-full flex-shrink-0"
                          style={{ background: slot.color }}
                          animate={{ scaleY: [1, 1.1, 1] }}
                          transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-purple-100 truncate">{slot.subject}</div>
                          <div className="text-xs text-purple-400/50">{slot.start_time} - {slot.end_time}</div>
                        </div>
                        {slot.room && <span className="tag text-[10px]">{slot.room}</span>}
                      </motion.div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </Card3D>
        </motion.div>
      </motion.section>

      {/* Tasks + Notes */}
      <motion.section className="grid lg:grid-cols-2 gap-6" variants={itemVariants}>
        {/* Tasks */}
        <motion.div variants={itemVariants}>
          <Card3D>
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="section-title mb-0"><CheckSquare size={14} /> Tasks</div>
                <motion.button
                  onClick={() => setShowTaskModal(true)}
                  className="tag cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Plus size={12} /> Add
                </motion.button>
              </div>
              <div className="space-y-2">
                {pendingTasks.length === 0 ? (
                  <div className="empty-state py-8">
                    <CheckSquare size={40} className="empty-state-icon mx-auto" />
                    <p className="text-sm">All tasks completed</p>
                  </div>
                ) : (
                  pendingTasks.map((task, i) => (
                    <motion.div
                      key={task.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/5 border border-transparent group"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      whileHover={{ borderColor: 'rgba(139, 92, 246, 0.2)', scale: 1.02 }}
                    >
                      <motion.button
                        onClick={() => toggleTask(task.id, task.completed)}
                        className="w-5 h-5 rounded-lg border-2 border-purple-500/30 transition-all flex-shrink-0 flex items-center justify-center"
                        whileHover={{ scale: 1.1, borderColor: 'rgba(139, 92, 246, 0.6)' }}
                        whileTap={{ scale: 0.9 }}
                      />
                      <div className="flex-1 min-w-0">
                        {editingTaskId === task.id ? (
                          <input
                            className="input-jarvis text-sm"
                            value={editTaskTitle}
                            onChange={e => setEditTaskTitle(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') updateTask(task.id);
                              if (e.key === 'Escape') setEditingTaskId(null);
                            }}
                            autoFocus
                          />
                        ) : (
                          <div className="text-sm text-purple-100 truncate">{task.title}</div>
                        )}
                        {task.due_date && (
                          <div className="text-xs text-purple-400/50">{new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                        )}
                      </div>
                      <motion.div
                        className={`w-2 h-2 rounded-full ${task.priority === 'high' ? 'bg-pink-400' : task.priority === 'medium' ? 'bg-amber-400' : 'bg-emerald-400'}`}
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {editingTaskId !== task.id && (
                          <motion.button
                            onClick={() => {
                              setEditingTaskId(task.id);
                              setEditTaskTitle(task.title);
                            }}
                            className="p-1.5 rounded-lg text-purple-400/40 hover:text-purple-300 hover:bg-purple-500/10 transition-all"
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                          >
                            <Edit3 size={12} />
                          </motion.button>
                        )}
                        <motion.button
                          onClick={() => deleteTask(task.id)}
                          className="p-1.5 rounded-lg text-purple-400/40 hover:text-pink-400 hover:bg-pink-500/10 transition-all"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <Trash2 size={12} />
                        </motion.button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </Card3D>
        </motion.div>

        {/* Notes */}
        <motion.div variants={itemVariants}>
          <Card3D>
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="section-title mb-0"><FileText size={14} /> Notes</div>
                <motion.button
                  onClick={() => setShowNoteModal(true)}
                  className="tag cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Plus size={12} /> New
                </motion.button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {notes.length === 0 ? (
                  <div className="empty-state col-span-2 py-8">
                    <FileText size={40} className="empty-state-icon mx-auto" />
                    <p className="text-sm">No notes yet</p>
                  </div>
                ) : (
                  notes.map((note, i) => (
                    <motion.div
                      key={note.id}
                      className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/8 to-indigo-500/5 border border-purple-500/10 cursor-pointer"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.08 }}
                      whileHover={{
                        scale: 1.03,
                        y: -4,
                        borderColor: 'rgba(139, 92, 246, 0.3)',
                        boxShadow: '0 10px 30px rgba(139, 92, 246, 0.1)'
                      }}
                    >
                      <div className="text-sm font-medium text-purple-100 truncate mb-2">{note.title}</div>
                      <div className="text-xs text-purple-400/60 line-clamp-2">{note.content || 'Empty note'}</div>
                      <div className="text-[10px] text-purple-500/40 mt-3">{new Date(note.updated_at).toLocaleDateString()}</div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </Card3D>
        </motion.div>
      </motion.section>

      {/* Health + Events */}
      <motion.section className="grid lg:grid-cols-3 gap-6" variants={itemVariants}>
        {/* Health */}
        <motion.div variants={itemVariants}>
          <Card3D>
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="section-title mb-0"><Heart size={14} /> Wellness</div>
                <motion.button
                  onClick={() => setShowHealthModal(true)}
                  className="tag cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Plus size={12} />
                </motion.button>
              </div>
              <div className="space-y-4">
                {[
                  { label: 'Sleep', value: healthData[0]?.sleep_hours, unit: 'h', icon: '😴' },
                  { label: 'Water', value: healthData[0]?.water_glasses, unit: 'glasses', icon: '💧' },
                  { label: 'Mood', value: healthData[0]?.mood === 'good' ? '😊' : healthData[0]?.mood === 'okay' ? '😐' : healthData[0]?.mood === 'bad' ? '😔' : '—', unit: '', icon: '' }
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    whileHover={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}
                  >
                    <div className="text-xs text-purple-400/60 uppercase tracking-wider">{item.label}</div>
                    <motion.div
                      className="text-xl font-medium text-purple-200"
                      style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                      whileHover={{ scale: 1.05 }}
                    >
                      {item.value ?? '—'}<span className="text-xs text-purple-400/50 ml-1">{item.unit}</span>
                    </motion.div>
                  </motion.div>
                ))}
              </div>
            </div>
          </Card3D>
        </motion.div>

        {/* Events */}
        <motion.div className="lg:col-span-2" variants={itemVariants}>
          <Card3D>
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="section-title mb-0"><Users size={14} /> Upcoming Events</div>
                <motion.button
                  onClick={() => setShowEventModal(true)}
                  className="tag cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Plus size={12} /> Add
                </motion.button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {events.length === 0 ? (
                  <div className="empty-state col-span-2 py-8">
                    <Users size={40} className="empty-state-icon mx-auto" />
                    <p className="text-sm">No upcoming events</p>
                  </div>
                ) : (
                  events.map((event, i) => (
                    <motion.div
                      key={event.id}
                      className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/10"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.08 }}
                      whileHover={{
                        scale: 1.03,
                        borderColor: 'rgba(139, 92, 246, 0.3)'
                      }}
                    >
                      <div className="text-sm font-medium text-purple-100 mb-1">{event.title}</div>
                      <div className="text-xs text-purple-400/60">
                        {new Date(event.event_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        {event.event_time && <span className="ml-2">{event.event_time}</span>}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </Card3D>
        </motion.div>
      </motion.section>

      {/* Modals */}
      <AnimatePresence>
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
              <motion.button type="submit" className="btn-primary w-full py-3" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Create Task
              </motion.button>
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
              <motion.button type="submit" className="btn-primary w-full py-3" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Add Exam
              </motion.button>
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
              <motion.button type="submit" className="btn-primary w-full py-3" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Save Note
              </motion.button>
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
              <motion.button type="submit" className="btn-primary w-full py-3" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Add Event
              </motion.button>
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
              <motion.button type="submit" className="btn-primary w-full py-3" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Add Class
              </motion.button>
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
              <motion.button type="submit" className="btn-primary w-full py-3" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                Save
              </motion.button>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* CSS for Focus Mode */}
      <style>{`
        .focus-mode-active > *:not(.focus-mode-overlay) {
          filter: blur(10px);
          opacity: 0.3;
          pointer-events: none;
        }
        .focus-mode-overlay {
          filter: none;
          opacity: 1;
          pointer-events: auto;
        }
      `}</style>
    </motion.div>
  );
}

// Modal Component with Framer Motion
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="absolute inset-0 bg-black/90 backdrop-blur-xl"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        className="glass-card relative z-10 w-full max-w-md p-6"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="section-title text-sm mb-0">{title}</h3>
          <motion.button
            onClick={onClose}
            className="text-purple-400/60 hover:text-purple-300 transition-colors p-1"
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
          >
            <X size={18} />
          </motion.button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}
