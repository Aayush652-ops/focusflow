import React, { useState, useEffect, useRef } from 'react';
import type { Course } from '../services/firebase';
import { db } from '../services/firebase';
import { Play, Pause, RotateCcw, Volume2, VolumeX, EyeOff, Eye, CheckCircle } from 'lucide-react';

interface TimerProps {
  courses: Course[];
  onSessionLogged: () => void;
  musicType: string;
  volume: number;
  isPlayingAudio: boolean;
  onMusicChange: (type: string) => void;
  onVolumeChange: (vol: number) => void;
}

type TimerMode = 'work' | 'shortBreak' | 'longBreak';

export const Timer: React.FC<TimerProps> = ({
  courses,
  onSessionLogged,
  musicType,
  volume,
  isPlayingAudio,
  onMusicChange,
  onVolumeChange
}) => {
  const settings = db.getSettings();

  const [mode, setMode] = useState<TimerMode>('work');
  const [timeLeft, setTimeLeft] = useState(settings.pomodoroDuration * 60);
  const [isActive, setIsActive] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || '1');
  const [distractionFree, setDistractionFree] = useState(false);

  // Focus tracking state
  const [interruptions, setInterruptions] = useState(0);
  const initialTime = useRef(settings.pomodoroDuration * 60);

  // Initialize time when settings/mode changes
  useEffect(() => {
    let duration = settings.pomodoroDuration;
    if (mode === 'shortBreak') duration = settings.shortBreakDuration;
    if (mode === 'longBreak') duration = settings.longBreakDuration;
    setTimeLeft(duration * 60);
    initialTime.current = duration * 60;
    setIsActive(false);
  }, [mode]);

  // Main Timer Countdown loop
  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      handleTimerComplete();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  // Window Focus/Blur tracking (Focus Score)
  useEffect(() => {
    const handleBlur = () => {
      if (isActive && mode === 'work') {
        setInterruptions((prev) => prev + 1);
      }
    };

    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
    };
  }, [isActive, mode]);

  const handleTimerComplete = () => {
    setIsActive(false);
    playAlarm();

    if (mode === 'work') {
      // Save work session
      const duration = initialTime.current;
      const score = Math.max(0, 100 - interruptions * 12);
      db.saveSession({
        courseId: selectedCourseId,
        durationSeconds: duration,
        distractionFree,
        focusScore: score
      });
      onSessionLogged();
      alert(`🎉 Congratulations! Work session completed.\nFocus Score: ${score}/100\nInterruptions: ${interruptions}`);
      // Set to break
      setMode('shortBreak');
    } else {
      alert('⚡ Break is over! Time to focus.');
      setMode('work');
    }
    setInterruptions(0);
  };

  const handleManualStop = () => {
    if (window.confirm('Do you want to stop the current session and log the time you completed?')) {
      setIsActive(false);
      const secondsLogged = initialTime.current - timeLeft;
      
      if (mode === 'work' && secondsLogged >= 60) {
        // Log if studied at least 1 minute
        const score = Math.max(0, 100 - interruptions * 12);
        db.saveSession({
          courseId: selectedCourseId,
          durationSeconds: secondsLogged,
          distractionFree,
          focusScore: score
        });
        onSessionLogged();
      }
      resetTimer();
    }
  };

  const resetTimer = () => {
    setIsActive(false);
    let duration = settings.pomodoroDuration;
    if (mode === 'shortBreak') duration = settings.shortBreakDuration;
    if (mode === 'longBreak') duration = settings.longBreakDuration;
    setTimeLeft(duration * 60);
    setInterruptions(0);
  };

  const playAlarm = () => {
    try {
      const alarm = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-84.wav');
      alarm.volume = 0.5;
      alarm.play();
    } catch (e) {
      console.log('Audio playback blocked by browser');
    }
  };


  // Calculate SVG stroke offset
  const progressPercent = (timeLeft / initialTime.current) * 100;
  const strokeDashoffset = 283 - (283 * progressPercent) / 100;

  // Format MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progressColor = mode === 'work' ? '#6366f1' : '#10b981'; // Indigo vs Emerald
  const progressShadow = mode === 'work' ? 'rgba(99,102,241,0.3)' : 'rgba(16,185,129,0.3)';

  return (
    <div className={`space-y-6 transition-all duration-500 ${distractionFree ? 'max-w-xl mx-auto py-10' : ''}`}>
      {/* Distraction Free Toggle banner */}
      {!distractionFree && (
        <div className="glass-card rounded-2xl p-5 flex justify-between items-center bg-indigo-950/20 border-indigo-500/10">
          <div>
            <h4 className="text-md font-bold text-slate-200">Distraction-Free Mode</h4>
            <p className="text-xs text-slate-500 mt-1">Hides dashboard widgets and focuses entirely on the session timer.</p>
          </div>
          <button
            onClick={() => setDistractionFree(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 font-semibold text-xs rounded-xl hover-scale cursor-pointer"
          >
            <EyeOff size={14} /> Enable
          </button>
        </div>
      )}

      {/* Main Focus Center */}
      <div className="glass-card rounded-3xl p-8 relative overflow-hidden flex flex-col items-center">
        {/* Distraction Free Disable */}
        {distractionFree && (
          <button
            onClick={() => setDistractionFree(false)}
            className="absolute top-6 right-6 flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl cursor-pointer"
          >
            <Eye size={14} /> Exit Distraction-Free
          </button>
        )}

        {/* Tab Header for modes */}
        <div className="flex bg-slate-950/60 p-1 border border-slate-900 rounded-2xl mb-8 shrink-0">
          <button
            onClick={() => setMode('work')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'work' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Work
          </button>
          <button
            onClick={() => setMode('shortBreak')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'shortBreak' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Short Break
          </button>
          <button
            onClick={() => setMode('longBreak')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'longBreak' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Long Break
          </button>
        </div>

        {/* Circular SVG Timer */}
        <div className="relative w-64 h-64 flex items-center justify-center mb-8">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {/* Background Circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="transparent"
              stroke="#0f172a"
              strokeWidth="4"
            />
            {/* Animated Front Circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="transparent"
              stroke={progressColor}
              strokeWidth="4.5"
              strokeDasharray="283"
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-300"
              style={{
                filter: `drop-shadow(0 0 6px ${progressShadow})`
              }}
            />
          </svg>
          {/* Time digits & details overlay */}
          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-5xl font-extrabold text-white tracking-tight font-mono select-none">
              {formatTime(timeLeft)}
            </span>
            <span className="text-xs text-slate-500 uppercase font-semibold tracking-widest mt-2">
              {mode === 'work' ? 'FOCUS SESSION' : 'BREAK TIME'}
            </span>
            {mode === 'work' && isActive && (
              <span className="text-[10px] text-indigo-400/80 mt-1 flex items-center gap-1">
                <CheckCircle size={10} /> Focus Score: {Math.max(0, 100 - interruptions * 12)}%
              </span>
            )}
          </div>
        </div>

        {/* Course Selection (Only during work) */}
        {mode === 'work' && !isActive && (
          <div className="mb-6 w-full max-w-xs text-center">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">
              Select Study Subject
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-300 text-sm focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
              {courses.length === 0 && (
                <option value="1">General Studying</option>
              )}
            </select>
          </div>
        )}

        {mode === 'work' && isActive && (
          <div className="mb-6 px-4 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-400 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full inline-block animate-ping bg-indigo-500" />
            Studying for:{' '}
            <strong className="text-white">
              {courses.find((c) => c.id === selectedCourseId)?.name || 'General'}
            </strong>
          </div>
        )}

        {/* Controls Layout */}
        <div className="flex items-center gap-4 mb-2">
          {/* Pause/Play */}
          <button
            onClick={() => setIsActive(!isActive)}
            className="w-16 h-16 rounded-full flex items-center justify-center bg-white text-slate-950 hover:bg-slate-100 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-white/10 cursor-pointer"
          >
            {isActive ? <Pause size={24} fill="#000" /> : <Play size={24} className="ml-1" fill="#000" />}
          </button>

          {/* Save/Reset */}
          {isActive || timeLeft < initialTime.current ? (
            <button
              onClick={handleManualStop}
              className="p-3.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-full hover-scale active:scale-95 transition-all cursor-pointer"
              title="Stop and Log Time"
            >
              <RotateCcw size={18} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Sound Machine Box */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {isPlayingAudio ? (
              <Volume2 className="text-indigo-400 animate-bounce" size={20} />
            ) : (
              <VolumeX className="text-slate-500" size={20} />
            )}
            <h4 className="text-lg font-bold text-white">Focus Sound Machine</h4>
          </div>
          <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold px-2 py-0.5 rounded-md uppercase">
            Built-in Synth
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 mb-5">
          <button
            onClick={() => onMusicChange('none')}
            className={`py-2.5 px-3 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
              musicType === 'none'
                ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                : 'bg-slate-950/45 border-slate-900 text-slate-400 hover:border-slate-800 hover:text-slate-300'
            }`}
          >
            Mute Sound
          </button>
          <button
            onClick={() => onMusicChange('white')}
            className={`py-2.5 px-3 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
              musicType === 'white'
                ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                : 'bg-slate-950/45 border-slate-900 text-slate-400 hover:border-slate-800 hover:text-slate-300'
            }`}
          >
            White Noise 🎛️
          </button>
          <button
            onClick={() => onMusicChange('brown')}
            className={`py-2.5 px-3 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
              musicType === 'brown'
                ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                : 'bg-slate-950/45 border-slate-900 text-slate-400 hover:border-slate-800 hover:text-slate-300'
            }`}
          >
            Brownian Ocean 🌊
          </button>
          <button
            onClick={() => onMusicChange('lofi')}
            className={`py-2.5 px-3 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
              musicType === 'lofi'
                ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                : 'bg-slate-950/45 border-slate-900 text-slate-400 hover:border-slate-800 hover:text-slate-300'
            }`}
          >
            Lofi Piano 🎹
          </button>
          <button
            onClick={() => onMusicChange('rain')}
            className={`py-2.5 px-3 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
              musicType === 'rain'
                ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                : 'bg-slate-950/45 border-slate-900 text-slate-400 hover:border-slate-800 hover:text-slate-300'
            }`}
          >
            Calming rain ☔
          </button>
          <button
            onClick={() => onMusicChange('cafe')}
            className={`py-2.5 px-3 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
              musicType === 'cafe'
                ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                : 'bg-slate-950/45 border-slate-900 text-slate-400 hover:border-slate-800 hover:text-slate-300'
            }`}
          >
            Cozy Jazz ☕
          </button>
        </div>

        {musicType !== 'none' && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="flex-1 accent-indigo-500 bg-slate-900 h-1 rounded-full border border-slate-800"
            />
            <span className="text-xs text-slate-400 w-8 text-right font-mono">{Math.round(volume * 100)}%</span>
          </div>
        )}
      </div>
    </div>
  );
};
