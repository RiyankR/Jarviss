import { Component, type ErrorInfo, type ReactNode, useState, useEffect, useCallback } from 'react';
import { supabase, getCurrentUser, type AuthUser } from './lib/supabase';
import type { Profile, Page } from './types';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import AIChat from './pages/AIChat';
import Tasks from './pages/Tasks';
import Timetable from './pages/Timetable';
import Exams from './pages/Exams';
import Notes from './pages/Notes';
import Calendar from './pages/Calendar';
import Health from './pages/Health';
import Family from './pages/Family';
import ProfilePage from './pages/Profile';
import StudyTimer from './pages/StudyTimer';
import Money from './pages/Money';
import Kitchen from './pages/Kitchen';
import Games from './pages/Games';
import Settings from './pages/Settings';
import { loadSettings, DEFAULT_SETTINGS, type JarvisSettings } from './lib/jarvisVoice';
import { useAlarmScheduler } from './lib/useAlarmScheduler';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Workspace render error', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#0a0510] px-6 py-16 text-white">
          <div className="mx-auto max-w-lg rounded-3xl border border-rose-400/20 bg-white/[0.04] p-8 shadow-2xl">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">Workspace paused</div>
            <h1 className="text-2xl font-semibold">Your workspace could not be displayed.</h1>
            <p className="mt-3 text-sm leading-6 text-white/60">Refresh the page to try again. If this keeps happening, sign out and sign back in.</p>
            <button onClick={() => window.location.reload()} className="btn-primary mt-6">Refresh workspace</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [settings, setSettings] = useState<JarvisSettings>(DEFAULT_SETTINGS);
  const [wallpaperUrl, setWallpaperUrl] = useState<string | null>(null);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) { setSettings(DEFAULT_SETTINGS); setWallpaperUrl(null); return; }
    async function init() {
      const next = await loadSettings(userId!);
      setSettings(next);
    }
    init();
  }, [userId]);

  useEffect(() => {
    if (!settings.wallpaper_path) { setWallpaperUrl(null); return; }
    let expired = false;
    async function load() {
      const { data } = await supabase.storage.from('wallpapers').createSignedUrl(settings.wallpaper_path!, 3600);
      if (!expired && data) setWallpaperUrl(data.signedUrl);
    }
    load();
    const refresh = setInterval(() => {
      async function renew() {
        const { data } = await supabase.storage.from('wallpapers').createSignedUrl(settings.wallpaper_path!, 3600);
        if (!expired && data) setWallpaperUrl(data.signedUrl);
      }
      renew();
    }, 1800000);
    return () => { expired = true; clearInterval(refresh); };
  }, [settings.wallpaper_path]);

  const loadProfile = useCallback(async (uid: string) => {
    setProfileError('');
    const { data: existingProfile, error: profileQueryError } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    if (profileQueryError) {
      setProfileError('Your account loaded, but your profile could not be read. Your workspace is still available.');
      setProfile({ id: '', user_id: uid, name: 'Student', avatar_color: '#a855f7', study_streak: 0, total_study_minutes: 0, last_study_date: null });
      return;
    }

    if (existingProfile) {
      setProfile(existingProfile);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const userName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Student';
    const { data: newProfile, error: profileInsertError } = await supabase
      .from('profiles')
      .upsert({ user_id: uid, name: userName, avatar_color: '#a855f7', study_streak: 0, total_study_minutes: 0 }, { onConflict: 'user_id' })
      .select()
      .maybeSingle();

    if (profileInsertError || !newProfile) {
      setProfileError('Your account loaded, but your profile could not be created. Your workspace is still available.');
      setProfile({ id: '', user_id: uid, name: userName, avatar_color: '#a855f7', study_streak: 0, total_study_minutes: 0, last_study_date: null });
      return;
    }
    setProfile(newProfile);
  }, []);

  const handleAuth = useCallback(async () => {
    const u = await getCurrentUser();
    setUser(u);
  }, []);

  useEffect(() => {
    async function init() {
      const u = await getCurrentUser();
      setUser(u);
      setLoading(false);
    }
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (userId) loadProfile(userId);
  }, [userId, loadProfile]);

  const [alarmBanner, setAlarmBanner] = useState<string | null>(null);

  const handleAlarmFired = useCallback((label: string) => {
    setAlarmBanner(label);
    window.setTimeout(() => setAlarmBanner(current => (current === label ? null : current)), 30000);
  }, []);
  useAlarmScheduler(userId, handleAlarmFired);

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }

  function handleSessionComplete(minutes: number, _subject: string) {
    if (!profile) return;
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    let newStreak = profile.study_streak;
    if (profile.last_study_date !== today) {
      newStreak = profile.last_study_date === yesterday ? profile.study_streak + 1 : 1;
    }
    const updated = {
      ...profile,
      study_streak: newStreak,
      total_study_minutes: profile.total_study_minutes + minutes,
      last_study_date: today,
    };
    setProfile(updated);
    if (profile.id) {
      supabase.from('profiles').update({
        study_streak: newStreak,
        total_study_minutes: updated.total_study_minutes,
        last_study_date: today,
      }).eq('id', profile.id).then();
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0510] bg-grid flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 rounded-full border-2 border-purple-400 flex items-center justify-center mx-auto relative">
            <div className="absolute inset-0 rounded-full border border-purple-400/20 scale-125 animate-ping" />
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/30 to-indigo-600/30 animate-pulse rounded-full" />
          </div>
          <div className="text-purple-300 tracking-[0.3em] uppercase text-sm animate-pulse" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
            Initializing JARVIS...
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth onAuth={handleAuth} />;
  }

  return (
    <AppErrorBoundary>
      <Layout
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      profileName={profile?.name ?? 'Student'}
      avatarColor={profile?.avatar_color ?? '#a855f7'}
      onSignOut={handleSignOut}
      settings={settings}
      wallpaperUrl={wallpaperUrl}
    >
      {currentPage === 'dashboard' && (
        <Dashboard userId={userId!} profile={profile} />
      )}
      {currentPage === 'tasks' && <Tasks userId={userId!} />}
      {currentPage === 'timetable' && <Timetable userId={userId!} />}
      {currentPage === 'exams' && <Exams userId={userId!} />}
      {currentPage === 'notes' && <Notes userId={userId!} />}
      {currentPage === 'calendar' && <Calendar userId={userId!} />}
      {currentPage === 'health' && <Health userId={userId!} />}
      {currentPage === 'timer' && (
        <StudyTimer userId={userId!} onSessionComplete={handleSessionComplete} />
      )}
      {currentPage === 'chat' && <AIChat />}
      {currentPage === 'family' && <Family userId={userId!} />}
      {currentPage === 'profile' && (
        <ProfilePage profile={profile} onUpdate={setProfile} onSignOut={handleSignOut} />
      )}
      {currentPage === 'money' && <Money userId={userId!} />}
      {currentPage === 'kitchen' && <Kitchen userId={userId!} />}
      {currentPage === 'games' && <Games />}
      {currentPage === 'settings' && (
        <Settings
          userId={userId!}
          profileName={profile?.name ?? 'Student'}
          settings={settings}
          onSettingsChange={setSettings}
        />
      )}
      {alarmBanner && (
        <div className="fixed bottom-5 left-1/2 z-[60] flex w-[92%] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-fuchsia-300/30 bg-[#1a0f26]/95 px-4 py-3 shadow-2xl shadow-fuchsia-950/40 backdrop-blur-xl">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-fuchsia-400" />
          <span className="min-w-0 flex-1 text-sm text-white/85">Alarm: {alarmBanner}</span>
          <button onClick={() => setAlarmBanner(null)} className="btn-ghost shrink-0 px-3 py-1.5 text-xs">Dismiss</button>
        </div>
      )}
      {profileError && (
        <div className="mx-auto mt-4 max-w-7xl rounded-2xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          {profileError}
        </div>
      )}
      </Layout>
    </AppErrorBoundary>
  );
}
