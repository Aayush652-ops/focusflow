// Mock Firebase Authentication and Firestore Service using localStorage

export interface User {
  uid: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface Course {
  id: string;
  name: string;
  color: string; // hex or tailwind class
  targetHours: number;
}

export interface Task {
  id: string;
  courseId: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: string;
}

export interface StudySession {
  id: string;
  courseId: string;
  durationSeconds: number;
  timestamp: string;
  distractionFree: boolean;
  focusScore: number; // 0-100 based on interruptions
}

export interface UserSettings {
  pomodoroDuration: number; // minutes
  shortBreakDuration: number; // minutes
  longBreakDuration: number; // minutes
  dailyGoalMinutes: number; // minutes
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: string;
}

const DEFAULT_SETTINGS: UserSettings = {
  pomodoroDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  dailyGoalMinutes: 60
};

const DEFAULT_COURSES: Course[] = [
  { id: '1', name: 'Computer Science', color: '#6366f1', targetHours: 20 },
  { id: '2', name: 'Calculus III', color: '#ec4899', targetHours: 15 },
  { id: '3', name: 'Physics Mechanics', color: '#10b981', targetHours: 15 }
];

const DEFAULT_TASKS: Task[] = [
  { id: 't1', courseId: '1', title: 'Implement Redux State Management', completed: false, priority: 'high', createdAt: new Date().toISOString() },
  { id: 't2', courseId: '2', title: 'Solve Integration Exercises 4.1 - 4.5', completed: true, priority: 'medium', createdAt: new Date().toISOString() },
  { id: 't3', courseId: '3', title: 'Write Lab Report for Friction Experiment', completed: false, priority: 'low', createdAt: new Date().toISOString() }
];

// Helper to seed localStorage
const initializeMockData = (userId: string) => {
  const settingsKey = `ff_settings_${userId}`;
  const coursesKey = `ff_courses_${userId}`;
  const tasksKey = `ff_tasks_${userId}`;
  const sessionsKey = `ff_sessions_${userId}`;
  const badgesKey = `ff_badges_${userId}`;

  if (!localStorage.getItem(settingsKey)) {
    localStorage.setItem(settingsKey, JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem(coursesKey)) {
    localStorage.setItem(coursesKey, JSON.stringify(DEFAULT_COURSES));
  }
  if (!localStorage.getItem(tasksKey)) {
    localStorage.setItem(tasksKey, JSON.stringify(DEFAULT_TASKS));
  }
  if (!localStorage.getItem(sessionsKey)) {
    // Seed some mock sessions for the past week to make graphs look nice immediately
    const mockSessions: StudySession[] = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      const hours = isWeekend ? Math.floor(Math.random() * 2) : Math.floor(Math.random() * 4) + 1; // 1 to 4 hours
      
      if (hours > 0) {
        mockSessions.push({
          id: `s_seed_${i}_1`,
          courseId: '1',
          durationSeconds: hours * 0.4 * 3600, // 40% CS
          timestamp: date.toISOString(),
          distractionFree: Math.random() > 0.3,
          focusScore: Math.floor(Math.random() * 20) + 80
        });
        mockSessions.push({
          id: `s_seed_${i}_2`,
          courseId: '2',
          durationSeconds: hours * 0.3 * 3600, // 30% Calc
          timestamp: date.toISOString(),
          distractionFree: Math.random() > 0.3,
          focusScore: Math.floor(Math.random() * 30) + 70
        });
        mockSessions.push({
          id: `s_seed_${i}_3`,
          courseId: '3',
          durationSeconds: hours * 0.3 * 3600, // 30% Physics
          timestamp: date.toISOString(),
          distractionFree: Math.random() > 0.3,
          focusScore: Math.floor(Math.random() * 15) + 85
        });
      }
    }
    localStorage.setItem(sessionsKey, JSON.stringify(mockSessions));
  }
  if (!localStorage.getItem(badgesKey)) {
    localStorage.setItem(badgesKey, JSON.stringify([]));
  }
};

type AuthObserver = (user: User | null) => void;
const observers: Set<AuthObserver> = new Set();
let currentUser: User | null = null;

// Initialize current session if logged in
const loggedInUserStr = localStorage.getItem('ff_current_user');
if (loggedInUserStr) {
  try {
    currentUser = JSON.parse(loggedInUserStr);
    if (currentUser) {
      initializeMockData(currentUser.uid);
    }
  } catch (e) {
    console.error('Failed to parse current user', e);
  }
}

const notifyObservers = () => {
  observers.forEach((cb) => cb(currentUser));
};

export const auth = {
  getCurrentUser: (): User | null => currentUser,

  onAuthStateChanged: (callback: AuthObserver) => {
    observers.add(callback);
    // Trigger immediate call with current state
    callback(currentUser);
    return () => {
      observers.delete(callback);
    };
  },

  signUp: async (email: string, name: string): Promise<User> => {
    await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate network latency

    const usersStr = localStorage.getItem('ff_users') || '[]';
    const users: (User & { passwordHash: string })[] = JSON.parse(usersStr);

    const exists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      throw new Error('Email address already registered.');
    }

    const newUser: User = {
      uid: Math.random().toString(36).substring(2, 11),
      email: email.toLowerCase(),
      displayName: name,
      createdAt: new Date().toISOString()
    };

    users.push({ ...newUser, passwordHash: 'mocked' });
    localStorage.setItem('ff_users', JSON.stringify(users));

    currentUser = newUser;
    localStorage.setItem('ff_current_user', JSON.stringify(newUser));
    initializeMockData(newUser.uid);
    notifyObservers();

    return newUser;
  },

