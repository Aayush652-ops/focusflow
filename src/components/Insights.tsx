import React, { useState, useMemo } from 'react';
import type { Course, StudySession } from '../services/firebase';
import { db } from '../services/firebase';
import { Award, Calendar, Clock, Settings, ShieldAlert } from 'lucide-react';

interface InsightsProps {
  courses: Course[];
  sessions: StudySession[];
  onDataChange: () => void;
}

const ALL_BADGE_TEMPLATES = [
  { id: 'deep_work', name: 'Deep Work Pioneer', description: 'Log a single study session of 1 hour or more.', icon: '🏆' },
  { id: 'scholar_5', name: 'Consistent Scholar', description: 'Log 5 focused study sessions.', icon: '📚' },
  { id: 'zen_master', name: 'Zen Master', description: 'Complete a 25+ min distraction-free session with a 95+ focus score.', icon: '🧘' },
  { id: 'time_lord_10', name: 'Time Lord', description: 'Accumulate a total of 10 hours of focused study time.', icon: '⏳' }
];

export const Insights: React.FC<InsightsProps> = ({ courses, sessions, onDataChange }) => {
  const settings = db.getSettings();
  const badges = db.getBadges();

  // Settings form state
  const [workDuration, setWorkDuration] = useState(settings.pomodoroDuration);
  const [shortBreak, setShortBreak] = useState(settings.shortBreakDuration);
  const [longBreak, setLongBreak] = useState(settings.longBreakDuration);
  const [dailyGoal, setDailyGoal] = useState(settings.dailyGoalMinutes);
  const [isSaved, setIsSaved] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    db.saveSettings({
      pomodoroDuration: workDuration,
      shortBreakDuration: shortBreak,
      longBreakDuration: longBreak,
      dailyGoalMinutes: dailyGoal
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
    onDataChange();
  };

  // 1. Generate Heatmap Grid for the last 15 weeks (105 days)
  const heatmapData = useMemo(() => {
    const daysToShow = 105; // 15 weeks * 7 days
    const result = [];
    const now = new Date();

    // Group sessions by local date string
    const sessionsByDate: Record<string, number> = {};
    sessions.forEach((s) => {
      const dateStr = new Date(s.timestamp).toLocaleDateString('en-US');
      sessionsByDate[dateStr] = (sessionsByDate[dateStr] || 0) + s.durationSeconds;
    });

    for (let i = daysToShow - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const dateStr = date.toLocaleDateString('en-US');
      const seconds = sessionsByDate[dateStr] || 0;
      const hours = seconds / 3600;

      // Determine visual color intensity bucket
      let intensity = 'bg-slate-950/45 border-slate-900/50';
      if (hours > 0 && hours < 1) intensity = 'bg-indigo-950 text-indigo-400 border-indigo-900/20';
      else if (hours >= 1 && hours < 2.5) intensity = 'bg-indigo-700/60 text-indigo-100 border-indigo-500/10';
      else if (hours >= 2.5 && hours < 4) intensity = 'bg-indigo-500 text-white';
      else if (hours >= 4) intensity = 'bg-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/10';

      result.push({
        date: dateStr,
        hours: hours.toFixed(1),
        intensity,
        dayOfWeek: date.getDay()
      });
    }

    // Grid layout: we want columns representing weeks (Sunday to Saturday rows)
    const columns = [];
    for (let i = 0; i < result.length; i += 7) {
      columns.push(result.slice(i, i + 7));
    }
    return columns;
  }, [sessions]);

  // Format MM:SS or Hours
  const formatDuration = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  const handleClearHistory = () => {
    if (window.confirm('Do you want to reset all data for this user? This will delete all logged sessions, tasks, and settings.')) {
      const current = localStorage.getItem('ff_current_user');
      if (current) {
        const user = JSON.parse(current);
        localStorage.removeItem(`ff_sessions_${user.uid}`);
        localStorage.removeItem(`ff_courses_${user.uid}`);
        localStorage.removeItem(`ff_tasks_${user.uid}`);
        localStorage.removeItem(`ff_badges_${user.uid}`);
        localStorage.removeItem(`ff_settings_${user.uid}`);
        window.location.reload();
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Academic Heatmap Grid */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h4 className="text-lg font-bold text-white flex items-center gap-1.5">
              <Calendar size={18} className="text-indigo-400" /> Study Streak Grid
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">Visualize your focus intensity per semester day</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded bg-slate-950 border border-slate-900" />
            <span className="w-2.5 h-2.5 rounded bg-indigo-950" />
            <span className="w-2.5 h-2.5 rounded bg-indigo-700/60" />
            <span className="w-2.5 h-2.5 rounded bg-indigo-500" />
            <span className="w-2.5 h-2.5 rounded bg-fuchsia-500" />
            <span>More</span>
          </div>
        </div>

        {/* Heatmap Layout */}
        <div className="overflow-x-auto pb-2">
          <div className="flex gap-1.5 min-w-[550px] justify-between">
            {heatmapData.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((day, dIdx) => (
                  <div
                    key={dIdx}
                    className={`w-5 h-5 rounded border hover-scale cursor-pointer group relative ${day.intensity}`}
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block bg-slate-950 border border-slate-800 text-[10px] text-slate-200 font-semibold px-2 py-1.5 rounded-lg whitespace-nowrap z-25 pointer-events-none shadow-xl">
                      {day.date}: {day.hours} hrs studied
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Badges & Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Achievements / Badges List */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-6">
          <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-1.5">
            <Award size={20} className="text-amber-400" /> Earned Milestones
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ALL_BADGE_TEMPLATES.map((badge) => {
              const unlocked = badges.find((b) => b.id === badge.id);

              return (
                <div
                  key={badge.id}
                  className={`p-4 rounded-xl border flex items-start gap-4 transition-all ${
                    unlocked
                      ? 'bg-amber-950/10 border-amber-500/20 shadow-md shadow-amber-950/5'
                      : 'bg-slate-950/20 border-slate-900/60 opacity-50'
                  }`}
                >
                  <div className={`text-3xl p-2 rounded-xl ${unlocked ? 'bg-amber-500/10 border border-amber-500/20' : 'bg-slate-900'}`}>
                    {badge.icon}
                  </div>
                  <div>
                    <h5 className={`text-sm font-bold ${unlocked ? 'text-amber-300' : 'text-slate-400'}`}>
                      {badge.name}
                    </h5>
                    <p className="text-xs text-slate-500 mt-1">{badge.description}</p>
                    {unlocked && (
                      <span className="inline-block text-[9px] font-bold text-amber-500/80 bg-amber-500/5 px-2 py-0.5 border border-amber-500/10 rounded-md uppercase tracking-wider mt-2">
                        Unlocked {new Date(unlocked.unlockedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pomodoro Focus Settings */}
        <div className="glass-card rounded-2xl p-6">
          <h4 className="text-lg font-bold text-white mb-4 flex items-center gap-1.5">
            <Settings size={18} className="text-indigo-400" /> Timer Configuration
          </h4>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">
                Work Interval (Mins)
              </label>
              <input
                type="number"
                min="1"
                max="120"
                value={workDuration}
                onChange={(e) => setWorkDuration(parseInt(e.target.value) || 25)}
                className="w-full px-4.5 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-200 text-sm focus:outline-none font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">
                  Short Break
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={shortBreak}
                  onChange={(e) => setShortBreak(parseInt(e.target.value) || 5)}
                  className="w-full px-4.5 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-200 text-sm focus:outline-none font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">
                  Long Break
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={longBreak}
                  onChange={(e) => setLongBreak(parseInt(e.target.value) || 15)}
                  className="w-full px-4.5 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-200 text-sm focus:outline-none font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">
                Daily Goal (Minutes)
              </label>
              <input
                type="number"
                min="1"
                max="720"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(parseInt(e.target.value) || 60)}
                className="w-full px-4.5 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-200 text-sm focus:outline-none font-semibold"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-indigo-500 hover:bg-indigo-650 text-white rounded-xl font-semibold text-sm transition-all hover-scale active:scale-95 cursor-pointer shadow-lg shadow-indigo-500/15"
            >
              {isSaved ? 'Settings Saved! ✓' : 'Save Configurations'}
            </button>
          </form>
        </div>
      </div>

      {/* Row 3: Session Logs history Table */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h4 className="text-lg font-bold text-white flex items-center gap-1.5">
              <Clock size={18} className="text-indigo-400" /> Focus Log History
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">Chronological record of study sessions</p>
          </div>
          <button
            onClick={handleClearHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 font-semibold text-xs rounded-xl hover-scale cursor-pointer"
          >
            <ShieldAlert size={14} /> Reset Data
          </button>
        </div>

        {sessions.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-sm">
            No study sessions logged yet. Complete a Pomodoro session in the timer to see logs!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm text-slate-400">
              <thead>
                <tr className="border-b border-slate-900 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Focus Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60">
                {sessions
                  .slice()
                  .reverse()
                  .map((session) => {
                    const course = courses.find((c) => c.id === session.courseId);

                    return (
                      <tr key={session.id} className="hover:bg-slate-950/35 transition-all">
                        <td className="py-3 px-4 font-semibold text-slate-200">
                          {course ? (
                            <span className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: course.color }} />
                              {course.name}
                            </span>
                          ) : (
                            'General Study'
                          )}
                        </td>
                        <td className="py-3 px-4">{new Date(session.timestamp).toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono font-medium">{formatDuration(session.durationSeconds)}</td>
                        <td className="py-3 px-4">
                          {session.distractionFree ? (
                            <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                              Distraction-Free
                            </span>
                          ) : (
                            <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-500 font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                              Standard
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold">
                          <span
                            className={
                              session.focusScore >= 90
                                ? 'text-emerald-400'
                                : session.focusScore >= 70
                                ? 'text-amber-400'
                                : 'text-rose-400'
                            }
                          >
                            {session.focusScore}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
