import React, { useState } from 'react';
import type { Course, Task } from '../services/firebase';
import { db } from '../services/firebase';
import { Plus, Trash2, CheckCircle2, Circle, PlusCircle, X } from 'lucide-react';

interface PlannerProps {
  courses: Course[];
  tasks: Task[];
  onDataChange: () => void;
}

export const Planner: React.FC<PlannerProps> = ({ courses, tasks, onDataChange }) => {
  // Course form state
  const [courseName, setCourseName] = useState('');
  const [courseColor, setCourseColor] = useState('#6366f1');
  const [courseTarget, setCourseTarget] = useState(15);
  const [showCourseModal, setShowCourseModal] = useState(false);

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCourseId, setTaskCourseId] = useState(courses[0]?.id || '1');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [filterType, setFilterType] = useState<'all' | 'active' | 'completed'>('all');

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName) return;

    db.saveCourse({
      name: courseName,
      color: courseColor,
      targetHours: courseTarget
    });

    setCourseName('');
    setShowCourseModal(false);
    onDataChange();
  };

  const handleDeleteCourse = (id: string) => {
    if (window.confirm('Are you sure you want to delete this subject? This will delete all tasks and sessions linked to it.')) {
      db.deleteCourse(id);
      onDataChange();
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle) return;

    db.saveTask({
      courseId: taskCourseId || courses[0]?.id || '1',
      title: taskTitle,
      completed: false,
      priority: taskPriority
    });

    setTaskTitle('');
    onDataChange();
  };

  const handleToggleTask = (id: string, currentStatus: boolean) => {
    db.updateTaskStatus(id, !currentStatus);
    onDataChange();
  };

  const handleDeleteTask = (id: string) => {
    db.deleteTask(id);
    onDataChange();
  };

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    if (filterType === 'active') return !task.completed;
    if (filterType === 'completed') return task.completed;
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Course List Sidebar */}
      <div className="glass-card rounded-2xl p-6 h-fit space-y-5">
        <div className="flex justify-between items-center">
          <h4 className="text-lg font-bold text-white">Academic Subjects</h4>
          <button
            onClick={() => setShowCourseModal(true)}
            className="p-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/25 rounded-lg hover-scale cursor-pointer"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="space-y-3">
          {courses.map((course) => {
            const courseTasks = tasks.filter((t) => t.courseId === course.id);
            const pendingTasks = courseTasks.filter((t) => !t.completed).length;

            return (
              <div
                key={course.id}
                className="flex items-center justify-between p-3.5 bg-slate-950/45 border border-slate-900 rounded-xl hover:border-slate-800 transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-3.5 h-3.5 rounded-full shrink-0 shadow-lg" style={{ backgroundColor: course.color }} />
                  <div className="min-w-0">
                    <h5 className="text-sm font-semibold text-slate-200 truncate">{course.name}</h5>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                      Goal: {course.targetHours}h • {pendingTasks} tasks pending
                    </p>
                  </div>
                </div>
                
                <button
                  onClick={() => handleDeleteCourse(course.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-all cursor-pointer"
                  title="Delete subject"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}

          {courses.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">
              Add subjects to organize your dashboard tracker.
            </div>
          )}
        </div>
      </div>

      {/* Checklist Planner Panel */}
      <div className="lg:col-span-2 space-y-6">
        {/* Quick Add Task Form */}
        <div className="glass-card rounded-2xl p-6">
          <h4 className="text-lg font-bold text-white mb-4">Quick Add Study Task</h4>
          <form onSubmit={handleCreateTask} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-6">
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">
                What task are you planning?
              </label>
              <input
                type="text"
                placeholder="Read Chapter 3 or complete quiz..."
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-200 text-sm focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">
                Subject
              </label>
              <select
                value={taskCourseId}
                onChange={(e) => setTaskCourseId(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-300 text-sm focus:outline-none cursor-pointer"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                {courses.length === 0 && (
                  <option value="1">General Studying</option>
                )}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">
                Priority
              </label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as any)}
                className="w-full px-4 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-300 text-sm focus:outline-none cursor-pointer"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="md:col-span-1">
              <button
                type="submit"
                className="w-full py-2.5 flex items-center justify-center bg-indigo-500 hover:bg-indigo-650 text-white rounded-xl cursor-pointer hover-scale active:scale-95 transition-all"
              >
                <PlusCircle size={20} />
              </button>
            </div>
          </form>
        </div>

        {/* Task View Checklist */}
        <div className="glass-card rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h4 className="text-lg font-bold text-white">Workspace Backlog</h4>
            {/* Filter buttons */}
            <div className="flex bg-slate-950/80 p-0.5 border border-slate-900 rounded-xl">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  filterType === 'all' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterType('active')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  filterType === 'active' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setFilterType('completed')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  filterType === 'completed' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Completed
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {filteredTasks.map((task) => {
              const course = courses.find((c) => c.id === task.courseId);
              
              let prioColor = 'text-slate-400';
              let prioBg = 'bg-slate-950/40 border-slate-900';
              
              if (task.priority === 'high') {
                prioColor = 'text-rose-400';
                prioBg = 'bg-rose-950/10 border-rose-500/10';
              } else if (task.priority === 'medium') {
                prioColor = 'text-amber-400';
                prioBg = 'bg-amber-950/10 border-amber-500/10';
              }

              return (
                <div
                  key={task.id}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all hover-scale group ${prioBg}`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      onClick={() => handleToggleTask(task.id, task.completed)}
                      className="text-slate-500 hover:text-indigo-400 transition-all cursor-pointer shrink-0"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="text-indigo-400 fill-indigo-400/10" size={20} />
                      ) : (
                        <Circle size={20} />
                      )}
                    </button>

                    <div className="min-w-0">
                      <p className={`text-sm font-medium transition-all truncate ${task.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                        {task.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {course && (
                          <span
                            className="text-[9px] font-bold uppercase tracking-wider"
                            style={{ color: course.color }}
                          >
                            {course.name}
                          </span>
                        )}
                        <span className="w-1 h-1 bg-slate-800 rounded-full" />
                        <span className={`text-[9px] font-bold uppercase tracking-wider ${prioColor}`}>
                          {task.priority} Priority
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-md transition-all cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}

            {filteredTasks.length === 0 && (
              <div className="text-center py-10 text-slate-500 text-sm">
                No tasks match the filter. Start checking items off!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Add Course Modal Overlay */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-sm glass-card rounded-2xl p-6 relative">
            <button
              onClick={() => setShowCourseModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
            <h4 className="text-lg font-bold text-white mb-4">Add Course Subject</h4>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                  Subject Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Organic Chemistry"
                  required
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-200 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                  Target Hours (Per Week)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={courseTarget}
                  onChange={(e) => setCourseTarget(parseInt(e.target.value) || 10)}
                  className="w-full px-4 py-2.5 bg-slate-950/70 border border-slate-900 focus:border-indigo-500 rounded-xl text-slate-200 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                  Theme Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={courseColor}
                    onChange={(e) => setCourseColor(e.target.value)}
                    className="w-12 h-10 bg-transparent border-0 outline-none rounded-xl cursor-pointer"
                  />
                  <span className="text-xs text-slate-500 font-mono">{courseColor.toUpperCase()}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-500 hover:bg-indigo-650 text-white rounded-xl font-semibold text-sm transition-all cursor-pointer shadow-lg shadow-indigo-500/15"
              >
                Create Subject
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
