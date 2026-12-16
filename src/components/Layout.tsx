import { memo, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  ChefHat,
  CheckSquare,
  ChevronRight,
  Gamepad2,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Menu,
  NotebookPen,
  Search,
  Settings,
  Sparkles,
  Target,
  Timer,
  Users,
  User,
  WalletCards,
  X,
} from 'lucide-react';
import type { Page } from '../types';
import { playSuitUpSound, speakGreeting, type JarvisSettings } from '../lib/jarvisVoice';

interface Props {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  children: React.ReactNode;
  profileName: string;
  avatarColor: string;
  onSignOut: () => void;
  settings: JarvisSettings;
  wallpaperUrl: string | null;
}

interface Particle {
  id: number;
  x: number;
  size: number;
  duration: number;
  delay: number;
}

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  profileName: string;
  avatarColor: string;
  onSignOut: () => void;
  time: Date;
}

const navSections: { label: string; items: { id: Page; label: string; icon: React.ReactNode }[] }[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
      { id: 'tasks', label: 'Tasks', icon: <CheckSquare size={17} /> },
      { id: 'timetable', label: 'Timetable', icon: <Calendar size={17} /> },
      { id: 'exams', label: 'Exams', icon: <Target size={17} /> },
      { id: 'notes', label: 'Notes', icon: <NotebookPen size={17} /> },
    ],
  },
  {
    label: 'Wellness',
    items: [
      { id: 'health', label: 'Health', icon: <HeartPulse size={17} /> },
      { id: 'calendar', label: 'Calendar', icon: <Calendar size={17} /> },
    ],
  },
  {
    label: 'Life Lab',
    items: [
      { id: 'money', label: 'Money', icon: <WalletCards size={17} /> },
      { id: 'kitchen', label: 'Kitchen', icon: <ChefHat size={17} /> },
      { id: 'games', label: 'Games', icon: <Gamepad2 size={17} /> },
    ],
  },
  {
    label: 'Tools',
    items: [
      { id: 'timer', label: 'Study Timer', icon: <Timer size={17} /> },
      { id: 'settings', label: 'Settings', icon: <Settings size={17} /> },
      { id: 'chat', label: 'AI Assistant', icon: <MessageSquare size={17} /> },
      { id: 'family', label: 'Family Portal', icon: <Users size={17} /> },
      { id: 'profile', label: 'Profile', icon: <User size={17} /> },
    ],
  },
];

const pageTitles: Record<Page, string> = {
  dashboard: 'Dashboard',
  tasks: 'Tasks',
  timetable: 'Timetable',
  exams: 'Exams',
  notes: 'Notes',
  health: 'Health',
  calendar: 'Calendar',
  timer: 'Study Timer',
  chat: 'AI Assistant',
  settings: 'Settings',
  family: 'Family Portal',
  profile: 'Profile',
  money: 'Money',
  kitchen: 'Kitchen',
  games: 'Games',
};

const Sidebar = memo(function Sidebar({ currentPage, onNavigate, profileName, avatarColor, onSignOut, time }: SidebarProps) {
  const initials = profileName.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="flex h-full flex-col px-3 py-4">
      <div className="flex items-center gap-3 px-3 py-3">
        <div className="brand-mark">
          <Sparkles size={17} strokeWidth={2.5} />
        </div>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold tracking-tight text-white">JARVIS</div>
          <div className="text-[9px] font-medium uppercase tracking-[0.22em] text-fuchsia-300/55">Student OS</div>
        </div>
      </div>

      <div className="sidebar-clock mt-6">
        <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/35">Local time</div>
        <div className="mt-2 font-mono text-[17px] tracking-[0.08em] text-white/90">
          {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        <div className="mt-1 text-[10px] text-white/35">
          {time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>

      <div className="mt-6 flex-1 space-y-6 overflow-y-auto scrollbar-hide">
        {navSections.map(section => (
          <div key={section.label}>
            <div className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">{section.label}</div>
            <nav className="mt-2 space-y-1">
              {section.items.map(item => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`sidebar-nav-item ${active ? 'is-active' : ''}`}
                  >
                    <span className="relative z-10 flex items-center gap-3">
                      <span className={active ? 'text-white' : 'text-white/40'}>{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {active && <ChevronRight size={14} className="relative z-10 ml-auto text-white/75" />}
                  </button>
                );
              })}
            </nav>
          </div>
        ))}

        <div className="px-3">
          <div className="rounded-2xl border border-fuchsia-400/15 bg-gradient-to-br from-fuchsia-500/10 to-transparent p-3">
            <div className="flex items-center gap-2 text-[11px] font-medium text-white/75">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.8)]" />
              Study system online
            </div>
            <div className="mt-2 text-[10px] leading-relaxed text-white/35">Your workspace is ready for a focused session.</div>
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-white/[0.07] pt-4">
        <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]" onClick={() => onNavigate('profile')}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${avatarColor}, ${avatarColor}bb)` }}>
            {initials}
          </div>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-medium text-white/85">{profileName}</span>
            <span className="block text-[10px] text-white/35">Student account</span>
          </span>
          <ChevronRight size={14} className="text-white/25" />
        </button>
        <button onClick={onSignOut} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-[11px] text-white/35 transition-colors hover:bg-rose-500/10 hover:text-rose-300">
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </div>
  );
});

