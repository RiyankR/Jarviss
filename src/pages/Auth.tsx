import { useState, useEffect } from 'react';
import { Sparkles, Mail, Lock, Eye, EyeOff, UserPlus, LogIn } from 'lucide-react';
import { signUp, signIn, signInWithGoogle } from '../lib/supabase';

interface Props {
  onAuth: () => void;
}

interface Particle {
  id: number;
  x: number;
  size: number;
  duration: number;
  delay: number;
}

export default function Auth({ onAuth }: Props) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const newParticles: Particle[] = Array.from({ length: 25 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      size: 2 + Math.random() * 4,
      duration: 20 + Math.random() * 30,
      delay: Math.random() * 20,
    }));
    setParticles(newParticles);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const emailTrimmed = email.trim().toLowerCase();
    if (!emailTrimmed) { setError('Email is required'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) { setError('Invalid email address'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (!isLogin && password !== confirmPassword) { setError('Passwords do not match'); return; }

    setLoading(true);
    try {
      if (isLogin) {
        await signIn(emailTrimmed, password);
        onAuth();
      } else {
        const { user } = await signUp(emailTrimmed, password);
        if (user && !user.identities?.length) {
          setError('An account with this email already exists. Please log in.');
          setIsLogin(true);
        } else if (user) {
          onAuth();
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      if (message.includes('Invalid login credentials')) setError('Invalid email or password');
      else if (message.includes('Email not confirmed')) setError('Please check your email to confirm your account');
      else if (message.includes('already registered')) setError('An account with this email already exists');
      else setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient Background */}
      <div className="ambient-bg" />
      <div className="hud-grid" />

      {/* Particles */}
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

      {/* Floating Orbs */}
      <div className="fixed w-[600px] h-[600px] rounded-full pointer-events-none z-0" style={{ background: 'radial-gradient(circle, rgba(139, 92, 246, 0.06), transparent 60%)', top: '-200px', right: '-150px', animation: 'authFloat1 30s ease-in-out infinite' }} />
      <div className="fixed w-[500px] h-[500px] rounded-full pointer-events-none z-0" style={{ background: 'radial-gradient(circle, rgba(168, 85, 247, 0.05), transparent 60%)', bottom: '-100px', left: '-100px', animation: 'authFloat2 25s ease-in-out infinite reverse' }} />

      {/* Content */}
      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8 animate-fade-up">
          <div className="relative inline-block mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600/30 to-indigo-600/30 border border-purple-500/20 flex items-center justify-center relative overflow-hidden">
              <Sparkles size={28} className="text-purple-300 relative z-10" />
              <div className="absolute inset-0 animate-shimmer" />
            </div>
            <div className="absolute -inset-2 rounded-2xl bg-purple-500/10 blur-md animate-pulse" />
          </div>
          <h1 className="text-2xl font-semibold text-purple-100 tracking-wide" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            JARVIS
          </h1>
          <p className="text-xs text-purple-400/60 uppercase tracking-[0.2em] mt-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Student OS
          </p>
        </div>

        {/* Auth Card */}
        <div className="glass-card p-8 animate-fade-up" style={{ animationDelay: '0.1s' }}>
          {/* Tabs */}
          <div className="flex mb-8 gap-2">
            <button
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-xl transition-all ${
                isLogin
                  ? 'bg-purple-500/15 text-purple-200 border border-purple-500/20'
                  : 'text-purple-400/60 hover:text-purple-300 hover:bg-purple-500/5'
              }`}
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              <LogIn size={12} className="inline mr-2" />
              Sign In
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-xl transition-all ${
                !isLogin
                  ? 'bg-purple-500/15 text-purple-200 border border-purple-500/20'
                  : 'text-purple-400/60 hover:text-purple-300 hover:bg-purple-500/5'
              }`}
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              <UserPlus size={12} className="inline mr-2" />
              Sign Up
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label block mb-2">Email</label>
              <div className="relative">
                <Mail size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-400/50" />
                <input
                  type="email"
                  className="input-jarvis pl-11"
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoComplete="email"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="label block mb-2">Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-400/50" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-jarvis pl-11 pr-11"
                  placeholder={isLogin ? 'Enter password' : 'Create password (min 6 chars)'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-purple-400/50 hover:text-purple-300 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="label block mb-2">Confirm Password</label>
                <div className="relative">
                  <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-400/50" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input-jarvis pl-11"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="text-pink-400 text-xs bg-pink-500/10 border border-pink-500/20 rounded-xl p-3">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isLogin ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                <>
                  {isLogin ? <LogIn size={14} /> : <UserPlus size={14} />}
                  {isLogin ? 'Sign In' : 'Create Account'}
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-purple-500/10" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-4 text-[10px] text-purple-400/40 uppercase tracking-wider bg-[rgba(22,17,38,0.8)]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                or continue with
              </span>
            </div>
          </div>

          {/* Google Button */}
          <button
            type="button"
            onClick={async () => {
              setLoading(true);
              setError('');
              try {
                await signInWithGoogle();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Google sign-in failed');
                setLoading(false);
              }
            }}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-purple-100 font-medium hover:bg-white/[0.05] hover:border-purple-500/20 transition-all disabled:opacity-50"
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.27H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.73l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.27l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </button>

          {/* Toggle link */}
          <p className="text-xs text-purple-400/50 text-center mt-6">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-purple-300 hover:underline">
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>

        <p className="text-[10px] text-purple-400/30 text-center mt-6 uppercase tracking-wider">
          Your data is encrypted and secure
        </p>
      </div>

      <style>{`
        @keyframes authFloat1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-40px, 50px) scale(1.05); }
        }
        @keyframes authFloat2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(50px, -40px) scale(1.1); }
        }
      `}</style>
    </div>
  );
}
