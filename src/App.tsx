import { useState, useEffect, useRef } from 'react';
import type { User, Course, Task, StudySession } from './services/firebase';
import { auth, db } from './services/firebase';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { Timer } from './components/Timer';
import { Planner } from './components/Planner';
import { Insights } from './components/Insights';
import { Sparkles, LayoutDashboard, Clock, CalendarCheck, BarChart3, LogOut, Volume2, VolumeX } from 'lucide-react';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState<boolean>(true);

  // Database State
  const [courses, setCourses] = useState<Course[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);

  // Sound machine states (lifted so sound plays across tabs)
  const [musicType, setMusicType] = useState<string>('none');
  const [volume, setVolume] = useState<number>(0.5);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Audio References
  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioWorkletNode | ScriptProcessorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const streamAudioRef = useRef<HTMLAudioElement | null>(null);

  // Handle Authentication state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        loadData();
      } else {
        // Clear state if logged out
        setCourses([]);
        setTasks([]);
        setSessions([]);
        stopAudio();
        setMusicType('none');
        setIsPlayingAudio(false);
      }
      setLoading(false);
    });

    return () => {
      unsubscribe();
      stopAudio();
    };
  }, []);

  const loadData = () => {
    setCourses(db.getCourses());
    setTasks(db.getTasks());
    setSessions(db.getSessions());
  };

  // --- PERSISTENT AMBIENT SOUND FUNCTIONS ---
  const stopAudio = () => {
    if (noiseNodeRef.current) {
      try {
        noiseNodeRef.current.disconnect();
      } catch (e) {}
      noiseNodeRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
    if (streamAudioRef.current) {
      streamAudioRef.current.pause();
      streamAudioRef.current = null;
    }
  };

  const startSyntheticNoise = (type: 'white' | 'brown') => {
    stopAudio();

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'brown') {
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 3.5; // Amplify
        } else {
          output[i] = white * 0.5;
        }
      }

      const whiteNoiseNode = ctx.createBufferSource();
      whiteNoiseNode.buffer = noiseBuffer;
      whiteNoiseNode.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(type === 'brown' ? 800 : 2000, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gainNodeRef.current = gain;

      whiteNoiseNode.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      whiteNoiseNode.start(0);
      noiseNodeRef.current = whiteNoiseNode as any;
    } catch (e) {
      console.error('Audio synthesis failed', e);
    }
  };

  const playStreamAudio = (url: string) => {
    stopAudio();

    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = volume;
    streamAudioRef.current = audio;
    audio.play().catch((e) => console.log('Playback error', e));
  };

  const handleMusicChange = (type: string) => {
    setMusicType(type);
    setIsPlayingAudio(type !== 'none');

    if (type === 'none') {
      stopAudio();
      return;
    }

    if (type === 'white' || type === 'brown') {
      startSyntheticNoise(type);
    } else if (type === 'lofi') {
      playStreamAudio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3');
    } else if (type === 'rain') {
      playStreamAudio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3');
    } else if (type === 'cafe') {
      playStreamAudio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3');
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.setValueAtTime(newVolume, audioContextRef.current?.currentTime || 0);
    }
    if (streamAudioRef.current) {
      streamAudioRef.current.volume = newVolume;
    }
  };

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to sign out?')) {
      await auth.signOut();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#05070f]">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-10 w-10 text-indigo-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-sm font-semibold text-slate-400">Loading your workspace...</span>
        </div>
      </div>
    );
  }

  // Not logged in -> Auth Screen
  if (!user) {
    return <Login onAuthSuccess={loadData} />;
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Premium Header */}
      <header className="sticky top-0 z-30 w-full glass-card border-b border-white/5 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent m-0">
              FocusFlow
            </h1>
            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest hidden sm:block">
              Student Workspace
            </p>
          </div>
        </div>

        {/* Persistent Mini Sound Controller (shows when music is playing) */}
        {isPlayingAudio && (
          <div className="hidden md:flex items-center gap-3.5 bg-slate-950/80 border border-slate-900 rounded-xl px-4 py-2 text-xs">
            <div className="flex items-center gap-1.5 text-indigo-400">
              <Volume2 size={14} className="animate-pulse" />
              <span className="font-semibold capitalize">{musicType === 'white' || musicType === 'brown' ? `${musicType} noise` : musicType}</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="w-16 accent-indigo-500 h-1 bg-slate-800 rounded-full cursor-pointer"
            />
            <button
              onClick={() => handleMusicChange('none')}
              className="text-slate-500 hover:text-slate-300 font-semibold cursor-pointer"
            >
              <VolumeX size={14} />
            </button>
          </div>
        )}

        {/* User profile & Sign out */}
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-200">{user.displayName}</p>
            <p className="text-[10px] text-slate-500 font-mono truncate max-w-[150px]">{user.email}</p>
          </div>
          <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center font-bold text-white shadow-lg text-sm select-none uppercase">
            {user.displayName.substring(0, 2)}
          </div>
          <button
            onClick={handleLogout}
            className="p-2 bg-slate-950/45 hover:bg-rose-500/10 border border-slate-900 hover:border-rose-500/20 text-slate-400 hover:text-rose-400 rounded-xl hover-scale cursor-pointer"
            title="Sign Out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main Layout Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row gap-8">
        
        {/* Navigation Sidebar/Top Bar */}
        <nav className="w-full lg:w-64 flex lg:flex-col gap-2 shrink-0 bg-slate-950/20 lg:bg-transparent p-1.5 lg:p-0 rounded-2xl border border-slate-950 lg:border-0 overflow-x-auto lg:overflow-visible scrollbar-none">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center justify-center lg:justify-start gap-3 w-full px-4.5 py-3.5 rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('timer')}
            className={`flex items-center justify-center lg:justify-start gap-3 w-full px-4.5 py-3.5 rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'timer'
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Clock size={18} />
            <span>Pomodoro Timer</span>
          </button>

          <button
            onClick={() => setActiveTab('planner')}
            className={`flex items-center justify-center lg:justify-start gap-3 w-full px-4.5 py-3.5 rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'planner'
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <CalendarCheck size={18} />
            <span>Academic Planner</span>
          </button>

          <button
            onClick={() => setActiveTab('insights')}
            className={`flex items-center justify-center lg:justify-start gap-3 w-full px-4.5 py-3.5 rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'insights'
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/15'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <BarChart3 size={18} />
            <span>Insights & Settings</span>
          </button>
        </nav>

        {/* Tab Content Rendering */}
        <main className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <Dashboard
              courses={courses}
              tasks={tasks}
              sessions={sessions}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'timer' && (
            <Timer
              courses={courses}
              onSessionLogged={loadData}
              // Lifted audio controls injected into Timer
              musicType={musicType}
              volume={volume}
              isPlayingAudio={isPlayingAudio}
              onMusicChange={handleMusicChange}
              onVolumeChange={handleVolumeChange}
            />
          )}

          {activeTab === 'planner' && (
            <Planner
              courses={courses}
              tasks={tasks}
              onDataChange={loadData}
            />
          )}

          {activeTab === 'insights' && (
            <Insights
              courses={courses}
              sessions={sessions}
              onDataChange={loadData}
            />
          )}
        </main>
      </div>

      {/* Premium Footer */}
      <footer className="py-6 border-t border-white/5 text-center text-xs text-slate-600">
        FocusFlow Platform © {new Date().getFullYear()} — Designed for deep student concentration.
      </footer>
    </div>
  );
}

export default App;