export default function Layout({ currentPage, onNavigate, children, profileName, avatarColor, onSignOut, settings, wallpaperUrl }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [time, setTime] = useState(new Date());
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [showOpening, setShowOpening] = useState(true);
  const [booted, setBooted] = useState(false);
  const dismissTimer = useRef<number | null>(null);

  useEffect(() => () => { if (dismissTimer.current) window.clearTimeout(dismissTimer.current); }, []);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setParticles(Array.from({ length: 16 }, (_, id) => ({
      id,
      x: Math.random() * 100,
      size: 2 + Math.random() * 3,
      duration: 24 + Math.random() * 24,
      delay: Math.random() * 20,
    })));
  }, []);

  useEffect(() => {
    // auto-dismiss only if the user never taps Initialize (no sound without a tap)
    dismissTimer.current = window.setTimeout(() => setShowOpening(false), 6000);
    return () => { if (dismissTimer.current) window.clearTimeout(dismissTimer.current); };
  }, []);

  const initializeSystem = () => {
    if (booted) return;
    setBooted(true);
    if (dismissTimer.current) window.clearTimeout(dismissTimer.current);
    playSuitUpSound();
    speakGreeting(settings.jarvis_name || profileName, settings);
    dismissTimer.current = window.setTimeout(() => setShowOpening(false), 4200);
  };

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => setMousePosition({ x: event.clientX, y: event.clientY });
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const [pointerWave, setPointerWave] = useState({ x: 0.5, y: 0.5 });
  useEffect(() => {
    let frame = 0;
    const handleWaveMove = (event: MouseEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setPointerWave({ x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight });
      });
    };
    window.addEventListener('mousemove', handleWaveMove);
    return () => { window.removeEventListener('mousemove', handleWaveMove); cancelAnimationFrame(frame); };
  }, []);

  const navigate = (page: Page) => {
    onNavigate(page);
    setSidebarOpen(false);
  };

  const pageTitle = pageTitles[currentPage] ?? 'Dashboard';

  return (
    <div className="app-shell flex min-h-screen overflow-hidden">
      <div className="ambient-bg" />
      <div className="aurora-glow" aria-hidden="true" />
      {wallpaperUrl && <div className="fixed inset-0 z-[-1] bg-cover bg-center opacity-40" style={{ backgroundImage: `url(${wallpaperUrl})` }} />}
      <div className="wave-layer wave-layer-1" style={{ ['--mx' as string]: pointerWave.x, ['--my' as string]: pointerWave.y }} aria-hidden="true" />
      <div className="wave-layer wave-layer-2" style={{ ['--mx' as string]: pointerWave.x, ['--my' as string]: pointerWave.y }} aria-hidden="true" />
      <div className="wave-layer wave-layer-3" style={{ ['--mx' as string]: pointerWave.x, ['--my' as string]: pointerWave.y }} aria-hidden="true" />
      <div className="hud-grid" />
      <div className="particle-field">
        {particles.map(particle => (
          <div key={particle.id} className="particle" style={{ left: `${particle.x}%`, width: particle.size, height: particle.size, animationDuration: `${particle.duration}s`, animationDelay: `${particle.delay}s` }} />
        ))}
      </div>
      <div className="pointer-glow" style={{ left: mousePosition.x - 280, top: mousePosition.y - 280 }} />

      <AnimatePresence>
        {showOpening && (
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-[#08060d]"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06 }}
            transition={{ duration: 0.55, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(224,64,255,.18),transparent_34%),radial-gradient(circle_at_30%_80%,rgba(113,54,217,.16),transparent_32%)]" />
            <div className="relative flex flex-col items-center">
              <motion.div className="relative h-56 w-56" initial={{ scale: 0.65, rotate: -18 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 1.05, type: 'spring', stiffness: 120, damping: 16 }}>
                <motion.div className="absolute inset-8 rounded-[38%] border border-fuchsia-200/40 bg-gradient-to-br from-fuchsia-300/25 via-violet-500/20 to-cyan-300/10 shadow-[0_0_70px_rgba(220,64,255,.35)]" animate={{ rotate: 360, borderRadius: ['38%', '50%', '38%'] }} transition={{ rotate: { duration: 8, repeat: Infinity, ease: 'linear' }, borderRadius: { duration: 3, repeat: Infinity, ease: 'easeInOut' } }} />
                <motion.div className="absolute inset-14 rounded-full border border-cyan-200/60" animate={{ rotate: -360, scale: [1, 1.08, 1] }} transition={{ rotate: { duration: 5, repeat: Infinity, ease: 'linear' }, scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } }} />
                <motion.div className="absolute inset-[72px] rounded-2xl bg-gradient-to-br from-white via-fuchsia-200 to-violet-500 shadow-[0_0_45px_rgba(255,120,245,.8)]" animate={{ rotate: [0, 12, -12, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} />
                <Sparkles className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-violet-950" size={27} />
              </motion.div>
              <motion.div className="mt-4 text-[11px] font-semibold uppercase tracking-[0.48em] text-white/80" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>JARVIS / LIFE OS</motion.div>
              <motion.div className="mt-3 h-px w-40 overflow-hidden bg-white/10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}><motion.div className="h-full bg-gradient-to-r from-fuchsia-300 via-violet-400 to-cyan-300" initial={{ x: '-100%' }} animate={{ x: '100%' }} transition={{ duration: 0.85, delay: 0.55, ease: 'easeInOut' }} /></motion.div>
              <AnimatePresence mode="wait">
                {booted ? (
                  <motion.div key="boot" className="mt-8 flex flex-col items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {['Power core :: ONLINE', 'Neural link :: CONNECTED', 'All systems online'].map((line, index) => (
                      <motion.div key={line} className={`font-mono text-[11px] tracking-[0.28em] ${index === 2 ? 'text-fuchsia-300' : 'text-white/40'}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + index * 0.55 }}>
                        {index === 2 ? <span className="animate-pulse">&gt;&gt; {line} &lt;&lt;</span> : line}
                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <motion.button
                    key="init"
                    onClick={initializeSystem}
                    className="group relative mt-9 overflow-hidden rounded-2xl border border-fuchsia-300/40 bg-gradient-to-r from-fuchsia-500/25 via-violet-500/25 to-cyan-400/20 px-8 py-3.5 text-[11px] font-semibold uppercase tracking-[0.35em] text-white shadow-[0_0_35px_rgba(220,64,255,.3)] transition-all hover:shadow-[0_0_55px_rgba(220,64,255,.55)]"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ delay: 0.8 }}
                  >
                    <span className="relative z-10">Initialize system</span>
                    <motion.span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent" initial={{ x: '-120%' }} animate={{ x: '120%' }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
                  </motion.button>
                )}
              </AnimatePresence>
              {!booted && <div className="mt-4 text-[10px] tracking-[0.2em] text-white/25">tap for voice greeting and sound</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <aside className="hidden min-h-screen w-[252px] shrink-0 p-5 md:block">
        <div className="sidebar-shell h-full rounded-[24px]">
          <Sidebar currentPage={currentPage} onNavigate={navigate} profileName={profileName} avatarColor={avatarColor} onSignOut={onSignOut} time={time} />
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button aria-label="Close navigation" className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 m-4 w-[280px]">
            <div className="sidebar-shell relative h-full rounded-[24px]">
              <Sidebar currentPage={currentPage} onNavigate={navigate} profileName={profileName} avatarColor={avatarColor} onSignOut={onSignOut} time={time} />
              <button aria-label="Close navigation" onClick={() => setSidebarOpen(false)} className="absolute right-4 top-4 rounded-lg p-2 text-white/45 hover:bg-white/10 hover:text-white">
                <X size={18} />
              </button>
            </div>
          </aside>
        </div>
      )}

      <main className="relative z-10 min-h-screen min-w-0 flex-1">
        <header className="topbar sticky top-0 z-40 px-4 pt-4 md:px-7 md:pt-5">
          <div className="flex h-[58px] items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#100b18]/80 px-3 shadow-2xl shadow-black/20 backdrop-blur-xl md:px-4">
            <button aria-label="Open navigation" onClick={() => setSidebarOpen(true)} className="rounded-xl p-2 text-white/45 transition-colors hover:bg-white/10 hover:text-white md:hidden">
              <Menu size={19} />
            </button>
            <div className="hidden items-center gap-2 text-[13px] text-white/75 md:flex">
              <span className="text-white/30">Workspace</span>
              <ChevronRight size={13} className="text-white/20" />
              <span>{pageTitle}</span>
            </div>
            <div className="mx-auto flex w-full max-w-[430px] items-center gap-2 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2 text-[11px] text-white/30 md:ml-12 md:mr-auto">
              <Search size={15} />
              <span className="flex-1">Search your workspace...</span>
              <span className="hidden items-center gap-1 rounded-md border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/25 sm:flex">⌘K</span>
            </div>
            <button aria-label="Notifications" className="relative rounded-xl border border-white/[0.07] p-2.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white">
              <Bell size={16} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-fuchsia-400" />
            </button>
            <button aria-label="Account" onClick={() => onNavigate('profile')} className="hidden items-center gap-2 rounded-xl border border-white/[0.07] px-2 py-1.5 text-left sm:flex">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-semibold text-white" style={{ background: avatarColor }}>{profileName.slice(0, 1).toUpperCase()}</div>
              <div className="hidden lg:block">
                <div className="max-w-[90px] truncate text-[10px] font-medium text-white/75">{profileName}</div>
                <div className="text-[9px] text-white/30">Personal account</div>
              </div>
              <User size={13} className="text-white/25" />
            </button>
          </div>
        </header>
        <div className="px-4 pb-8 pt-5 md:px-7 md:pt-7">{children}</div>
      </main>

      <style>{`
        .app-shell { background: #08060d; color: #f7f2ff; }
        .sidebar-shell { background: linear-gradient(180deg, rgba(25, 16, 35, .93), rgba(12, 9, 18, .96)); border: 1px solid rgba(255,255,255,.08); box-shadow: 0 24px 70px rgba(0,0,0,.42), inset 0 1px rgba(255,255,255,.06); }
        .brand-mark { display:flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:12px; color:#fff; background:linear-gradient(135deg,#ff4fce,#8c39ff); box-shadow:0 0 24px rgba(228,61,255,.35); }
        .sidebar-clock { border:1px solid rgba(255,255,255,.07); border-radius:16px; padding:13px 14px; background:linear-gradient(135deg,rgba(255,255,255,.045),rgba(255,255,255,.01)); }
        .sidebar-nav-item { position:relative; display:flex; align-items:center; width:100%; min-height:42px; padding:0 12px; border-radius:12px; color:rgba(255,255,255,.42); font-size:12px; text-align:left; transition:color .2s, background .2s, transform .2s; }
        .sidebar-nav-item:hover { color:rgba(255,255,255,.86); background:rgba(255,255,255,.045); transform:translateX(2px); }
        .sidebar-nav-item.is-active { color:#fff; background:linear-gradient(100deg,#fa49cf 0%,#c53cff 52%,#7136d9 100%); box-shadow:0 10px 28px rgba(222,54,236,.25), inset 0 1px rgba(255,255,255,.3); }
        .sidebar-nav-item.is-active::after { content:''; position:absolute; right:10px; top:50%; width:5px; height:5px; border-radius:999px; background:#fff; box-shadow:0 0 10px #fff; transform:translateY(-50%); }
        .pointer-glow { position:fixed; z-index:0; width:560px; height:560px; pointer-events:none; background:radial-gradient(circle,rgba(233,62,222,.07),transparent 66%); transition:left .5s ease-out,top .5s ease-out; }
        @media (prefers-reduced-motion: reduce) { .pointer-glow { display:none; } .wave-layer { animation: none; } }
      `}</style>
    </div>
  );
}
