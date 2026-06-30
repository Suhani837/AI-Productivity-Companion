import fs from "fs";
import path from "path";

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  userEmail: string;
  title: string;
  deadline: string; // ISO date or date string (YYYY-MM-DD)
  duration: number; // in minutes
  importance: "low" | "medium" | "high";
  category: string; // e.g. "Work", "Personal", "Health"
  status: "todo" | "in_progress" | "completed";
  subtasks: Subtask[];
  createdAt: string;
  updatedAt: string;
  aiRank?: number; // 1 to N
  aiRecommendation?: string; // Why this task is recommended
}

export interface Goal {
  id: string;
  userEmail: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  status: "on_track" | "completed" | "at_risk";
  createdAt: string;
}

export interface Habit {
  id: string;
  userEmail: string;
  name: string;
  frequency: "daily" | "weekly";
  streak: number;
  completions: string[]; // dates of completion: YYYY-MM-DD
  createdAt: string;
}

export interface ScheduleItem {
  time: string; // e.g. "09:00"
  taskTitle: string;
  duration: number; // in minutes
  category: string;
}

export interface AIRankedTask {
  taskId: string;
  title: string;
  rank: number;
  urgencyReason: string;
}

export interface DailySchedule {
  id: string;
  userEmail: string;
  date: string; // YYYY-MM-DD
  items: ScheduleItem[];
  regeneratedAt: string;
  riskLevel?: string;
  riskAnalysis?: string;
  nextAction?: string;
  rankedTasks?: AIRankedTask[];
}

export interface CalendarEvent {
  id: string;
  userEmail: string;
  summary: string;
  description?: string;
  start: { dateTime: string; timeZone?: string };
  end: { dateTime: string; timeZone?: string };
  isSample?: boolean;
}

export interface ChatMessage {
  role: "user" | "model";
  text: string;
  timestamp: string;
}

export interface UserAccount {
  email: string;
  name: string;
  password?: string;
  picture?: string;
  createdAt: string;
  resetCode?: string;
  resetCodeExpiresAt?: string;
}

export interface db_schema {
  users?: UserAccount[];
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  schedules: DailySchedule[];
  chats: { [userEmail: string]: ChatMessage[] };
  calendarEvents?: CalendarEvent[];
  deletedCalendarEventIds?: string[];
}

const DB_PATH = path.join(process.cwd(), "data", "db.json");

// Ensure data directory exists
function ensureDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initialDb: db_schema = {
      users: [],
      tasks: [],
      goals: [],
      habits: [],
      schedules: [],
      chats: {},
      calendarEvents: []
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2), "utf8");
  }
}

export function readDb(): db_schema {
  ensureDb();
  try {
    const data = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(data);
    if (!parsed.calendarEvents) {
      parsed.calendarEvents = [];
    }
    if (!parsed.deletedCalendarEventIds) {
      parsed.deletedCalendarEventIds = [];
    }
    if (!parsed.users) {
      parsed.users = [];
    }
    return parsed;
  } catch (err) {
    console.error("Error reading database:", err);
    return { users: [], tasks: [], goals: [], habits: [], schedules: [], chats: {}, calendarEvents: [] };
  }
}

export function writeDb(db: db_schema) {
  ensureDb();
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing database:", err);
  }
}

// Seed helper with realistic sample data if empty
export function seedDbIfEmpty(userEmail: string) {
  const db = readDb();
  const userTasks = db.tasks.filter(t => t.userEmail === userEmail);
  
  if (userTasks.length === 0) {
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    db.tasks.push(
      {
        id: "task-1",
        userEmail,
        title: "Submit Q2 Product Launch Deck",
        deadline: today,
        duration: 90,
        importance: "high",
        category: "Work",
        status: "todo",
        subtasks: [
          { id: "sub-1-1", title: "Review financial slides", completed: true },
          { id: "sub-1-2", title: "Add product mockups", completed: false },
          { id: "sub-1-3", title: "Proofread copy", completed: false }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiRank: 1,
        aiRecommendation: "Critical work deadline today. High impact."
      },
      {
        id: "task-2",
        userEmail,
        title: "Schedule annual healthcare checkup",
        deadline: tomorrow,
        duration: 20,
        importance: "medium",
        category: "Personal",
        status: "todo",
        subtasks: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiRank: 3,
        aiRecommendation: "Health is a high priority and tomorrow is the deadline to lock this appointment."
      },
      {
        id: "task-3",
        userEmail,
        title: "Finish redesigning portfolio page",
        deadline: nextWeek,
        duration: 240,
        importance: "medium",
        category: "Work",
        status: "in_progress",
        subtasks: [
          { id: "sub-3-1", title: "Draft layout wireframe", completed: true },
          { id: "sub-3-2", title: "Write case study descriptions", completed: false }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiRank: 4,
        aiRecommendation: "A large initiative. Breaking it into steps is recommended."
      },
      {
        id: "task-4",
        userEmail,
        title: "Renew car registration",
        deadline: yesterday,
        duration: 15,
        importance: "high",
        category: "Personal",
        status: "todo",
        subtasks: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiRank: 2,
        aiRecommendation: "OVERDUE since yesterday! Requires immediate action to avoid penalty."
      }
    );

    db.goals.push(
      {
        id: "goal-1",
        userEmail,
        title: "Complete Advanced Client Prototypes",
        targetDate: nextWeek,
        status: "on_track",
        createdAt: new Date().toISOString()
      },
      {
        id: "goal-2",
        userEmail,
        title: "Establish Daily Workout Streak",
        targetDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        status: "at_risk",
        createdAt: new Date().toISOString()
      }
    );

    writeDb(db);
  }
}
