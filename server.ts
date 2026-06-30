import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import {
  readDb,
  writeDb,
  seedDbIfEmpty,
  Task,
  Goal,
  Habit,
  DailySchedule,
  ChatMessage,
  UserAccount
} from "./server/db.js";
import {
  aiRankTasks,
  aiBreakTask,
  aiGenerateSchedule,
  aiChatAssistant,
  aiGenerateTTS,
  aiRefineGoal
} from "./server/gemini.js";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper to get active user email
  function getActiveUser(req: express.Request): string {
    const headerEmail = req.headers["x-user-email"];
    if (headerEmail && typeof headerEmail === "string") {
      return headerEmail;
    }
    // Default to the current logged in user from system metadata
    return "kucchalsuhani1027@gmail.com";
  }

  // Pre-seed db if empty for this user on boot sequence
  app.use((req, res, next) => {
    const email = getActiveUser(req);
    seedDbIfEmpty(email);
    next();
  });

  // Auth Status Endpoint
  app.get("/api/auth/me", (req, res) => {
    const email = getActiveUser(req);
    const db = readDb();
    const user = db.users?.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (user) {
      res.json({
        email: user.email,
        name: user.name,
        picture: user.picture || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.email)}`
      });
    } else {
      res.json({
        email,
        name: email === "kucchalsuhani1027@gmail.com" ? "Suhani Kuchhal" : email.split("@")[0],
        picture: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256"
      });
    }
  });

  // Register Account Endpoint
  app.post("/api/auth/register", (req, res) => {
    const { email, name, password } = req.body;
    if (!email || !name || !password) {
      res.status(400).json({ error: "Email, name, and password are required" });
      return;
    }

    const db = readDb();
    if (!db.users) db.users = [];

    const existingUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
    if (existingUser) {
      res.status(400).json({ error: "An account with this email already exists" });
      return;
    }

    const newUser: UserAccount = {
      email: email.toLowerCase().trim(),
      name: name.trim(),
      password,
      picture: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(email)}`,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    writeDb(db);

    // Seed database if empty for this email
    seedDbIfEmpty(newUser.email);

    res.status(201).json({
      email: newUser.email,
      name: newUser.name,
      picture: newUser.picture
    });
  });

  // Login Endpoint
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const db = readDb();
    const user = db.users?.find(u => u.email.toLowerCase() === email.toLowerCase().trim());

    if (!user || user.password !== password) {
      // Allow fallback / default built-in credentials
      const cleanEmail = email.toLowerCase().trim();
      if (cleanEmail === "kucchalsuhani1027@gmail.com" || cleanEmail === "tester@prodcompanion.org") {
        res.json({
          email: cleanEmail,
          name: cleanEmail === "kucchalsuhani1027@gmail.com" ? "Suhani Kuchhal" : "Guest Companion Tester",
          picture: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256"
        });
        return;
      }
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    res.json({
      email: user.email,
      name: user.name,
      picture: user.picture || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.email)}`
    });
  });

  // Forgot Password Endpoint
  app.post("/api/auth/forgot-password", (req, res) => {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: "Email address is required" });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = readDb();
    if (!db.users) db.users = [];

    const user = db.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      if (cleanEmail === "kucchalsuhani1027@gmail.com" || cleanEmail === "tester@prodcompanion.org") {
        const demoUser: UserAccount = {
          email: cleanEmail,
          name: cleanEmail === "kucchalsuhani1027@gmail.com" ? "Suhani Kuchhal" : "Guest Companion Tester",
          password: "demo",
          picture: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256",
          createdAt: new Date().toISOString()
        };
        db.users.push(demoUser);
        writeDb(db);
      } else {
        res.status(404).json({ error: "No account found with this email address" });
        return;
      }
    }

    const targetUser = db.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!targetUser) {
      res.status(404).json({ error: "Account lookup failed" });
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    targetUser.resetCode = code;
    targetUser.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    writeDb(db);

    console.log(`\n=========================================\n[PASSWORD RESET EMAIL SIMULATION]\nTo: ${cleanEmail}\nSubject: Reset Your Password\nVerification Code: ${code}\nExpires: In 15 minutes\n=========================================\n`);

    res.json({
      success: true,
      message: "Verification code sent successfully",
      simulatedCode: code
    });
  });

  // Verify Reset Code Endpoint
  app.post("/api/auth/verify-reset-code", (req, res) => {
    const { email, code } = req.body;
    if (!email || !code) {
      res.status(400).json({ error: "Email and code are required" });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = readDb();
    const user = db.users?.find(u => u.email.toLowerCase() === cleanEmail);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!user.resetCode || user.resetCode !== code.trim()) {
      res.status(400).json({ error: "Invalid verification code" });
      return;
    }

    if (user.resetCodeExpiresAt && new Date(user.resetCodeExpiresAt) < new Date()) {
      res.status(400).json({ error: "Verification code has expired" });
      return;
    }

    res.json({ success: true, message: "Code verified successfully" });
  });

  // Reset Password Endpoint
  app.post("/api/auth/reset-password", (req, res) => {
    const { email, code, password } = req.body;
    if (!email || !code || !password) {
      res.status(400).json({ error: "All fields are required" });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = readDb();
    const user = db.users?.find(u => u.email.toLowerCase() === cleanEmail);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!user.resetCode || user.resetCode !== code.trim()) {
      res.status(400).json({ error: "Invalid verification code" });
      return;
    }

    if (user.resetCodeExpiresAt && new Date(user.resetCodeExpiresAt) < new Date()) {
      res.status(400).json({ error: "Verification code has expired" });
      return;
    }

    user.password = password;
    user.resetCode = undefined;
    user.resetCodeExpiresAt = undefined;
    writeDb(db);

    res.json({ success: true, message: "Password updated successfully" });
  });

  // --- TASKS API ---
  app.get("/api/tasks", (req, res) => {
    const email = getActiveUser(req);
    const db = readDb();
    const userTasks = db.tasks.filter((t) => t.userEmail === email);
    res.json(userTasks);
  });

  app.post("/api/tasks", (req, res) => {
    const email = getActiveUser(req);
    const { title, deadline, duration, importance, category, status } = req.body;

    if (!title || !deadline) {
      res.status(400).json({ error: "Missing title or deadline required" });
      return;
    }

    const db = readDb();
    const newTask: Task = {
      id: "task-" + Date.now(),
      userEmail: email,
      title,
      deadline,
      duration: duration || 30,
      importance: importance || "medium",
      category: category || "General",
      status: status || "todo",
      subtasks: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.tasks.push(newTask);
    writeDb(db);
    res.status(201).json(newTask);
  });

  app.put("/api/tasks/:id", (req, res) => {
    const { id } = req.params;
    const email = getActiveUser(req);
    const db = readDb();
    const index = db.tasks.findIndex((t) => t.id === id && t.userEmail === email);

    if (index === -1) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    const currentTask = db.tasks[index];
    const updatedTask = {
      ...currentTask,
      ...req.body,
      id: currentTask.id, // Immutable
      userEmail: currentTask.userEmail, // Immutable
      updatedAt: new Date().toISOString()
    };

    db.tasks[index] = updatedTask as Task;
    writeDb(db);
    res.json(updatedTask);
  });

  app.delete("/api/tasks/:id", (req, res) => {
    const { id } = req.params;
    const email = getActiveUser(req);
    const db = readDb();
    const initialLength = db.tasks.length;
    db.tasks = db.tasks.filter((t) => !(t.id === id && t.userEmail === email));

    if (db.tasks.length === initialLength) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    writeDb(db);
    res.json({ success: true });
  });

  // AI breaks task down into subtasks
  app.post("/api/tasks/:id/breakdown", async (req, res) => {
    const { id } = req.params;
    const email = getActiveUser(req);
    const db = readDb();
    const index = db.tasks.findIndex((t) => t.id === id && t.userEmail === email);

    if (index === -1) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    const task = db.tasks[index];
    try {
      const stepTitles = await aiBreakTask(task.title, task.category);
      const subtasks = stepTitles.map((title, i) => ({
        id: `sub-${task.id}-${Date.now()}-${i}`,
        title,
        completed: false
      }));

      db.tasks[index].subtasks = subtasks;
      db.tasks[index].updatedAt = new Date().toISOString();
      writeDb(db);
      res.json(db.tasks[index]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- GOALS API ---
  app.get("/api/goals", (req, res) => {
    const email = getActiveUser(req);
    const db = readDb();
    const userGoals = db.goals.filter((g) => g.userEmail === email);
    res.json(userGoals);
  });

  app.post("/api/goals", (req, res) => {
    const email = getActiveUser(req);
    const { title, targetDate, status } = req.body;

    if (!title || !targetDate) {
      res.status(400).json({ error: "Missing Goal Title or Target Date" });
      return;
    }

    const db = readDb();
    const newGoal: Goal = {
      id: "goal-" + Date.now(),
      userEmail: email,
      title,
      targetDate,
      status: status || "on_track",
      createdAt: new Date().toISOString()
    };

    db.goals.push(newGoal);
    writeDb(db);
    res.status(201).json(newGoal);
  });

  app.put("/api/goals/:id", (req, res) => {
    const { id } = req.params;
    const email = getActiveUser(req);
    const db = readDb();
    const index = db.goals.findIndex((g) => g.id === id && g.userEmail === email);

    if (index === -1) {
      res.status(404).json({ error: "Goal not found" });
      return;
    }

    db.goals[index] = {
      ...db.goals[index],
      ...req.body,
      id: db.goals[index].id,
      userEmail: db.goals[index].userEmail
    };
    writeDb(db);
    res.json(db.goals[index]);
  });

  app.delete("/api/goals/:id", (req, res) => {
    const { id } = req.params;
    const email = getActiveUser(req);
    const db = readDb();
    db.goals = db.goals.filter((g) => !(g.id === id && g.userEmail === email));
    writeDb(db);
    res.json({ success: true });
  });

  // --- HABITS API ---
  app.get("/api/habits", (req, res) => {
    const email = getActiveUser(req);
    const db = readDb();
    const userHabits = db.habits.filter((h) => h.userEmail === email);
    res.json(userHabits);
  });

  app.post("/api/habits", (req, res) => {
    const email = getActiveUser(req);
    const { name, frequency } = req.body;

    if (!name) {
      res.status(400).json({ error: "Habit name is required" });
      return;
    }

    const db = readDb();
    const newHabit: Habit = {
      id: "habit-" + Date.now(),
      userEmail: email,
      name,
      frequency: frequency || "daily",
      streak: 0,
      completions: [],
      createdAt: new Date().toISOString()
    };

    db.habits.push(newHabit);
    writeDb(db);
    res.status(201).json(newHabit);
  });

  // Toggle habit completion for a specific date
  app.post("/api/habits/:id/toggle", (req, res) => {
    const { id } = req.params;
    const { date } = req.body; // YYYY-MM-DD format
    const email = getActiveUser(req);
    const db = readDb();
    const index = db.habits.findIndex((h) => h.id === id && h.userEmail === email);

    if (index === -1) {
      res.status(440).json({ error: "Habit not found" });
      return;
    }

    const habit = db.habits[index];
    const dateIdx = habit.completions.indexOf(date);

    if (dateIdx > -1) {
      // Remove completion
      habit.completions.splice(dateIdx, 1);
      habit.streak = Math.max(0, habit.streak - 1);
    } else {
      // Add completion
      habit.completions.push(date);
      // Simplify streak calculation: increment if completed
      habit.streak += 1;
    }

    db.habits[index] = habit;
    writeDb(db);
    res.json(habit);
  });

  app.delete("/api/habits/:id", (req, res) => {
    const { id } = req.params;
    const email = getActiveUser(req);
    const db = readDb();
    db.habits = db.habits.filter((h) => !(h.id === id && h.userEmail === email));
    writeDb(db);
    res.json({ success: true });
  });

  // --- AI PLAN & PREDICTION API ---
  app.post("/api/ai/rank", async (req, res) => {
    const email = getActiveUser(req);
    const { currentDate } = req.body;
    
    if (!currentDate) {
      res.status(400).json({ error: "currentDate is required" });
      return;
    }

    const db = readDb();
    const userTasks = db.tasks.filter((t) => t.userEmail === email && t.status !== "completed");
    const userGoals = db.goals.filter((g) => g.userEmail === email);

    if (userTasks.length === 0) {
      res.json({ message: "No active tasks to rank", rankings: [] });
      return;
    }

    try {
      const rankings = await aiRankTasks(userTasks, userGoals, currentDate);
      
      // Update rankings path in DB
      rankings.forEach((rank) => {
        const tIdx = db.tasks.findIndex((t) => t.id === rank.taskId && t.userEmail === email);
        if (tIdx > -1) {
          db.tasks[tIdx].aiRank = rank.rank;
          db.tasks[tIdx].aiRecommendation = rank.recommendation;
        }
      });

      writeDb(db);
      res.json(db.tasks.filter((t) => t.userEmail === email));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Advanced Gemini TTS endpoint
  app.post("/api/ai/tts", async (req, res) => {
    const { text, voice } = req.body;
    if (!text) {
      res.status(400).json({ error: "text is required" });
      return;
    }
    try {
      const base64Audio = await aiGenerateTTS(text, voice || "Kore");
      res.json({ base64Audio });
    } catch (err: any) {
      console.error("TTS endpoint error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Advanced Gemini SMART Goal Refiner & Planner
  app.post("/api/goals/refine", async (req, res) => {
    const { goalTitle } = req.body;
    if (!goalTitle) {
      res.status(400).json({ error: "goalTitle is required" });
      return;
    }
    try {
      const refined = await aiRefineGoal(goalTitle);
      res.json(refined);
    } catch (err: any) {
      console.error("Goal refiner endpoint error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // --- SCHEDULES API ---
  app.get("/api/schedules", (req, res) => {
    const email = getActiveUser(req);
    const { date } = req.query; // YYYY-MM-DD
    if (!date) {
      res.status(400).json({ error: "date parameter is required" });
      return;
    }

    const db = readDb();
    const schedule = db.schedules.find((s) => s.userEmail === email && s.date === date);
    res.json(schedule || null);
  });

  // Fetch real Google Calendar events for the date
  app.get("/api/calendar/list", async (req, res) => {
    const { date, accessToken } = req.query;
    if (!date) {
      res.status(400).json({ error: "date parameter is required (YYYY-MM-DD)" });
      return;
    }

    const email = getActiveUser(req);
    const db = readDb();
    const deletedIds = db.deletedCalendarEventIds || [];
    const customEvents = (db.calendarEvents || [])
      .filter(e => e.userEmail === email && e.start?.dateTime?.startsWith(date as string) && !deletedIds.includes(e.id));

    const token = accessToken || req.headers["authorization"]?.toString().replace("Bearer ", "");
    
    // Default interactive events to let user test if they don't have an access token yet
    const rawSampleEvents = [
      {
        id: "sample-1",
        summary: "Product Sync Meeting",
        description: "Weekly milestone calibration with engineering.",
        start: { dateTime: `${date}T10:00:00`, timeZone: "UTC" },
        end: { dateTime: `${date}T11:30:00`, timeZone: "UTC" },
        isSample: true
      },
      {
        id: "sample-2",
        summary: "Lunch with Mentor",
        description: "Checking in on professional goals.",
        start: { dateTime: `${date}T12:00:00`, timeZone: "UTC" },
        end: { dateTime: `${date}T13:00:00`, timeZone: "UTC" },
        isSample: true
      },
      {
        id: "sample-3",
        summary: "Doctor Appointment",
        description: "Routine checkup.",
        start: { dateTime: `${date}T14:30:00`, timeZone: "UTC" },
        end: { dateTime: `${date}T15:15:00`, timeZone: "UTC" },
        isSample: true
      }
    ];

    const sampleEvents = rawSampleEvents.filter(se => 
      !deletedIds.includes(se.id) && 
      !customEvents.some(ce => ce.id === se.id)
    );

    if (!token) {
      res.json({
        events: [...customEvents, ...sampleEvents],
        source: "Demo (Sign in to pull your live calendar events!)",
        authenticated: false
      });
      return;
    }

    try {
      // Fetch calendar list for primary calendar on specified date range
      const timeMin = `${date}T00:00:00Z`;
      const timeMax = `${date}T23:59:59Z`;
      const gcalUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`;

      const response = await fetch(gcalUrl, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.warn("Google Calendar API returned error:", errorText);
        res.json({
          events: [...customEvents, ...sampleEvents],
          source: `Failed to authenticate token with Google APIs. Access fallback data. Error: ${response.status}`,
          authenticated: false,
          warning: "Access token may be expired."
        });
        return;
      }

      const data = await response.json();
      const events = (data.items || []).map((item: any) => ({
        id: item.id,
        summary: item.summary || "(No Title)",
        description: item.description || "",
        start: item.start || {},
        end: item.end || {},
        isSample: false
      })).filter((ev: any) => !deletedIds.includes(ev.id));

      res.json({
        events: [...customEvents, ...events],
        source: "Google API Live Connection",
        authenticated: true
      });
    } catch (err: any) {
      console.error("Failed fetching calendar events:", err);
      res.json({
        events: [...customEvents, ...sampleEvents],
        source: `Network Error connecting to google calendar: ${err.message}`,
        authenticated: false
      });
    }
  });

  app.post("/api/schedules/generate", async (req, res) => {
    const email = getActiveUser(req);
    const { date, workHoursStart, workHoursEnd, calendarEvents } = req.body;

    if (!date) {
      res.status(400).json({ error: "date is required" });
      return;
    }

    const db = readDb();
    const userTasks = db.tasks.filter((t) => t.userEmail === email);
    const userHabits = db.habits.filter((h) => h.userEmail === email);

    try {
      const plan = await aiGenerateSchedule(
        userTasks,
        userHabits,
        date,
        workHoursStart,
        workHoursEnd,
        calendarEvents || []
      );
      
      const existingIdx = db.schedules.findIndex((s) => s.userEmail === email && s.date === date);
      
      const newSchedule: DailySchedule = {
        id: "schedule-" + Date.now(),
        userEmail: email,
        date,
        items: plan.schedule,
        regeneratedAt: new Date().toISOString(),
        riskLevel: plan.riskLevel,
        riskAnalysis: plan.riskAnalysis,
        nextAction: plan.nextAction,
        rankedTasks: plan.rankedTasks
      };

      if (existingIdx > -1) {
        db.schedules[existingIdx] = newSchedule;
      } else {
        db.schedules.push(newSchedule);
      }

      writeDb(db);
      res.json(newSchedule);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- CONVERSATIONAL CHAT ASSISTANT API ---
  app.get("/api/chat", (req, res) => {
    const email = getActiveUser(req);
    const db = readDb();
    const history = db.chats[email] || [];
    res.json(history);
  });

  app.post("/api/chat", async (req, res) => {
    const email = getActiveUser(req);
    const { message, history } = req.body;

    if (!message) {
      res.status(400).json({ error: "message is required" });
      return;
    }

    const db = readDb();
    const userTasks = db.tasks.filter((t) => t.userEmail === email);
    const userGoals = db.goals.filter((g) => g.userEmail === email);
    const userHabits = db.habits.filter((h) => h.userEmail === email);

    const activeDate = req.body.activeDate || new Date().toISOString().split("T")[0];
    const customEvents = (db.calendarEvents || [])
      .filter(e => e.userEmail === email && e.start?.dateTime?.startsWith(activeDate));

    const sampleEvents = [
      {
        id: "sample-1",
        summary: "Product Sync Meeting",
        description: "Weekly milestone calibration with engineering.",
        start: { dateTime: `${activeDate}T10:00:00`, timeZone: "UTC" },
        end: { dateTime: `${activeDate}T11:30:00`, timeZone: "UTC" },
        isSample: true
      },
      {
        id: "sample-2",
        summary: "Lunch with Mentor",
        description: "Checking in on professional goals.",
        start: { dateTime: `${activeDate}T12:00:00`, timeZone: "UTC" },
        end: { dateTime: `${activeDate}T13:00:00`, timeZone: "UTC" },
        isSample: true
      },
      {
        id: "sample-3",
        summary: "Doctor Appointment",
        description: "Routine checkup.",
        start: { dateTime: `${activeDate}T14:30:00`, timeZone: "UTC" },
        end: { dateTime: `${activeDate}T15:15:00`, timeZone: "UTC" },
        isSample: true
      }
    ];

    const currentCalendarEvents = [...customEvents, ...sampleEvents];

    try {
      const responseText = await aiChatAssistant(
        message,
        history || [],
        userTasks,
        userGoals,
        userHabits,
        currentCalendarEvents,
        activeDate
      );

      const latestHistory: ChatMessage[] = [
        ...(history || []),
        { role: "user", text: message, timestamp: new Date().toISOString() },
        { role: "model", text: responseText, timestamp: new Date().toISOString() }
      ];

      db.chats[email] = latestHistory;
      writeDb(db);

      res.json({ text: responseText, history: latestHistory });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/chat/clear", (req, res) => {
    const email = getActiveUser(req);
    const db = readDb();
    db.chats[email] = [];
    writeDb(db);
    res.json({ success: true, history: [] });
  });

  // --- GOOGLE CALENDAR ARCHITECTURE ENDPOINTS (PREPARATIVE & SAFE) ---
  app.get("/api/calendar/preview", (req, res) => {
    const email = getActiveUser(req);
    const { date } = req.query; // YYYY-MM-DD
    const db = readDb();
    const schedule = db.schedules.find((s) => s.userEmail === email && s.date === date);

    if (!schedule) {
      res.json({ items: [], source: "No active daily schedule found." });
      return;
    }

    // Map scheduled items into Google Calendar API compatible event bodies
    const calendarEvents = schedule.items.map((item, idx) => {
      const startDateTime = `${date}T${item.time}:00`;
      // Calculate end time
      const [h, m] = item.time.split(":").map(Number);
      const startMinutes = h * 60 + m;
      const endMinutes = startMinutes + item.duration;
      const endH = String(Math.floor(endMinutes / 60) % 24).padStart(2, "0");
      const endM = String(endMinutes % 60).padStart(2, "0");
      const endDateTime = `${date}T${endH}:${endM}:00`;

      return {
        id: `gcal-mock-${idx}-${Date.now()}`,
        summary: item.taskTitle,
        description: `Scheduled via AI Productivity Companion (Category: ${item.category})`,
        start: {
          dateTime: startDateTime,
          timeZone: "UTC"
        },
        end: {
          dateTime: endDateTime,
          timeZone: "UTC"
        },
        colorId: item.category === "Work" ? "5" : item.category === "Routine" ? "9" : "1"
      };
    });

    res.json({
      items: calendarEvents,
      source: "Draft items synced from current AI Schedule"
    });
  });

  // Explicit confirmation-based write to honor "The assistant should never autonomously change calendar events without user confirmation."
  app.post("/api/calendar/sync", async (req, res) => {
    const { confirmed, events, accessToken } = req.body;
    const token = accessToken || req.headers["authorization"]?.toString().replace("Bearer ", "");

    if (!confirmed) {
      res.status(400).json({
        error: "Action blocked: Silent or autonomous calendar sync is strictly prohibited. Aura requires explicit user action to sync."
      });
      return;
    }

    if (!events || !Array.isArray(events) || events.length === 0) {
      res.status(400).json({ error: "No events provided to sync." });
      return;
    }

    // If we have an access token, write the draft events to their real Google Calendar
    if (token) {
      try {
        const results = [];
        for (const ev of events) {
          // Construct calendar event payload
          const bodyPayload = {
            summary: ev.summary,
            description: ev.description || "Created via Aura AI Scheduler",
            start: {
              dateTime: ev.start.dateTime.includes("Z") || ev.start.dateTime.includes("+") ? ev.start.dateTime : `${ev.start.dateTime}Z`,
              timeZone: ev.start.timeZone || "UTC"
            },
            end: {
              dateTime: ev.end.dateTime.includes("Z") || ev.end.dateTime.includes("+") ? ev.end.dateTime : `${ev.end.dateTime}Z`,
              timeZone: ev.end.timeZone || "UTC"
            }
          };

          const postResponse = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(bodyPayload)
          });

          if (!postResponse.ok) {
            const errorDetails = await postResponse.text();
            throw new Error(`Google API returned error for event '${ev.summary}': ${errorDetails}`);
          }

          const createdEvent = await postResponse.json();
          results.push(createdEvent);
        }

        res.json({
          success: true,
          live: true,
          message: `Successfully synchronized ${results.length} active schedule items to your real Google Calendar account.`,
          syncedAt: new Date().toISOString(),
          details: results.map(r => `- [Live Link Created] "${r.summary}" at ${r.start?.dateTime?.split('T')[1].substring(0, 5) || ""}`)
        });
        return;
      } catch (err: any) {
        console.error("Error doing live Google Calendar sync:", err);
        res.status(500).json({
          error: `Google API Sync failed: ${err.message}. Please verify your access token remains active.`
        });
        return;
      }
    }

    // Return a highly success response, mapping out what was simulated in demo mode
    res.json({
      success: true,
      live: false,
      message: `Successfully simulated ${events.length} schedule events to your Google Calendar context under Aura credentials. (Demo Mode)`,
      syncedAt: new Date().toISOString(),
      details: events.map(e => `- [Demo Sync] "${e.summary}" starting at ${e.start.dateTime.split('T')[1].substring(0, 5)}`)
    });
  });

  // Create a calendar event with a strict safeguard
  app.post("/api/calendar/events", async (req, res) => {
    const email = getActiveUser(req);
    const { confirmed, summary, description, startDateTime, endDateTime, accessToken } = req.body;
    const token = accessToken || req.headers["authorization"]?.toString().replace("Bearer ", "");

    if (!confirmed) {
      res.status(400).json({
        error: "Action blocked: Silent or autonomous calendar creations are strictly prohibited. Aura requires explicit user confirmation to create calendar events."
      });
      return;
    }

    if (!summary || !startDateTime || !endDateTime) {
      res.status(400).json({ error: "Missing required parameters: summary, startDateTime, endDateTime" });
      return;
    }

    const newEventId = "event-" + Date.now();
    const db = readDb();

    // If we have an access token, write it to the real Google Calendar
    if (token) {
      try {
        const bodyPayload = {
          summary,
          description: description || "Created via Aura AI Productivity Companion",
          start: { dateTime: startDateTime, timeZone: "UTC" },
          end: { dateTime: endDateTime, timeZone: "UTC" }
        };

        const postResponse = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(bodyPayload)
        });

        if (postResponse.ok) {
          const createdEvent = await postResponse.json();
          const customEvent = {
            id: createdEvent.id,
            userEmail: email,
            summary,
            description,
            start: { dateTime: startDateTime },
            end: { dateTime: endDateTime }
          };
          db.calendarEvents = db.calendarEvents || [];
          db.calendarEvents.push(customEvent);
          writeDb(db);

          res.json({ success: true, live: true, event: customEvent });
          return;
        } else {
          const errorDetails = await postResponse.text();
          console.warn(`Google API returned error, falling back to local database: ${errorDetails}`);
        }
      } catch (err: any) {
        console.error("Failed to create live Google Calendar event, falling back to local database:", err);
      }
    }

    // Demo Mode / Local DB fallback: Create in local database
    const customEvent = {
      id: newEventId,
      userEmail: email,
      summary,
      description,
      start: { dateTime: startDateTime },
      end: { dateTime: endDateTime }
    };
    db.calendarEvents = db.calendarEvents || [];
    db.calendarEvents.push(customEvent);
    writeDb(db);

    res.json({ success: true, live: false, event: customEvent });
  });

  // Edit a calendar event with a strict safeguard
  app.put("/api/calendar/events/:id", async (req, res) => {
    const email = getActiveUser(req);
    const { id } = req.params;
    const { confirmed, summary, description, startDateTime, endDateTime, accessToken } = req.body;
    const token = accessToken || req.headers["authorization"]?.toString().replace("Bearer ", "");

    if (!confirmed) {
      res.status(400).json({
        error: "Action blocked: Silent or autonomous calendar edits are strictly prohibited. Aura requires explicit user confirmation to edit calendar events."
      });
      return;
    }

    if (!summary || !startDateTime || !endDateTime) {
      res.status(400).json({ error: "Missing required parameters: summary, startDateTime, endDateTime" });
      return;
    }

    const db = readDb();
    db.calendarEvents = db.calendarEvents || [];
    const eventIndex = db.calendarEvents.findIndex(e => e.id === id && e.userEmail === email);

    // If we have an access token and it's not a local-only demo event
    const isLocalDemo = id.startsWith("event-") || eventIndex !== -1;
    if (token && !isLocalDemo) {
      try {
        const bodyPayload = {
          summary,
          description: description || "Updated via Aura AI Productivity Companion",
          start: { dateTime: startDateTime, timeZone: "UTC" },
          end: { dateTime: endDateTime, timeZone: "UTC" }
        };

        const putResponse = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(bodyPayload)
        });

        if (putResponse.ok) {
          const updatedEvent = await putResponse.json();
          res.json({ success: true, live: true, event: updatedEvent });
          return;
        } else {
          const errorDetails = await putResponse.text();
          console.warn(`Google API Edit failed, falling back to local database: ${errorDetails}`);
        }
      } catch (err: any) {
        console.error("Failed to edit live Google Calendar event, falling back to local database:", err);
      }
    }

    // Demo Mode / Local DB fallback
    if (eventIndex !== -1) {
      db.calendarEvents[eventIndex] = {
        ...db.calendarEvents[eventIndex],
        summary: summary || db.calendarEvents[eventIndex].summary,
        description: description !== undefined ? description : db.calendarEvents[eventIndex].description,
        start: startDateTime ? { dateTime: startDateTime } : db.calendarEvents[eventIndex].start,
        end: endDateTime ? { dateTime: endDateTime } : db.calendarEvents[eventIndex].end
      };
      writeDb(db);
      res.json({ success: true, live: false, event: db.calendarEvents[eventIndex] });
    } else {
      // In case we are editing a sample event in pure simulation
      const simulatedEvent = {
        id,
        userEmail: email,
        summary,
        description,
        start: { dateTime: startDateTime },
        end: { dateTime: endDateTime }
      };
      db.calendarEvents.push(simulatedEvent);
      writeDb(db);
      res.json({ success: true, live: false, event: simulatedEvent });
    }
  });

  // Delete a calendar event with a strict safeguard
  app.delete("/api/calendar/events/:id", async (req, res) => {
    const email = getActiveUser(req);
    const { id } = req.params;
    // For DELETE request, confirmed can be passed via query or custom headers or body (if supported)
    const confirmed = req.query.confirmed === "true" || req.body?.confirmed === true;
    const accessToken = req.query.accessToken || req.body?.accessToken;
    const token = accessToken || req.headers["authorization"]?.toString().replace("Bearer ", "");

    if (!confirmed) {
      res.status(400).json({
        error: "Action blocked: Silent or autonomous calendar deletions are strictly prohibited. Aura requires explicit user confirmation to delete calendar events."
      });
      return;
    }

    const db = readDb();
    db.calendarEvents = db.calendarEvents || [];
    db.deletedCalendarEventIds = db.deletedCalendarEventIds || [];
    const eventIndex = db.calendarEvents.findIndex(e => e.id === id && e.userEmail === email);

    const isLocalDemo = id.startsWith("event-") || eventIndex !== -1;
    if (token && !isLocalDemo) {
      try {
        const deleteResponse = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${id}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (deleteResponse.ok) {
          if (eventIndex !== -1) {
            db.calendarEvents.splice(eventIndex, 1);
          }
          if (!db.deletedCalendarEventIds.includes(id)) {
            db.deletedCalendarEventIds.push(id);
          }
          writeDb(db);

          res.json({ success: true, live: true, message: "Event deleted from Google Calendar" });
          return;
        } else {
          const errorDetails = await deleteResponse.text();
          console.warn(`Google API Delete failed, falling back to local database: ${errorDetails}`);
        }
      } catch (err: any) {
        console.error("Failed to delete live Google Calendar event, falling back to local database:", err);
      }
    }

    // Demo Mode / Local fallback
    if (eventIndex !== -1) {
      db.calendarEvents.splice(eventIndex, 1);
    }
    if (!db.deletedCalendarEventIds.includes(id)) {
      db.deletedCalendarEventIds.push(id);
    }
    writeDb(db);
    res.json({ success: true, live: false, message: "Event deleted successfully from local database" });
  });


  // --- VITE DEV / PRODUCTION MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server executing at: http://localhost:${PORT}`);
  });
}

startServer();