  signIn: async (email: string): Promise<User> => {
    await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate network latency

    const usersStr = localStorage.getItem('ff_users') || '[]';
    const users: User[] = JSON.parse(usersStr);

    const foundUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!foundUser) {
      // For convenience of demoing, auto-register if it doesn't exist
      // This is helpful for seamless UX testing.
      return auth.signUp(email, email.split('@')[0]);
    }

    currentUser = foundUser;
    localStorage.setItem('ff_current_user', JSON.stringify(foundUser));
    initializeMockData(foundUser.uid);
    notifyObservers();

    return foundUser;
  },

  signOut: async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    currentUser = null;
    localStorage.removeItem('ff_current_user');
    notifyObservers();
  }
};

// Database Access Methods
export const db = {
  // --- COURSES ---
  getCourses: (): Course[] => {
    if (!currentUser) return [];
    return JSON.parse(localStorage.getItem(`ff_courses_${currentUser.uid}`) || '[]');
  },

  saveCourse: (course: Omit<Course, 'id'>): Course => {
    if (!currentUser) throw new Error('Not authenticated');
    const courses = db.getCourses();
    const newCourse: Course = {
      ...course,
      id: Math.random().toString(36).substring(2, 9)
    };
    courses.push(newCourse);
    localStorage.setItem(`ff_courses_${currentUser.uid}`, JSON.stringify(courses));
    return newCourse;
  },

  deleteCourse: (id: string): void => {
    if (!currentUser) throw new Error('Not authenticated');
    const courses = db.getCourses();
    const updated = courses.filter((c) => c.id !== id);
    localStorage.setItem(`ff_courses_${currentUser.uid}`, JSON.stringify(updated));

    // Cascade delete tasks
    const tasks = db.getTasks();
    const updatedTasks = tasks.filter((t) => t.courseId !== id);
    localStorage.setItem(`ff_tasks_${currentUser.uid}`, JSON.stringify(updatedTasks));
  },

  // --- TASKS ---
  getTasks: (): Task[] => {
    if (!currentUser) return [];
    return JSON.parse(localStorage.getItem(`ff_tasks_${currentUser.uid}`) || '[]');
  },

  saveTask: (task: Omit<Task, 'id' | 'createdAt'>): Task => {
    if (!currentUser) throw new Error('Not authenticated');
    const tasks = db.getTasks();
    const newTask: Task = {
      ...task,
      id: Math.random().toString(36).substring(2, 9),
      createdAt: new Date().toISOString()
    };
    tasks.push(newTask);
    localStorage.setItem(`ff_tasks_${currentUser.uid}`, JSON.stringify(tasks));
    return newTask;
  },

  updateTaskStatus: (id: string, completed: boolean): Task => {
    if (!currentUser) throw new Error('Not authenticated');
    const tasks = db.getTasks();
    const taskIndex = tasks.findIndex((t) => t.id === id);
    if (taskIndex === -1) throw new Error('Task not found');
    tasks[taskIndex].completed = completed;
    localStorage.setItem(`ff_tasks_${currentUser.uid}`, JSON.stringify(tasks));
    return tasks[taskIndex];
  },

  deleteTask: (id: string): void => {
    if (!currentUser) throw new Error('Not authenticated');
    const tasks = db.getTasks();
    const updated = tasks.filter((t) => t.id !== id);
    localStorage.setItem(`ff_tasks_${currentUser.uid}`, JSON.stringify(updated));
  },

  // --- STUDY SESSIONS ---
  getSessions: (): StudySession[] => {
    if (!currentUser) return [];
    return JSON.parse(localStorage.getItem(`ff_sessions_${currentUser.uid}`) || '[]');
  },

  saveSession: (session: Omit<StudySession, 'id' | 'timestamp'>): StudySession => {
    if (!currentUser) throw new Error('Not authenticated');
    const sessions = db.getSessions();
    const newSession: StudySession = {
      ...session,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString()
    };
    sessions.push(newSession);
    localStorage.setItem(`ff_sessions_${currentUser.uid}`, JSON.stringify(sessions));

    // Check for achievements
    db.checkAndAwardBadges(newSession);

    return newSession;
  },

  // --- SETTINGS ---
  getSettings: (): UserSettings => {
    if (!currentUser) return DEFAULT_SETTINGS;
    return JSON.parse(localStorage.getItem(`ff_settings_${currentUser.uid}`) || JSON.stringify(DEFAULT_SETTINGS));
  },

  saveSettings: (settings: UserSettings): void => {
    if (!currentUser) throw new Error('Not authenticated');
    localStorage.setItem(`ff_settings_${currentUser.uid}`, JSON.stringify(settings));
  },

  // --- BADGES / MILESTONES ---
  getBadges: (): Badge[] => {
    if (!currentUser) return [];
    return JSON.parse(localStorage.getItem(`ff_badges_${currentUser.uid}`) || '[]');
  },

  checkAndAwardBadges: (newSession: StudySession): void => {
    if (!currentUser) return;
    const userId = currentUser.uid;
    const sessions = db.getSessions();
    const badges = db.getBadges();
    const earnedBadgeIds = new Set(badges.map((b) => b.id));

    const checkBadge = (id: string, name: string, description: string, icon: string, condition: () => boolean) => {
      if (!earnedBadgeIds.has(id) && condition()) {
        const newBadge: Badge = {
          id,
          name,
          description,
          icon,
          unlockedAt: new Date().toISOString()
        };
        badges.push(newBadge);
        localStorage.setItem(`ff_badges_${userId}`, JSON.stringify(badges));
        // Add a visual alert
        console.log(`Badge Unlocked: ${name}`);
      }
    };

    // 1. Deep Work Pioneer: Study for a single session >= 1 hour (3600s)
    checkBadge(
      'deep_work',
      'Deep Work Pioneer',
      'Completed a single focused study session of 1 hour or more.',
      '🏆',
      () => newSession.durationSeconds >= 3600
    );

    // 2. Consistent Scholar: 5 study sessions logged in total
    checkBadge(
      'scholar_5',
      'Consistent Scholar',
      'Log 5 study sessions in your study history.',
      '📚',
      () => sessions.length >= 5
    );

    // 3. Zen Master: Distraction free mode enabled for a session >= 25 mins (1500s) with 95+ score
    checkBadge(
      'zen_master',
      'Zen Master',
      'Complete a session of 25+ minutes with Distraction-Free mode enabled and a Focus Score of 95+.',
      '🧘',
      () => newSession.distractionFree && newSession.durationSeconds >= 1500 && newSession.focusScore >= 95
    );

    // 4. Time Lord: Cumulative study time reaches 10 hours
    checkBadge(
      'time_lord_10',
      'Time Lord',
      'Accumulate a total of 10 hours of focused study time.',
      '⏳',
      () => {
        const totalSecs = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
        return totalSecs >= 10 * 3600;
      }
    );
  }
};
