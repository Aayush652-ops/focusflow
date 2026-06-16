import React, { useMemo } from 'react';
import type { Course, Task, StudySession } from '../services/firebase';
import { BookOpen, Calendar, Clock, Award, Target, Flame, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  courses: Course[];
  tasks: Task[];
  sessions: StudySession[];
  onNavigate: (tab: string) => void;
}

const MOTIVATIONAL_QUOTES = [
  "Focus is a muscle, and you are building it right now.",
  "Your future self will thank you for the work you do today.",
  "Deep work isn't about working harder; it's about eliminating distractions.",
  "One Pomodoro at a time. Progress, not perfection.",
  "Success is the sum of small efforts, repeated day in and day out."
];

export const Dashboard: React.FC<DashboardProps> = ({ courses, tasks, sessions, onNavigate }) => {
  // 1. Calculate stats
  const stats = useMemo(() => {
    // Total Hours
    const totalSeconds = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
    const totalHours = (totalSeconds / 3600).toFixed(1);

    // Task completion
    const completedTasks = tasks.filter((t) => t.completed).length;
    const totalTasksCount = tasks.length;
    const taskCompletionRate = totalTasksCount > 0 ? Math.round((completedTasks / totalTasksCount) * 100) : 0;

    // Focus Score Average
    const avgFocusScore = sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.focusScore, 0) / sessions.length)
      : 100;

    // Streak calculation
    let currentStreak = 0;
    if (sessions.length > 0) {
      // Find all unique dates (YYYY-MM-DD) that have study sessions
      const studyDates = new Set(
        sessions.map((s) => new Date(s.timestamp).toLocaleDateString('en-US'))
      );

      const today = new Date();
      let checkDate = new Date(today);
      let studiedToday = studyDates.has(checkDate.toLocaleDateString('en-US'));

      if (!studiedToday) {
        // Check if studied yesterday to keep streak alive
        checkDate.setDate(today.getDate() - 1);
        if (studyDates.has(checkDate.toLocaleDateString('en-US'))) {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }

      if (currentStreak > 0) {
        let yesterday = new Date(checkDate);
        yesterday.setDate(checkDate.getDate() - 1);

        while (studyDates.has(yesterday.toLocaleDateString('en-US'))) {
          currentStreak++;
          yesterday.setDate(yesterday.getDate() - 1);
        }
      }
    }

    return {
      totalHours,
      taskCompletionRate,
      avgFocusScore,
      currentStreak,
      completedTasks,
      totalTasksCount
    };
  }, [sessions, tasks]);

  // 2. Format chart data for past 7 days (including today)
  const chartData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const result = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayLabel = days[d.getDay()];
      const dateStr = d.toLocaleDateString('en-US');

      // Sum sessions for this date
      const secondsOnDay = sessions
        .filter((s) => new Date(s.timestamp).toLocaleDateString('en-US') === dateStr)
        .reduce((acc, s) => acc + s.durationSeconds, 0);

      result.push({
        name: dayLabel,
        hours: parseFloat((secondsOnDay / 3600).toFixed(2))
      });
    }
    return result;
  }, [sessions]);

  // 3. Weekly Quote Selection
  const dailyQuote = useMemo(() => {
    const day = new Date().getDay();
    return MOTIVATIONAL_QUOTES[day % MOTIVATIONAL_QUOTES.length];
  }, []);

  // 4. Critical Pending Tasks
  const criticalTasks = useMemo(() => {
    return tasks
      .filter((t) => !t.completed && t.priority === 'high')
      .slice(0, 3);
  }, [tasks]);

  return (
    <div className="space-y-6">
      {/* Welcome Hero Panel */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900/40 via-violet-900/30 to-slate-900 border border-indigo-500/10 p-6 sm:p-8">
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-full uppercase tracking-wider mb-3">
            <Award size={13} /> Daily Motivation
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">"{dailyQuote}"</h2>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Keep up the focus flow! Logging study hours helps you understand your patterns, hit your academic goals, and stay on streak.
          </p>
        </div>
        <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-radial from-indigo-500/10 to-transparent blur-2xl pointer-events-none"></div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Time */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Focus Time</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">{stats.totalHours} hrs</h3>
            </div>
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
              <Clock size={20} />
            </div>
          </div>
          <div className="mt-4 text-xs text-indigo-400 font-semibold cursor-pointer hover:underline" onClick={() => onNavigate('insights')}>
            View session history →
          </div>
        </div>

        {/* Current Streak */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Study Streak</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-orange-400 mt-2 flex items-center gap-1">
                {stats.currentStreak} <Flame size={24} className="fill-orange-400 text-orange-400 animate-pulse" />
              </h3>
            </div>
            <div className="p-3 bg-orange-500/10 border border-orange-500/20 text-orange-400 rounded-xl">
              <Flame size={20} />
            </div>
          </div>
          <div className="mt-4 text-xs text-orange-400 font-semibold">
            {stats.currentStreak > 0 ? 'Keep it burning tomorrow!' : 'Start a session to streak!'}
          </div>
        </div>

        {/* Task Completion */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Task Completion</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">{stats.taskCompletionRate}%</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <Target size={20} />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-400">
            {stats.completedTasks} of {stats.totalTasksCount} tasks done
          </div>
        </div>

        {/* Avg Focus Score */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Focus Score</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">{stats.avgFocusScore}/100</h3>
            </div>
            <div className="p-3 bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-400 rounded-xl">
              <Award size={20} />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-400">
            Based on session focus logs
          </div>
        </div>
      </div>

      {/* Main Grid: Weekly Chart & Focus Breakdown / Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Bar Chart */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="text-lg font-bold text-white">Study Intensity</h4>
              <p className="text-xs text-slate-500 mt-0.5">Hours logged over the past 7 days</p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 text-xs">
              <Calendar size={13} /> Weekly View
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.2} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{
                    background: '#0a0f1e',
                    border: '1px solid rgba(99,102,241,0.2)',
                    borderRadius: '8px',
                    color: '#f3f4f6',
                    fontSize: '13px'
                  }}
                  formatter={(value: any) => [`${value} hours`, 'Time']}
                />
                <Bar dataKey="hours" fill="url(#colorHours)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sidebar: Course Progress Rings & Critical Tasks */}
        <div className="space-y-6">
          {/* Courses Progress list */}
          <div className="glass-card rounded-2xl p-6">
            <h4 className="text-lg font-bold text-white mb-4">Course Hours Tracker</h4>
            {courses.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm">
                No courses added yet. Go to Planner to track a course.
              </div>
            ) : (
              <div className="space-y-4">
                {courses.map((course) => {
                  const courseSessions = sessions.filter((s) => s.courseId === course.id);
                  const totalSecs = courseSessions.reduce((acc, s) => acc + s.durationSeconds, 0);
                  const hours = Math.round((totalSecs / 3600) * 10) / 10;
                  const progressPct = Math.min(Math.round((hours / course.targetHours) * 100), 100);

                  return (
                    <div key={course.id} className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: course.color }} />
                          {course.name}
                        </span>
                        <span className="text-slate-400">
                          {hours} / {course.targetHours}h ({progressPct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-900/60 rounded-full h-2 border border-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${progressPct}%`,
                            backgroundColor: course.color,
                            boxShadow: `0 0 8px ${course.color}50`
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* High Priority Tasks */}
          <div className="glass-card rounded-2xl p-6">
            <h4 className="text-lg font-bold text-white mb-4">Urgent Tasks</h4>
            {criticalTasks.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm flex flex-col items-center justify-center gap-2">
                <BookOpen size={20} className="text-slate-600" />
                <span>No urgent high-priority tasks pending!</span>
              </div>
            ) : (
              <div className="space-y-3">
                {criticalTasks.map((task) => {
                  const course = courses.find((c) => c.id === task.courseId);
                  return (
                    <div key={task.id} className="p-3 bg-slate-950/40 border border-rose-500/10 rounded-xl hover:border-rose-500/20 transition-all flex items-start gap-2.5">
                      <AlertCircle size={16} className="text-rose-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-200 truncate">{task.title}</p>
                        {course && (
                          <span className="text-[10px] uppercase font-bold tracking-wider" style={{ color: course.color }}>
                            {course.name}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
