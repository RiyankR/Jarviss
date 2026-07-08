import { useState, useEffect } from 'react';
import { LayoutDashboard, MessageSquare, Menu, X, Sparkles, LogOut, User, ChevronRight } from 'lucide-react';

interface Props {
  currentPage: 'dashboard' | 'chat';
  onNavigate: (page: 'dashboard' | 'chat') => void;
  children: React.ReactNode;
  profileName: string;
  avatarColor: string;
  onSignOut: () => void;
}

interface Particle {
  id: number;
  x: number;
  size: number;
  duration: number;
  delay: number;
}

export default function Layout({ currentPage, onNavigate, children, profileName, avatarColor, onSignOut }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [time, setTime] = useState(new Date());
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const newParticles: Particle[] = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      size: 2 + Math.random() * 4,
      duration: 20 + Math.random() * 30,
      delay: Math.random() * 20,
    }));
    setParticles(newParticles);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const initials = profileName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'chat' as const, label: 'Assistant', icon: <MessageSquare size={18} /> },
  ];

  const nav = (page: 'dashboard' | 'chat') => {
    onNavigate(page);
    setSidebarOpen(false);
  };

  const Sidebar = () => (
    <div className="flex flex-col h-full p-3 gap-2">
      {/* Logo */}
      <div className="flex items-center gap-3 px-2 py-5 mb-4">
        <div className="relative">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600/30 to-indigo-600/30 border border-purple-500/20 flex items-center justify-center relative overflow-hidden backdrop-blur-sm">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent" />
            <Sparkles size={18} className="relative text-purple-400" />
          </div>
          <div className="absolute -inset-1 rounded-2xl bg-purple-500/10 blur-sm" />
        </div>
        <div>
          <div className="font-semibold text-base text-purple-200 tracking-wide" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            JARVIS
          </div>
          <div className="text-[10px] tracking-[0.2em] text-purple-500/60 uppercase" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Student OS
          </div>
        </div>
      </div>

      {/* Clock */}
      <div className="glass p-4 text-center relative overflow-hidden mb-4">
        <div className="relative z-10">
          <div className="text-purple-200 text-xl font-medium tracking-widest" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <div className="text-[10px] text-purple-400/60 tracking-[0.15em] uppercase mt-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            {time.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1.5 flex-1 mt-2">
        {navItems.map((item, index) => (
          <button
            key={item.id}
            onClick={() => nav(item.id)}
            className={`nav-item w-full text-left stagger-item ${currentPage === item.id ? 'active' : ''}`}
            style={{ animationDelay: `${index * 0.08}s` }}
          >
            <span className={`nav-icon transition-all duration-300 ${currentPage === item.id ? 'text-purple-300' : 'text-purple-500/60'}`}>
              {item.icon}
            </span>
            {item.label}
            {currentPage === item.id && <ChevronRight size={14} className="ml-auto text-purple-400/60" />}
          </button>
        ))}
      </nav>

      {/* Profile */}
      <div className="mt-auto pt-4 border-t border-purple-500/10">
        <div className="flex items-center gap-3 px-2 py-3 mb-2 rounded-xl hover:bg-purple-500/5 transition-all cursor-pointer" onClick={() => nav('dashboard')}>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-semibold text-white relative overflow-hidden shadow-lg"
            style={{ background: `linear-gradient(135deg, ${avatarColor}, ${avatarColor}dd)`, fontFamily: 'Space Grotesk, sans-serif' }}
          >
            {initials}
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-purple-200 truncate" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{profileName}</div>
            <div className="text-[10px] text-purple-500/50 uppercase tracking-wider">Student</div>
          </div>
        </div>
        <button
          onClick={onSignOut}
          className="nav-item w-full text-purple-500/60 hover:text-pink-400/80 hover:bg-pink-500/5 justify-center gap-2 text-xs"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex relative overflow-hidden">
      {/* Ambient Background */}
      <div className="ambient-bg" />
      <div className="hud-grid" />

      {/* Particle Field */}
      <div className="particle-field">
        {particles.map(p => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: `${p.x}%`,
              width: p.size,
              height: p.size,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Dynamic light following mouse */}
      <div
        className="fixed w-[600px] h-[600px] pointer-events-none z-0 opacity-30"
        style={{
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.08), transparent 50%)',
          left: mousePosition.x - 300,
          top: mousePosition.y - 300,
          transition: 'left 0.5s ease-out, top 0.5s ease-out',
        }}
      />

      {/* Floating ambient orbs */}
      <div
        className="fixed w-[500px] h-[500px] rounded-full pointer-events-none z-0"
        style={{
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.06), transparent 60%)',
          top: '10%',
          right: '-100px',
          animation: 'orbFloat1 25s ease-in-out infinite',
        }}
      />
      <div
        className="fixed w-[400px] h-[400px] rounded-full pointer-events-none z-0"
        style={{
          background: 'radial-gradient(circle, rgba(168, 85, 247, 0.05), transparent 60%)',
          bottom: '-50px',
          left: '20%',
          animation: 'orbFloat2 30s ease-in-out infinite reverse',
        }}
      />

      {/* Desktop Sidebar - Floating Dock */}
      <aside className="hidden md:flex flex-col w-64 min-h-screen relative z-30 mx-4 my-6">
        <div className="glass-card h-full rounded-3xl">
          <Sidebar />
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 m-4">
            <div className="glass-card h-full rounded-3xl">
              <Sidebar />
              <button onClick={() => setSidebarOpen(false)} className="absolute top-6 right-6 text-purple-400/60 hover:text-purple-300 transition-colors">
                <X size={20} />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-h-screen flex flex-col relative z-10">
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-40 px-4 py-3">
          <div className="glass rounded-2xl flex items-center justify-between px-4 py-2">
            <button onClick={() => setSidebarOpen(true)} className="text-purple-400/70 hover:text-purple-300 transition-colors p-2">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-purple-400" />
              <span className="font-semibold tracking-wide text-purple-200" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                JARVIS
              </span>
            </div>
            <button onClick={onSignOut} className="text-purple-400/70 hover:text-purple-300 transition-colors p-2">
              <User size={18} />
            </button>
          </div>
        </header>

        <div className="flex-1 p-4 md:p-6 md:pr-8">{children}</div>
      </main>

      {/* Orb animations */}
      <style>{`
        @keyframes orbFloat1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(-30px, 40px) scale(1.05); }
          66% { transform: translate(40px, -20px) scale(0.95); }
        }
        @keyframes orbFloat2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(50px, -40px) scale(1.1); }
        }
      `}</style>
    </div>
  );
}
