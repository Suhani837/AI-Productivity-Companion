import * as React from "react";
import { useState, useEffect, useRef } from "react";
import {
  HashRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";
import {
  CheckCircle,
  Circle,
  Clock,
  AlertTriangle,
  Sparkles,
  Plus,
  Trash2,
  Brain,
  Calendar,
  Check,
  Flame,
  User,
  LogOut,
  Send,
  Activity,
  X,
  Lock,
  ChevronRight,
  TrendingUp,
  RefreshCw,
  MessageSquare,
  Minimize2,
  LayoutGrid,
  CalendarDays,
  Compass,
  Mic,
  MicOff,
  Edit2,
  Bell,
  Mail,
  Key,
  ArrowLeft,
  Sparkles as SparklesIcon,
  Volume2,
  VolumeX
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import Navigation from "./components/Navigation";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import AIPlanner from "./pages/AIPlanner";
import CalendarPage from "./pages/Calendar";
import GoalsHabits from "./pages/GoalsHabits";
import Settings from "./pages/Settings";
import GuidedTour from "./components/GuidedTour";

interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

interface Task {
  id: string;
  userEmail: string;
  title: string;
  deadline: string;
  duration: number;
  importance: "low" | "medium" | "high";
  category: string;
  status: "todo" | "in_progress" | "completed";
  subtasks: Subtask[];
  createdAt: string;
  updatedAt: string;
  aiRank?: number;
  aiRecommendation?: string;
}

interface Goal {
  id: string;
  userEmail: string;
  title: string;
  targetDate: string;
  status: "on_track" | "completed" | "at_risk";
}

interface Habit {
  id: string;
  userEmail: string;
  name: string;
  frequency: "daily" | "weekly";
  streak: number;
  completions: string[];
}

interface ScheduleItem {
  time: string;
  taskTitle: string;
  duration: number;
  category: string;
}

interface AIRankedTask {
  taskId: string;
  title: string;
  rank: number;
  urgencyReason: string;
}

interface DailySchedule {
  id: string;
  userEmail: string;
  date: string;
  items: ScheduleItem[];
  regeneratedAt: string;
  riskLevel?: string;
  riskAnalysis?: string;
  nextAction?: string;
  rankedTasks?: AIRankedTask[];
}

interface ChatMessage {
  role: "user" | "model";
  text: string;
  timestamp: string;
}

interface ProposedCalendarAction {
  action: "CREATE" | "EDIT" | "DELETE";
  eventId?: string;
  summary?: string;
  description?: string;
  startDateTime?: string;
  endDateTime?: string;
}

function parseProposedAction(text: string): { cleanText: string; proposedAction: ProposedCalendarAction | null } {
  const regex = /\[PROPOSED_CALENDAR_ACTION:\s*(CREATE|EDIT|DELETE)\s*\|([^\]]+)\]/;
  const match = text.match(regex);
  if (!match) {
    return { cleanText: text, proposedAction: null };
  }

  const action = match[1] as "CREATE" | "EDIT" | "DELETE";
  const paramsStr = match[2];
  const params: Record<string, string> = {};

  paramsStr.split("|").forEach(part => {
    const splitIndex = part.indexOf(":");
    if (splitIndex !== -1) {
      const key = part.substring(0, splitIndex).trim();
      const val = part.substring(splitIndex + 1).trim();
      params[key] = val;
    }
  });

  const proposedAction: ProposedCalendarAction = {
    action,
    eventId: params.eventId,
    summary: params.summary,
    description: params.description,
    startDateTime: params.startDateTime,
    endDateTime: params.endDateTime
  };

  const cleanText = text.replace(regex, "").trim();
  return { cleanText, proposedAction };
}

function getInitials(name: string): string {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "";
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getTodayDateString(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function App() {
  const DEFAULT_USER = "kucchalsuhani1027@gmail.com";
  const [activeDate, setActiveDate] = useState(() => getTodayDateString()); // set current system date for focus
  
  // App state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [schedule, setSchedule] = useState<DailySchedule | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [userProfile, setUserProfile] = useState<{ email: string; name: string; picture: string } | null>(null);
  
  // UI States
  const [activeTab, setActiveTab] = useState("all");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [customEmail, setCustomEmail] = useState("");
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register" | "demo" | "forgot" | "verify" | "reset">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authError, setAuthError] = useState("");
  const [authResetCode, setAuthResetCode] = useState("");
  const [authNewPassword, setAuthNewPassword] = useState("");
  const [simulatedEmailBanner, setSimulatedEmailBanner] = useState("");
  const [authSuccessMessage, setAuthSuccessMessage] = useState("");
  const [isOptimizingPlan, setIsOptimizingPlan] = useState(false);
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isBreakingTask, setIsBreakingTask] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [playingMessageIndex, setPlayingMessageIndex] = useState<number | null>(null);
  const [loadingSpeechIndex, setLoadingSpeechIndex] = useState<number | null>(null);
  const [auraVoice, setAuraVoice] = useState("Kore");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  
  // Custom sync states
  const [calendarPreviewEvents, setCalendarPreviewEvents] = useState<any[]>([]);
  const [isCalendarPreviewOpen, setIsCalendarPreviewOpen] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState("");
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [actionExecutionStates, setActionExecutionStates] = useState<Record<number, "idle" | "submitting" | "success" | "error">>({});
  const [actionErrors, setActionErrors] = useState<Record<number, string>>({});
  
  // Overdue notification states
  const [dismissedOverdueTaskIds, setDismissedOverdueTaskIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("aura_dismissed_overdue_tasks");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const handleDismissOverdue = (taskId: string) => {
    const updated = [...dismissedOverdueTaskIds, taskId];
    setDismissedOverdueTaskIds(updated);
    try {
      localStorage.setItem("aura_dismissed_overdue_tasks", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const handleDirectCompleteTask = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({ status: "completed" })
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
        // Also automatically dismiss notification if completed
        handleDismissOverdue(id);
      }
    } catch (err) {
      console.error(err);
    }
  };
  
  // Manual calendar event form states
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [calendarModalMode, setCalendarModalMode] = useState<"create" | "edit">("create");
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [calendarFormSummary, setCalendarFormSummary] = useState("");
  const [calendarFormStart, setCalendarFormStart] = useState("");
  const [calendarFormEnd, setCalendarFormEnd] = useState("");
  const [calendarFormDesc, setCalendarFormDesc] = useState("");
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Custom confirmation modal state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {}
  });

  // Live Google Calendar states
  const [googleToken, setGoogleToken] = useState<string | null>(() => {
    return localStorage.getItem("gcal_access_token") || null;
  });
  const [googleCalendarEvents, setGoogleCalendarEvents] = useState<any[]>([]);
  const [calendarSource, setCalendarSource] = useState("Demo (Sign in to pull live calendar slots!)");
  const [isCalendarConnected, setIsCalendarConnected] = useState(false);
  const [isFetchingCalendar, setIsFetchingCalendar] = useState(false);
  const [manualTokenInput, setManualTokenInput] = useState("");

  // Forms
  const [taskForm, setTaskForm] = useState({
    title: "",
    deadline: getTodayDateString(),
    duration: 30,
    importance: "medium" as "low" | "medium" | "high",
    category: "Work",
    status: "todo" as "todo" | "in_progress" | "completed"
  });
  
  const [goalForm, setGoalForm] = useState({
    title: "",
    targetDate: getTodayDateString(7),
    status: "on_track" as "on_track" | "completed" | "at_risk"
  });

  const [habitForm, setHabitForm] = useState({
    name: "",
    frequency: "daily" as "daily" | "weekly"
  });

  const [workHours, setWorkHours] = useState({
    start: "09:00",
    end: "17:00"
  });

  const chatBottomRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  // Handle clicking outside user dropdown to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Load User and App Data
  useEffect(() => {
    const savedEmail = localStorage.getItem("aura_user_email") || DEFAULT_USER;
    fetchUserProfile(savedEmail);
  }, []);

  useEffect(() => {
    if (userProfile) {
      fetchAppData();
    }
  }, [userProfile, activeDate]);

  useEffect(() => {
    if (userProfile) {
      const completed = localStorage.getItem(`aura_tour_completed_${userProfile.email.toLowerCase().trim()}`);
      if (completed !== "true") {
        setIsTourOpen(true);
      }
    }
  }, [userProfile]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory]);

  const fetchUserProfile = async (emailOverride?: string) => {
    try {
      const activeEmail = emailOverride || localStorage.getItem("aura_user_email") || DEFAULT_USER;
      const headers: HeadersInit = { "x-user-email": activeEmail };
      const res = await fetch("/api/auth/me", { headers });
      if (res.ok) {
        const data = await res.json();
        setUserProfile(data);
        localStorage.setItem("aura_user_email", data.email);
      }
    } catch (err) {
      console.error("Error retrieving user profile:", err);
    }
  };

  const fetchGoogleCalendarEvents = async (selectedToken = googleToken, selectedDate = activeDate) => {
    setIsFetchingCalendar(true);
    try {
      const headers: HeadersInit = { "x-user-email": userProfile?.email || DEFAULT_USER };
      if (selectedToken) {
        headers["Authorization"] = `Bearer ${selectedToken}`;
      }
      const res = await fetch(`/api/calendar/list?date=${selectedDate}${selectedToken ? `&accessToken=${encodeURIComponent(selectedToken)}` : ""}`, {
        headers
      });
      if (res.ok) {
        const data = await res.json();
        setGoogleCalendarEvents(data.events || []);
        setCalendarSource(data.source || "");
        setIsCalendarConnected(!!data.authenticated);
      }
    } catch (err) {
      console.error("Error fetching Google Calendar events:", err);
    } finally {
      setIsFetchingCalendar(false);
    }
  };

  const handleSaveManualToken = (token: string) => {
    const trimmed = token.trim();
    if (!trimmed) return;
    localStorage.setItem("gcal_access_token", trimmed);
    setGoogleToken(trimmed);
    setManualTokenInput("");
    fetchGoogleCalendarEvents(trimmed, activeDate);
  };

  const handleClearGoogleToken = () => {
    localStorage.removeItem("gcal_access_token");
    setGoogleToken(null);
    setIsCalendarConnected(false);
    // Reload calendar to sample fallback list
    fetchGoogleCalendarEvents(null, activeDate);
  };

  const fetchAppData = async () => {
    setIsLoadingTasks(true);
    const headers = { "x-user-email": userProfile?.email || DEFAULT_USER };
    
    try {
      // Parallel fetches for responsiveness
      const [tasksRes, goalsRes, habitsRes, scheduleRes, chatRes] = await Promise.all([
        fetch("/api/tasks", { headers }),
        fetch("/api/goals", { headers }),
        fetch("/api/habits", { headers }),
        fetch(`/api/schedules?date=${activeDate}`, { headers }),
        fetch("/api/chat", { headers })
      ]);

      if (tasksRes.ok) setTasks(await tasksRes.json());
      if (goalsRes.ok) setGoals(await goalsRes.json());
      if (habitsRes.ok) setHabits(await habitsRes.json());
      if (scheduleRes.ok) setSchedule(await scheduleRes.json());
      if (chatRes.ok) setChatHistory(await chatRes.json());
      
      // Also fetch live calendar slot lists
      await fetchGoogleCalendarEvents(googleToken, activeDate);
    } catch (err) {
      console.error("Error loading application states:", err);
    } finally {
      setIsLoadingTasks(false);
    }
  };

  // Re-fetch custom Google Calendar events when the token changes independently
  useEffect(() => {
    if (userProfile) {
      fetchGoogleCalendarEvents(googleToken, activeDate);
    }
  }, [googleToken]);

  const handleSelectUser = async (email: string) => {
    await fetchUserProfile(email);
    setIsAuthModalOpen(false);
  };

  const handleSignOut = () => {
    localStorage.removeItem("aura_user_email");
    setUserProfile(null);
    setTasks([]);
    setGoals([]);
    setHabits([]);
    setSchedule(null);
    setChatHistory([]);
    setIsAuthModalOpen(true);
  };

  const handleAuthLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!authEmail.trim() || !authPassword) {
      setAuthError("Email and password are required");
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail.trim(),
          password: authPassword
        })
      });

      if (res.ok) {
        const user = await res.json();
        setUserProfile(user);
        localStorage.setItem("aura_user_email", user.email);
        setIsAuthModalOpen(false);
        setAuthEmail("");
        setAuthPassword("");
        setAuthError("");
      } else {
        const errData = await res.json();
        setAuthError(errData.error || "Login failed");
      }
    } catch (err) {
      console.error(err);
      setAuthError("Server communication error");
    }
  };

  const handleAuthRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!authEmail.trim() || !authName.trim() || !authPassword) {
      setAuthError("All fields are required");
      return;
    }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail.trim(),
          name: authName.trim(),
          password: authPassword
        })
      });

      if (res.ok) {
        const user = await res.json();
        setUserProfile(user);
        localStorage.setItem("aura_user_email", user.email);
        setIsAuthModalOpen(false);
        setAuthEmail("");
        setAuthName("");
        setAuthPassword("");
        setAuthError("");
      } else {
        const errData = await res.json();
        setAuthError(errData.error || "Registration failed");
      }
    } catch (err) {
      console.error(err);
      setAuthError("Server communication error");
    }
  };

  const handleAuthForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSimulatedEmailBanner("");
    if (!authEmail.trim()) {
      setAuthError("Email address is required");
      return;
    }

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail.trim() })
      });

      const data = await res.json();
      if (res.ok) {
        setAuthTab("verify");
        if (data.simulatedCode) {
          setSimulatedEmailBanner(data.simulatedCode);
        }
        setAuthError("");
      } else {
        setAuthError(data.error || "Failed to process request");
      }
    } catch (err) {
      console.error(err);
      setAuthError("Server communication error");
    }
  };

  const handleAuthVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!authEmail.trim() || !authResetCode.trim()) {
      setAuthError("Email and code are required");
      return;
    }

    try {
      const res = await fetch("/api/auth/verify-reset-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail.trim(),
          code: authResetCode.trim()
        })
      });

      const data = await res.json();
      if (res.ok) {
        setAuthTab("reset");
        setAuthError("");
      } else {
        setAuthError(data.error || "Invalid code");
      }
    } catch (err) {
      console.error(err);
      setAuthError("Server communication error");
    }
  };

  const handleAuthResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!authEmail.trim() || !authResetCode.trim() || !authNewPassword) {
      setAuthError("All fields are required");
      return;
    }

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail.trim(),
          code: authResetCode.trim(),
          password: authNewPassword
        })
      });

      const data = await res.json();
      if (res.ok) {
        setAuthTab("login");
        setAuthSuccessMessage("Your password has been successfully updated! You can now log in.");
        setAuthResetCode("");
        setAuthNewPassword("");
        setSimulatedEmailBanner("");
        setAuthError("");
      } else {
        setAuthError(data.error || "Password reset failed");
      }
    } catch (err) {
      console.error(err);
      setAuthError("Server communication error");
    }
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError("");
    setAuthSuccessMessage("");
    setSimulatedEmailBanner("");
    setAuthResetCode("");
    setAuthNewPassword("");
    setAuthTab("login");
  };

  // --- TASK ACTIONS ---
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify(taskForm)
      });
      if (res.ok) {
        const newTask = await res.json();
        setTasks((prev) => [newTask, ...prev]);
        setTaskForm({
          title: "",
          deadline: activeDate,
          duration: 30,
          importance: "medium",
          category: "Work",
          status: "todo"
        });
      }
    } catch (err) {
      console.error("Failed creating task:", err);
    }
  };

  const handleUpdateTaskStatus = async (id: string, currentStatus: "todo" | "in_progress" | "completed") => {
    let nextStatus: "todo" | "in_progress" | "completed" = "todo";
    if (currentStatus === "todo") nextStatus = "in_progress";
    else if (currentStatus === "in_progress") nextStatus = "completed";

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
        headers: { "x-user-email": userProfile?.email || DEFAULT_USER }
      });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRescheduleTask = async (id: string, newDate: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({ deadline: newDate })
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      }
    } catch (err) {
      console.error("Reschedule task error:", err);
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string, currentCompleted: boolean) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const updatedSubtasks = task.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, completed: !currentCompleted } : st
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({ subtasks: updatedSubtasks })
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBreakTaskDown = async (id: string) => {
    setIsBreakingTask(id);
    try {
      const res = await fetch(`/api/tasks/${id}/breakdown`, {
        method: "POST",
        headers: { "x-user-email": userProfile?.email || DEFAULT_USER }
      });
      if (res.ok) {
        const updatedTask = await res.json();
        setTasks((prev) => prev.map((t) => (t.id === id ? updatedTask : t)));
      }
    } catch (err) {
      console.error("AI breakdown error:", err);
    } finally {
      setIsBreakingTask(null);
    }
  };

  // --- AI PLANNER OPTIMIZE (RANKINGS) ---
  const handleAIEngineRank = async () => {
    setIsOptimizingPlan(true);
    try {
      const res = await fetch("/api/ai/rank", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({ currentDate: activeDate })
      });
      if (res.ok) {
        const updatedTasks = await res.json();
        setTasks(updatedTasks);
      }
    } catch (err) {
      console.error("Priority rank error:", err);
    } finally {
      setIsOptimizingPlan(false);
    }
  };

  // --- GOAL ACTIONS ---
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalForm.title.trim()) return;

    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify(goalForm)
      });
      if (res.ok) {
        const newGoal = await res.json();
        setGoals((prev) => [...prev, newGoal]);
        setGoalForm({ title: "", targetDate: getTodayDateString(7), status: "on_track" });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    try {
      const res = await fetch(`/api/goals/${id}`, {
        method: "DELETE",
        headers: { "x-user-email": userProfile?.email || DEFAULT_USER }
      });
      if (res.ok) {
        setGoals((prev) => prev.filter((g) => g.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateGoalStatus = async (id: string, newStatus: "on_track" | "completed" | "at_risk") => {
    try {
      const res = await fetch(`/api/goals/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        const updated = await res.json();
        setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- HABIT ACTION ---
  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitForm.name.trim()) return;

    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify(habitForm)
      });
      if (res.ok) {
        const newHabit = await res.json();
        setHabits((prev) => [...prev, newHabit]);
        setHabitForm({ name: "", frequency: "daily" });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleHabit = async (id: string) => {
    try {
      const res = await fetch(`/api/habits/${id}/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({ date: activeDate })
      });
      if (res.ok) {
        const updatedHabit = await res.json();
        setHabits((prev) => prev.map((h) => (h.id === id ? updatedHabit : h)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteHabit = async (id: string) => {
    try {
      const res = await fetch(`/api/habits/${id}`, {
        method: "DELETE",
        headers: { "x-user-email": userProfile?.email || DEFAULT_USER }
      });
      if (res.ok) {
        setHabits((prev) => prev.filter((h) => h.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- SCHEDULE GENERATOR ---
  const handleAIGenerateSchedule = async () => {
    setIsGeneratingSchedule(true);
    try {
      const res = await fetch("/api/schedules/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({
          date: activeDate,
          workHoursStart: workHours.start,
          workHoursEnd: workHours.end,
          calendarEvents: googleCalendarEvents
        })
      });
      if (res.ok) {
        const newSchedule = await res.json();
        setSchedule(newSchedule);
      }
    } catch (err) {
      console.error("AI Scheduling Error:", err);
    } finally {
      setIsGeneratingSchedule(false);
    }
  };

  // --- CALENDAR INTEGRATION ACTION ---
  const handleOpenCalendarPreview = async () => {
    try {
      const res = await fetch(`/api/calendar/preview?date=${activeDate}`, {
        headers: { "x-user-email": userProfile?.email || DEFAULT_USER }
      });
      if (res.ok) {
        const data = await res.json();
        setCalendarPreviewEvents(data.items);
        setIsCalendarPreviewOpen(true);
        setSyncStatusMsg("");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSyncToGoogleCalendar = async () => {
    const confirmSync = window.confirm(
      "AURA ASSISTANT SECURITY POLICY:\nThis action will synchronize Aura's scheduled calendar block to your Google account details. Would you like to proceed?"
    );
    if (!confirmSync) return;

    setIsSyncingCalendar(true);
    try {
      const res = await fetch("/api/calendar/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({
          confirmed: true,
          events: calendarPreviewEvents,
          accessToken: googleToken
        })
      });
      
      const result = await res.json();
      if (res.ok) {
        setSyncStatusMsg("✓ Calendar Synced successfully with explicit User Confirmation! Realized event logs mapped below.");
      } else {
        setSyncStatusMsg(`Failed: ${result.error}`);
      }
    } catch (err: any) {
      setSyncStatusMsg(`Error mapping integration: ${err.message}`);
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  // --- CONFIRMATION-GUARDED CALENDAR ACTIONS ---
  const handleConfirmCalendarAction = async (index: number, proposed: any) => {
    setActionExecutionStates(p => ({ ...p, [index]: "submitting" }));
    setActionErrors(p => ({ ...p, [index]: "" }));

    try {
      let url = "/api/calendar/events";
      let method = "POST";
      let body: any = {
        confirmed: true,
        accessToken: googleToken
      };

      if (proposed.action === "CREATE") {
        body.summary = proposed.summary;
        body.description = proposed.description;
        body.startDateTime = proposed.startDateTime;
        body.endDateTime = proposed.endDateTime;
      } else if (proposed.action === "EDIT") {
        url = `/api/calendar/events/${proposed.eventId}`;
        method = "PUT";
        body.summary = proposed.summary;
        body.description = proposed.description;
        body.startDateTime = proposed.startDateTime;
        body.endDateTime = proposed.endDateTime;
      } else if (proposed.action === "DELETE") {
        url = `/api/calendar/events/${proposed.eventId}?confirmed=true${googleToken ? `&accessToken=${encodeURIComponent(googleToken)}` : ""}`;
        method = "DELETE";
      }

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: method !== "DELETE" ? JSON.stringify(body) : undefined
      });

      const data = await res.json();
      if (res.ok) {
        setActionExecutionStates(p => ({ ...p, [index]: "success" }));
        fetchGoogleCalendarEvents();
      } else {
        setActionExecutionStates(p => ({ ...p, [index]: "error" }));
        setActionErrors(p => ({ ...p, [index]: data.error || "Failed to execute action." }));
      }
    } catch (err: any) {
      setActionExecutionStates(p => ({ ...p, [index]: "error" }));
      setActionErrors(p => ({ ...p, [index]: err.message || "Network error." }));
    }
  };

  // Dashboard manual creation & editing confirmation handlers
  const executeSaveCalendarEvent = async () => {
    setCalendarError(null);
    try {
      let url = "/api/calendar/events";
      let method = "POST";
      const body: any = {
        confirmed: true,
        summary: calendarFormSummary,
        description: calendarFormDesc,
        startDateTime: `${activeDate}T${calendarFormStart}:00`,
        endDateTime: `${activeDate}T${calendarFormEnd}:00`,
        accessToken: googleToken
      };

      if (calendarModalMode === "edit" && editingEventId) {
        url = `/api/calendar/events/${editingEventId}`;
        method = "PUT";
      }

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        setIsCalendarModalOpen(false);
        fetchGoogleCalendarEvents();
        // Clear form
        setCalendarFormSummary("");
        setCalendarFormStart("");
        setCalendarFormEnd("");
        setCalendarFormDesc("");
      } else {
        const data = await res.json();
        setCalendarError(`Failed: ${data.error || "Unknown server error"}`);
      }
    } catch (err: any) {
      setCalendarError(`Error: ${err.message || "Network request failed"}`);
    }
  };

  const handleSaveCalendarEventForm = (e: React.FormEvent) => {
    e.preventDefault();
    setCalendarError(null);
    
    const confirmMsg = calendarModalMode === "create" 
      ? "Are you sure you want to authorize creating this calendar event?"
      : "Are you sure you want to authorize editing this calendar event?";
    
    setConfirmDialog({
      isOpen: true,
      title: "🔒 SECURITY SAFEGUARD REQUIRED",
      message: confirmMsg,
      onConfirm: executeSaveCalendarEvent
    });
  };

  const handleOpenCreateCalendarEvent = () => {
    setCalendarModalMode("create");
    setEditingEventId(null);
    setCalendarFormSummary("");
    setCalendarFormStart("09:00");
    setCalendarFormEnd("10:00");
    setCalendarFormDesc("");
    setCalendarError(null);
    setIsCalendarModalOpen(true);
  };

  const handleOpenEditCalendarEvent = (ev: any) => {
    setCalendarModalMode("edit");
    setEditingEventId(ev.id);
    setCalendarFormSummary(ev.summary);
    
    const startHour = ev.start?.dateTime ? ev.start.dateTime.split("T")[1]?.substring(0, 5) : "09:00";
    const endHour = ev.end?.dateTime ? ev.end.dateTime.split("T")[1]?.substring(0, 5) : "10:00";
    
    setCalendarFormStart(startHour);
    setCalendarFormEnd(endHour);
    setCalendarFormDesc(ev.description || "");
    setCalendarError(null);
    setIsCalendarModalOpen(true);
  };

  const executeDeleteCalendarEvent = async (id: string) => {
    try {
      const url = `/api/calendar/events/${id}?confirmed=true${googleToken ? `&accessToken=${encodeURIComponent(googleToken)}` : ""}`;
      const res = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        }
      });

      if (res.ok) {
        fetchGoogleCalendarEvents();
      } else {
        const data = await res.json();
        console.warn(`Delete failed: ${data.error}`);
      }
    } catch (err: any) {
      console.error("Delete error:", err);
    }
  };

  const handleDeleteCalendarEvent = async (id: string, summary: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "🔒 SECURITY SAFEGUARD REQUIRED",
      message: `Are you sure you want to authorize deleting the calendar event "${summary}"?`,
      onConfirm: () => executeDeleteCalendarEvent(id)
    });
  };

  // --- CHAT INTERACTION ASST ---
  const handleSendChatMessage = async (presetText?: string) => {
    const textToSend = presetText || chatInput;
    if (!textToSend.trim()) return;

    setChatInput("");
    setIsSendingChat(true);

    // optimistic update
    const localUserMsg: ChatMessage = {
      role: "user",
      text: textToSend,
      timestamp: new Date().toISOString()
    };
    setChatHistory((p) => [...p, localUserMsg]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({
          message: textToSend,
          history: chatHistory,
          activeDate: activeDate
        })
      });

      if (res.ok) {
        const data = await res.json();
        setChatHistory(data.history);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSendingChat(false);
    }
  };

  const toggleListening = () => {
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setSpeechError("Speech Recognition is not supported in this browser. Try Chrome.");
      setTimeout(() => setSpeechError(null), 5000);
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error(e);
        }
      }
      setIsListening(false);
    } else {
      setSpeechError(null);
      try {
        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          if (event.error === "not-allowed") {
            setSpeechError("Microphone access denied. Please allow microphone permissions.");
          } else if (event.error === "no-speech") {
            console.log("No speech detected.");
          } else {
            setSpeechError(`Speech error: ${event.error}`);
          }
          setIsListening(false);
          setTimeout(() => setSpeechError(null), 5000);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognition.onresult = (event: any) => {
          let interimTranscript = "";
          let finalTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript || interimTranscript) {
            const combined = (finalTranscript + interimTranscript).trim();
            setChatInput(combined);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err: any) {
        console.error("Failed to start speech recognition:", err);
        setSpeechError("Could not start microphone.");
        setIsListening(false);
        setTimeout(() => setSpeechError(null), 5000);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // ignore
        }
      }
    };
  }, []);

  const handleClearHistory = async () => {
    try {
      const res = await fetch("/api/chat/clear", {
        method: "POST",
        headers: { "x-user-email": userProfile?.email || DEFAULT_USER }
      });
      if (res.ok) {
        setChatHistory([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSpeak = async (index: number, text: string) => {
    if (playingMessageIndex === index) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingMessageIndex(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setLoadingSpeechIndex(index);
    try {
      const res = await fetch("/api/ai/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({
          text: text,
          voice: auraVoice
        })
      });

      if (!res.ok) throw new Error("Failed to generate speech");
      const data = await res.json();
      if (!data.base64Audio) throw new Error("No audio returned");

      const binaryString = window.atob(data.base64Audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "audio/wav" });
      const url = URL.createObjectURL(blob);
      
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingMessageIndex(index);
      setLoadingSpeechIndex(null);

      audio.onended = () => {
        setPlayingMessageIndex(null);
        audioRef.current = null;
      };

      await audio.play();
    } catch (err) {
      console.error("Speech playback error:", err);
      setLoadingSpeechIndex(null);
      setPlayingMessageIndex(null);
    }
  };

  const handleAddDirectTask = async (task: { title: string; duration: number; category: string; importance: string }) => {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({
          title: task.title,
          deadline: activeDate,
          duration: task.duration,
          importance: task.importance,
          category: task.category,
          status: "todo"
        })
      });
      if (res.ok) {
        const newTask = await res.json();
        setTasks((prev) => [newTask, ...prev]);
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  const handleAddDirectHabit = async (habit: { name: string; frequency: string }) => {
    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userProfile?.email || DEFAULT_USER
        },
        body: JSON.stringify({
          name: habit.name,
          frequency: habit.frequency
        })
      });
      if (res.ok) {
        const newHabit = await res.json();
        setHabits((prev) => [...prev, newHabit]);
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  return (
    <HashRouter>
      <div className="min-h-screen bg-slate-50 text-slate-850 font-sans selection:bg-indigo-500 selection:text-white flex flex-col lg:flex-row">
        
        {/* Responsive Sidebar Navigation */}
        <Navigation
          userProfile={userProfile || { name: "Guest Companion", email: DEFAULT_USER }}
          setIsAuthModalOpen={setIsAuthModalOpen}
          activeDate={activeDate}
        />

        {/* Content Body Container */}
        <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
          <main className="flex-grow pt-24 pb-6 px-4 sm:px-6 sm:pb-8 lg:p-8 max-w-7xl w-full mx-auto">
            <Routes>
              <Route
                path="/"
                element={
                  <Dashboard
                    tasks={tasks}
                    goals={goals}
                    habits={habits}
                    schedule={schedule}
                    activeDate={activeDate}
                    isOptimizingPlan={isOptimizingPlan}
                    handleAIEngineRank={handleAIEngineRank}
                    handleBreakTaskDown={handleBreakTaskDown}
                    handleUpdateTaskStatus={handleUpdateTaskStatus}
                    handleRescheduleTask={handleRescheduleTask}
                    isBreakingTask={isBreakingTask}
                    setIsChatOpen={setIsChatOpen}
                  />
                }
              />
              <Route
                path="/tasks"
                element={
                  <Tasks
                    tasks={tasks}
                    activeDate={activeDate}
                    isLoadingTasks={isLoadingTasks}
                    taskForm={taskForm}
                    setTaskForm={setTaskForm}
                    handleCreateTask={handleCreateTask}
                    handleUpdateTaskStatus={handleUpdateTaskStatus}
                    handleDeleteTask={handleDeleteTask}
                    handleBreakTaskDown={handleBreakTaskDown}
                    handleToggleSubtask={handleToggleSubtask}
                    isBreakingTask={isBreakingTask}
                  />
                }
              />
              <Route
                path="/planner"
                element={
                  <AIPlanner
                    workHours={workHours}
                    setWorkHours={setWorkHours}
                    schedule={schedule}
                    handleAIGenerateSchedule={handleAIGenerateSchedule}
                    isGeneratingSchedule={isGeneratingSchedule}
                    handleOpenCalendarPreview={handleOpenCalendarPreview}
                  />
                }
              />
              <Route
                path="/calendar"
                element={
                  <CalendarPage
                    googleCalendarEvents={googleCalendarEvents}
                    isFetchingCalendar={isFetchingCalendar}
                    isCalendarConnected={isCalendarConnected}
                    calendarSource={calendarSource}
                    activeDate={activeDate}
                    googleToken={googleToken}
                    handleClearGoogleToken={handleClearGoogleToken}
                    manualTokenInput={manualTokenInput}
                    setManualTokenInput={setManualTokenInput}
                    handleSaveManualToken={handleSaveManualToken}
                    handleOpenCreateCalendarEvent={handleOpenCreateCalendarEvent}
                    handleOpenEditCalendarEvent={handleOpenEditCalendarEvent}
                    handleDeleteCalendarEvent={handleDeleteCalendarEvent}
                  />
                }
              />
              <Route
                path="/goals"
                element={
                  <GoalsHabits
                    goals={goals}
                    habits={habits}
                    activeDate={activeDate}
                    goalForm={goalForm}
                    setGoalForm={setGoalForm}
                    habitForm={habitForm}
                    setHabitForm={setHabitForm}
                    handleCreateGoal={handleCreateGoal}
                    handleDeleteGoal={handleDeleteGoal}
                    handleUpdateGoalStatus={handleUpdateGoalStatus}
                    handleCreateHabit={handleCreateHabit}
                    handleToggleHabit={handleToggleHabit}
                    handleDeleteHabit={handleDeleteHabit}
                    handleAddDirectTask={handleAddDirectTask}
                    handleAddDirectHabit={handleAddDirectHabit}
                    userEmail={userProfile?.email || DEFAULT_USER}
                  />
                }
              />
              <Route
                path="/settings"
                element={
                  <Settings
                    activeDate={activeDate}
                    setActiveDate={setActiveDate}
                    workHours={workHours}
                    setWorkHours={setWorkHours}
                    userProfile={userProfile || { name: "Guest Companion", email: DEFAULT_USER }}
                    setIsAuthModalOpen={setIsAuthModalOpen}
                    handleSignOut={handleSignOut}
                    googleToken={googleToken}
                    handleClearGoogleToken={handleClearGoogleToken}
                    onReplayTutorial={() => setIsTourOpen(true)}
                  />
                }
              />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>

        {/* GLOBAL OVERLAYS, COMPANION BOT DRAWER & MODAL DIALOGS */}
        
        {/* MODAL: EXPLICIT CONFIRMATION CALENDAR PREVIEW */}
        <AnimatePresence>
          {isCalendarPreviewOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCalendarPreviewOpen(false)}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              ></motion.div>

              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-10"
              >
                <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 font-sans">
                    <Calendar className="w-4 h-4 text-indigo-500" /> Google Calendar Provider
                  </h3>
                  <button onClick={() => setIsCalendarPreviewOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 max-h-[300px] overflow-y-auto space-y-3">
                  <p className="text-xs text-slate-500 leading-relaxed font-sans">
                    The Google Calendar architecture maps today's AI-generated hourly activities into standard API payloads. The assistant is secured to never sync or manipulate data without explicit confirmation.
                  </p>

                  {calendarPreviewEvents.length === 0 ? (
                    <p className="text-xs text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-lg font-mono">No active target calendar events found. Plan your day first!</p>
                  ) : (
                    calendarPreviewEvents.map((ev, i) => (
                      <div key={i} className="flex justify-between items-center text-xs p-3 bg-slate-50 rounded-xl border border-slate-200 shadow-sm">
                        <div>
                          <h4 className="font-semibold text-slate-800">{ev.summary}</h4>
                          <p className="text-[10px] text-slate-500 font-mono mt-0.5">Start: {ev.start.dateTime.split("T")[1].substring(0, 5)}</p>
                        </div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white text-slate-500 border border-slate-200">Draft</span>
                      </div>
                    ))
                  )}

                  {syncStatusMsg && (
                    <div className="mt-4 p-3 rounded-lg text-xs leading-relaxed font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {syncStatusMsg}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between p-5 border-t border-slate-100 bg-slate-50/50 gap-3">
                  <button
                    onClick={() => setIsCalendarPreviewOpen(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-xl transition cursor-pointer border border-slate-200/50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSyncToGoogleCalendar}
                    disabled={isSyncingCalendar || calendarPreviewEvents.length === 0}
                    className="inline-flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2 rounded-xl transition cursor-pointer shadow-md disabled:opacity-50"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isSyncingCalendar ? "Syncing..." : "Confirm & Sync Calendar"}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL: CREATE OR EDIT CALENDAR EVENT */}
        <AnimatePresence>
          {isCalendarModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCalendarModalOpen(false)}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              ></motion.div>

              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-10 p-6"
              >
                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-base font-sans flex items-center gap-2">
                    <Lock className="w-4.5 h-4.5 text-indigo-500" />
                    <span>{calendarModalMode === "create" ? "Create Calendar Event" : "Edit Calendar Event"}</span>
                  </h3>
                  <button onClick={() => setIsCalendarModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveCalendarEventForm} className="space-y-4 pt-4">
                  <div className="bg-indigo-50 border border-indigo-150 rounded-xl p-3 flex gap-2.5 items-start">
                    <AlertTriangle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-700">Aura Security Safeguard</p>
                      <p className="text-[10px] text-slate-600 leading-normal">
                        Manual calendar write/edit actions require explicit approval. A secure custom confirmation dialogue will ask you to authorize this operation on save.
                      </p>
                    </div>
                  </div>

                  {calendarError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs flex gap-2 items-center">
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>{calendarError}</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Date Context</label>
                    <input
                      type="text"
                      disabled
                      value={activeDate}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-500 font-mono outline-none cursor-not-allowed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Event Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sync Meeting, Focus Slot..."
                      value={calendarFormSummary}
                      onChange={(e) => setCalendarFormSummary(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none transition"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Start Time *</label>
                      <input
                        type="time"
                        required
                        value={calendarFormStart}
                        onChange={(e) => setCalendarFormStart(e.target.value)}
                        className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none transition font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">End Time *</label>
                      <input
                        type="time"
                        required
                        value={calendarFormEnd}
                        onChange={(e) => setCalendarFormEnd(e.target.value)}
                        className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none transition font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Description</label>
                    <textarea
                      placeholder="e.g. Add details, notes, links..."
                      value={calendarFormDesc}
                      onChange={(e) => setCalendarFormDesc(e.target.value)}
                      rows={2}
                      className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none transition resize-none"
                    />
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer shadow-md"
                    >
                      Save & Sync Safely
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCalendarModalOpen(false)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs py-2.5 px-4 rounded-xl transition cursor-pointer border border-slate-200/50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL: MOCK GOOGLE LOGIN & EMAIL SWITCHER */}
        <AnimatePresence>
          {isAuthModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeAuthModal}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              ></motion.div>

              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden z-10 p-6 sm:p-7"
              >
                {/* Header */}
                <div className="flex justify-between items-start pb-4 border-b border-slate-100">
                  <div className="space-y-1">
                    <h3 className="font-bold text-slate-900 text-lg font-sans flex items-center gap-2">
                      <Lock className="w-5 h-5 text-indigo-600" /> ManageME AI Portal
                    </h3>
                    <p className="text-xs text-slate-500 font-sans">
                      Enter credentials to protect and sync your workspace data
                    </p>
                  </div>
                  <button onClick={closeAuthModal} className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-lg hover:bg-slate-50 transition">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Tab Switcher */}
                {(authTab === "login" || authTab === "register" || authTab === "demo") && (
                  <div className="mt-5 bg-slate-100 p-1 rounded-xl flex">
                    <button
                      onClick={() => { setAuthTab("login"); setAuthError(""); setAuthSuccessMessage(""); }}
                      className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${authTab === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                    >
                      Log In
                    </button>
                    <button
                      onClick={() => { setAuthTab("register"); setAuthError(""); setAuthSuccessMessage(""); }}
                      className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${authTab === "register" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                    >
                      Sign Up
                    </button>
                    <button
                      onClick={() => { setAuthTab("demo"); setAuthError(""); setAuthSuccessMessage(""); }}
                      className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${authTab === "demo" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                    >
                      Quick Swap
                    </button>
                  </div>
                )}

                {/* Error Banner */}
                {authError && (
                  <div className="mt-4 bg-rose-50 border border-rose-100 text-rose-600 px-3 py-2.5 rounded-xl text-xs flex items-start gap-2 animate-shake">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                {/* Success Banner */}
                {authSuccessMessage && (
                  <div className="mt-4 bg-emerald-50 border border-emerald-100 text-emerald-700 px-3 py-2.5 rounded-xl text-xs flex items-start gap-2 animate-fade-in">
                    <CheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-emerald-500" />
                    <span>{authSuccessMessage}</span>
                  </div>
                )}

                {/* Tab Contents */}
                <div className="mt-5">
                  {authTab === "login" && (
                    <form onSubmit={handleAuthLogin} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5 font-sans">Email Address</label>
                        <input
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="block text-xs font-medium text-slate-600 font-sans">Password</label>
                          <button
                            type="button"
                            onClick={() => { setAuthTab("forgot"); setAuthError(""); setAuthSuccessMessage(""); }}
                            className="text-[11px] text-indigo-600 hover:text-indigo-800 font-medium transition cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100 hover:shadow-indigo-200 flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" /> Log In to Workspace
                      </button>

                      <div className="text-center pt-1.5">
                        <button
                          type="button"
                          onClick={() => { setAuthTab("register"); setAuthSuccessMessage(""); }}
                          className="text-[11px] text-indigo-600 hover:text-indigo-800 font-medium transition cursor-pointer"
                        >
                          New to ManageME AI? Create an account instead
                        </button>
                      </div>
                    </form>
                  )}

                  {authTab === "forgot" && (
                    <form onSubmit={handleAuthForgotPassword} className="space-y-4">
                      <div className="bg-indigo-50/50 border border-indigo-100/50 rounded-2xl p-3.5 flex gap-3">
                        <Mail className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">Password Recovery</h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                            Enter your email address. If an account is found, we'll send a 6-digit verification code to reset your password.
                          </p>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5 font-sans">Email Address</label>
                        <input
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100 hover:shadow-indigo-200 flex items-center justify-center gap-1.5"
                      >
                        Send Verification Code
                      </button>

                      <div className="text-center pt-1.5">
                        <button
                          type="button"
                          onClick={() => { setAuthTab("login"); setAuthError(""); }}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 font-medium transition cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> Back to Log In
                        </button>
                      </div>
                    </form>
                  )}

                  {authTab === "verify" && (
                    <form onSubmit={handleAuthVerifyCode} className="space-y-4">
                      <div className="bg-indigo-50/50 border border-indigo-100/50 rounded-2xl p-3.5 flex gap-3">
                        <Mail className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">Verification Sent</h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                            We have simulated sending an email verification code to <span className="font-semibold text-slate-700">{authEmail}</span>.
                          </p>
                        </div>
                      </div>

                      {/* SIMULATED EMAIL DELIVERED BOX */}
                      {simulatedEmailBanner && (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1.5 shadow-sm animate-pulse">
                          <div className="flex items-center gap-2 text-amber-800 text-[11px] font-bold">
                            <SparklesIcon className="w-4 h-4 text-amber-500 animate-spin" />
                            <span>📧 Preview Email Sandbox</span>
                          </div>
                          <p className="text-[11px] text-amber-700 leading-relaxed">
                            Since you are in a preview sandbox, we've delivered the code directly below for your convenience:
                          </p>
                          <div className="flex items-center justify-between bg-white border border-amber-100 rounded-xl px-3 py-2 mt-1">
                            <span className="text-[11px] font-mono text-slate-500">Verification Code:</span>
                            <span className="text-sm font-mono font-bold text-indigo-600 tracking-wider bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100">{simulatedEmailBanner}</span>
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5 font-sans">6-Digit Code</label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          placeholder="123456"
                          value={authResetCode}
                          onChange={(e) => setAuthResetCode(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-center font-mono tracking-widest text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100 hover:shadow-indigo-200 flex items-center justify-center gap-1.5"
                      >
                        Verify Code & Proceed
                      </button>

                      <div className="text-center pt-1.5 flex justify-center gap-4">
                        <button
                          type="button"
                          onClick={() => { setAuthTab("forgot"); setAuthError(""); }}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 font-medium transition cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> Change Email
                        </button>
                        <button
                          type="button"
                          onClick={handleAuthForgotPassword}
                          className="text-[11px] text-indigo-600 hover:text-indigo-800 font-medium transition cursor-pointer"
                        >
                          Resend Code
                        </button>
                      </div>
                    </form>
                  )}

                  {authTab === "reset" && (
                    <form onSubmit={handleAuthResetPassword} className="space-y-4">
                      <div className="bg-indigo-50/50 border border-indigo-100/50 rounded-2xl p-3.5 flex gap-3">
                        <Key className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">Choose New Password</h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">
                            Please select a strong new password to protect your account.
                          </p>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5 font-sans">New Password</label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={authNewPassword}
                          onChange={(e) => setAuthNewPassword(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100 hover:shadow-indigo-200 flex items-center justify-center gap-1.5"
                      >
                        Update Password & Log In
                      </button>
                    </form>
                  )}

                  {authTab === "register" && (
                    <form onSubmit={handleAuthRegister} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5 font-sans">Full Name</label>
                        <input
                          type="text"
                          required
                          placeholder="John Doe"
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5 font-sans">Email Address</label>
                        <input
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5 font-sans">Password</label>
                        <input
                          type="password"
                          required
                          placeholder="Create secure password"
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100 hover:shadow-indigo-200 flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Create New Account
                      </button>

                      <div className="text-center pt-1.5">
                        <button
                          type="button"
                          onClick={() => setAuthTab("login")}
                          className="text-[11px] text-indigo-600 hover:text-indigo-800 font-medium transition cursor-pointer"
                        >
                          Already have an account? Sign in instead
                        </button>
                      </div>
                    </form>
                  )}

                  {authTab === "demo" && (
                    <div className="space-y-4">
                      <p className="text-xs text-slate-500 leading-relaxed font-sans">
                        Quickly hop into one of our predefined demonstration accounts to review pre-seeded tasks, schedules, and goals:
                      </p>

                      <div className="space-y-2">
                        <button
                          onClick={() => handleSelectUser("kucchalsuhani1027@gmail.com")}
                          className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 flex items-center space-x-3 transition cursor-pointer shadow-sm"
                        >
                          <img
                            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256"
                            alt="Suhani Kuchhal"
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <p className="text-xs font-semibold text-slate-800">Suhani Kuchhal</p>
                            <p className="text-[10px] text-slate-500 font-mono">kucchalsuhani1027@gmail.com</p>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSelectUser("tester@prodcompanion.org")}
                          className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 flex items-center space-x-3 transition cursor-pointer shadow-sm"
                        >
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-bold">
                            T
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-800">Guest Companion Tester</p>
                            <p className="text-[10px] text-slate-500 font-mono">tester@prodcompanion.org</p>
                          </div>
                        </button>
                      </div>

                      <div className="relative flex py-2 items-center">
                        <div className="flex-grow border-t border-slate-200"></div>
                        <span className="flex-shrink mx-4 text-[10px] text-slate-400 uppercase font-mono font-semibold">Or Quick Custom Email Swap</span>
                        <div className="flex-grow border-t border-slate-200"></div>
                      </div>

                      <div>
                        <input
                          type="email"
                          placeholder="custom-user@domain.com"
                          value={customEmail}
                          onChange={(e) => setCustomEmail(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none transition font-mono shadow-sm"
                        />
                        <button
                          onClick={() => customEmail.trim() && handleSelectUser(customEmail.trim().toLowerCase())}
                          className="mt-2.5 w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer shadow-sm"
                        >
                          Swap to Custom Email
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* FLOATING ACTION CHAT TRIGGER BUTTON */}
        {!isChatOpen && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={() => setIsChatOpen(true)}
            className="fixed bottom-6 right-6 z-40 bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-full shadow-2xl flex items-center justify-center transition shadow-indigo-200 hover:scale-105 active:scale-95 group border border-indigo-500/20 cursor-pointer"
            title="Consult Aura Advisor"
          >
            {/* Subtle Attention Alert Ring */}
            <span className="absolute inset-0 rounded-full bg-indigo-500/30 animate-ping opacity-60"></span>
            
            <MessageSquare className="w-6 h-6 relative z-10 text-white" />
            
            {/* Glowing Aura indicator */}
            <span className="absolute top-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-white rounded-full z-20 animate-pulse"></span>

            {/* Premium Hover Tooltip */}
            <div className="absolute right-0 bottom-16 bg-slate-800 text-white text-xs py-2 px-3.5 rounded-xl opacity-0 pointer-events-none group-hover:opacity-100 transition duration-150 shadow-xl whitespace-nowrap font-sans flex items-center gap-1.5 border border-slate-700">
              <Brain className="w-3.5 h-3.5 text-indigo-300" />
              <span>Consult Aura AI Coach</span>
            </div>
          </motion.button>
        )}

        {/* FLOATING CHAT COMPANION BOX */}
        <AnimatePresence>
          {isChatOpen && (
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.95 }}
              className="fixed bottom-6 right-6 w-[380px] max-w-[calc(100vw-2rem)] h-[520px] z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center space-x-2.5">
                  <div className="relative">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                      <Brain className="w-5 h-5 text-indigo-600" />
                    </div>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-white rounded-full"></span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-sans">Aura AI Advisor</h4>
                    <p className="text-[10px] text-indigo-600 font-sans font-semibold mt-0.5">Focus Strategy Coach</p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <select
                    value={auraVoice}
                    onChange={(e) => setAuraVoice(e.target.value)}
                    title="Aura TTS Voice Selection"
                    className="text-[9px] font-mono border border-slate-200 rounded px-1 py-0.5 bg-white text-slate-500 outline-none hover:border-indigo-400 transition cursor-pointer mr-1"
                  >
                    <option value="Kore">🎙️ Kore</option>
                    <option value="Puck">🎙️ Puck</option>
                    <option value="Charon">🎙️ Charon</option>
                    <option value="Fenrir">🎙️ Fenrir</option>
                    <option value="Zephyr">🎙️ Zephyr</option>
                  </select>
                  <button
                    onClick={handleClearHistory}
                    title="Clear Chat Logs"
                    className="text-[10px] font-mono text-slate-400 hover:text-rose-600 transition mr-1 cursor-pointer"
                  >
                    Clear Logs
                  </button>
                  <button
                    onClick={() => setIsChatOpen(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                  >
                    <Minimize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Chat message stream */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
                {chatHistory.length === 0 ? (
                  <div className="text-center py-8 px-4 space-y-3">
                    <Sparkles className="w-8 h-8 text-indigo-500 mx-auto" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-800">Hello, I'm Aura.</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
                        I have immediate context over your tasks, deadlines, routines, and Google Calendar slots. Ask me for a prioritized breakdown or day plan.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-indigo-50/50 border border-indigo-100 text-[10px] font-sans text-indigo-700 max-w-[260px] mx-auto leading-normal font-semibold">
                      💡 Tip: Click any quick suggestion chips below to brainstorm with me instantly!
                    </div>
                  </div>
                ) : (
                  chatHistory.map((msg, i) => {
                    const { cleanText, proposedAction } = parseProposedAction(msg.text);
                    const isUser = msg.role === "user";
                    
                    return (
                      <div
                        key={i}
                        className={`flex flex-col space-y-2 ${isUser ? "items-end" : "items-start"}`}
                      >
                        <div className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                          isUser
                            ? "bg-indigo-600 text-white font-semibold rounded-tr-none shadow-md"
                            : "bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200"
                        }`}>
                          {cleanText}
                        </div>

                        {/* Speaker Trigger for Aura Messages */}
                        {!isUser && (
                          <div className="flex items-center space-x-1 pl-1">
                            <button
                              onClick={() => handleSpeak(i, cleanText)}
                              className="text-[9px] font-mono text-slate-400 hover:text-indigo-600 flex items-center space-x-1 cursor-pointer transition select-none bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded"
                              title="Listen to Aura Speech response"
                            >
                              {loadingSpeechIndex === i ? (
                                <>
                                  <RefreshCw className="w-2.5 h-2.5 animate-spin text-indigo-500" />
                                  <span>Generating voice...</span>
                                </>
                              ) : playingMessageIndex === i ? (
                                <>
                                  <VolumeX className="w-2.5 h-2.5 text-rose-500 animate-pulse" />
                                  <span className="text-rose-500 font-bold">Stop Speaking</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-2.5 h-2.5 text-indigo-500" />
                                  <span>Speak Response</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {/* Render Confirmation Card Safeguard for AI Proposed Calendar Action */}
                        {!isUser && proposedAction && (
                          <div className="w-full max-w-[85%] bg-slate-50 rounded-xl border border-indigo-200 p-3 space-y-2 shadow-sm">
                            <div className="flex items-center space-x-1.5 text-indigo-600 font-mono text-[10px] font-bold tracking-wider uppercase">
                              <Lock className="w-3.5 h-3.5 text-indigo-500" />
                              <span>AURA SECURITY SAFEGUARD REQUIRED</span>
                            </div>

                            <div className="space-y-1">
                              <p className="text-xs font-semibold text-slate-800">
                                {proposedAction.action === "CREATE" && "PROPOSAL: Create Calendar Event"}
                                {proposedAction.action === "EDIT" && "PROPOSAL: Update Calendar Event"}
                                {proposedAction.action === "DELETE" && "PROPOSAL: Delete Calendar Event"}
                              </p>
                              <p className="text-xs font-semibold text-indigo-600">
                                {proposedAction.summary}
                              </p>
                              {proposedAction.description && (
                                <p className="text-[10px] text-slate-500 italic">
                                  "{proposedAction.description}"
                                </p>
                              )}
                              {(proposedAction.startDateTime || proposedAction.endDateTime) && (
                                <p className="text-[10px] font-mono text-slate-500">
                                  📅 {proposedAction.startDateTime ? proposedAction.startDateTime.replace("T", " ") : ""}
                                  {proposedAction.endDateTime ? ` to ${proposedAction.endDateTime.split("T")[1] || proposedAction.endDateTime}` : ""}
                                </p>
                              )}
                            </div>

                            {/* Action Button Controls */}
                            {actionExecutionStates[i] === "success" ? (
                              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] py-1.5 px-2.5 rounded-lg flex items-center space-x-1.5">
                                <Check className="w-4 h-4 text-emerald-600" />
                                <span className="font-semibold">✓ Safeguard Cleared: Calendar synced and updated!</span>
                              </div>
                            ) : actionExecutionStates[i] === "submitting" ? (
                              <div className="flex items-center space-x-2 text-[11px] text-slate-500 py-1 font-mono">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                                <span>Authorizing and writing to Calendar securely...</span>
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                {actionExecutionStates[i] === "error" && (
                                  <p className="text-[10px] text-rose-600 font-mono bg-rose-50 p-1.5 rounded border border-rose-200">
                                    ⚠️ Error: {actionErrors[i]}
                                  </p>
                                )}
                                <div className="flex space-x-2">
                                  <button
                                    onClick={() => handleConfirmCalendarAction(i, proposedAction)}
                                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-mono py-1.5 px-2.5 rounded-lg transition cursor-pointer font-bold uppercase tracking-wider shadow-sm"
                                  >
                                    Confirm & Execute
                                  </button>
                                  <button
                                    onClick={() => {
                                      setActionExecutionStates(p => ({ ...p, [i]: "error" }));
                                      setActionErrors(p => ({ ...p, [i]: "User declined proposal action." }));
                                    }}
                                    className="bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-700 text-[10px] font-mono py-1.5 px-2.5 rounded-lg transition border border-slate-200 cursor-pointer shadow-sm"
                                  >
                                    Decline
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                {isSendingChat && (
                  <div className="flex justify-start">
                    <div className="bg-slate-100 border border-slate-200 text-slate-500 p-3 rounded-2xl rounded-tl-none text-xs flex items-center space-x-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                      <span>Synthesizing focus tips...</span>
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef}></div>
              </div>

              {/* Suggestions Chips */}
              <div className="px-4 py-2 border-t border-slate-155 bg-slate-50/50 flex flex-wrap gap-1.5 shrink-0">
                {[
                  { text: "Next target?", label: "💡 Next focus?" },
                  { text: "What am I at risk of missing?", label: "⚠️ Missing risks?" },
                  { text: "Help me breakdown my highest priority task", label: "⚡ Breakdown task" }
                ].map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendChatMessage(chip.text)}
                    disabled={isSendingChat}
                    className="text-[10px] font-mono px-2.5 py-1 bg-white text-slate-600 rounded-lg hover:bg-slate-50 hover:text-slate-800 border border-slate-200 transition cursor-pointer shadow-sm"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Speech Feedback or Error Banners */}
              {(isListening || speechError) && (
                <div className="px-4 py-1.5 bg-slate-50 border-t border-slate-150 flex items-center justify-between text-xs shrink-0">
                  {isListening ? (
                    <div className="flex items-center gap-2 text-indigo-600 font-sans animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                      <span>🎙️ Listening... Speak now</span>
                    </div>
                  ) : (
                    <div className="text-rose-600 font-sans flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>{speechError}</span>
                    </div>
                  )}
                  {isListening && (
                    <button
                      onClick={toggleListening}
                      className="text-[10px] uppercase font-mono text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      Stop Listening
                    </button>
                  )}
                </div>
              )}

              {/* Input Footer */}
              <div className="p-4 border-t border-slate-100 bg-white flex gap-2 shrink-0 items-center">
                <input
                  type="text"
                  placeholder={isListening ? "Listening... Speak now!" : "Ask Aura: What should I focus on?..."}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendChatMessage()}
                  className={`flex-1 bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs text-slate-850 border transition ${
                    isListening ? "border-indigo-500 ring-2 ring-indigo-500/10" : "border-slate-200 focus:border-indigo-500 focus:bg-white"
                  } focus:outline-none placeholder-slate-400`}
                />

                {/* Voice / Mic Button */}
                <button
                  onClick={toggleListening}
                  title={isListening ? "Stop Voice Input" : "Start Voice Input"}
                  className={`p-3 rounded-xl transition cursor-pointer inline-flex items-center justify-center border shrink-0 ${
                    isListening
                      ? "bg-rose-50 border-rose-300 text-rose-600 animate-pulse shadow-md"
                      : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                <button
                  onClick={() => handleSendChatMessage()}
                  disabled={isSendingChat}
                  className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition cursor-pointer inline-flex items-center justify-center shadow-md shrink-0 disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Real-time Overdue Notification Toast */}
        <div className="fixed top-24 right-6 z-50 max-w-sm w-full pointer-events-none flex flex-col gap-3" id="overdue-notifications-toast-container">
          <AnimatePresence>
            {tasks
              .filter((t) => t.status !== "completed" && t.deadline < activeDate)
              .filter((t) => !dismissedOverdueTaskIds.includes(t.id))
              .map((task) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: -20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white border-2 border-rose-100 shadow-xl rounded-2xl p-4 pointer-events-auto flex gap-3 relative overflow-hidden"
                  id={`overdue-toast-${task.id}`}
                >
                  {/* Rose accent border */}
                  <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-rose-500" />
                  
                  {/* Main content */}
                  <div className="flex-1 pl-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1.5">
                        <span className="inline-flex p-1 rounded-md bg-rose-50 text-rose-500 animate-pulse">
                          <Bell className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[10px] font-mono font-bold text-rose-600 uppercase tracking-wider">
                          Task Delayed!
                        </span>
                      </div>
                      <button
                        onClick={() => handleDismissOverdue(task.id)}
                        className="text-slate-400 hover:text-slate-600 transition p-0.5 rounded-md hover:bg-slate-50 cursor-pointer"
                        title="Dismiss Alert"
                        id={`dismiss-overdue-btn-${task.id}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2">
                      <h4 className="text-xs font-bold text-slate-850 line-clamp-2">
                        {task.title}
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono">
                        Due Date: <span className="text-rose-500 font-semibold">{task.deadline}</span> (Overdue)
                      </p>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => handleRescheduleTask(task.id, activeDate)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold py-1.5 px-3 rounded-lg transition shadow-sm cursor-pointer"
                        id={`reschedule-overdue-btn-${task.id}`}
                      >
                        Reschedule to Today
                      </button>
                      <button
                        onClick={() => handleDirectCompleteTask(task.id)}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-150 text-[10px] font-semibold py-1.5 px-3 rounded-lg transition shadow-sm cursor-pointer"
                        id={`complete-overdue-btn-${task.id}`}
                      >
                        Complete Task
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
          </AnimatePresence>
        </div>
        {/* Custom Confirmation Safeguard Modal */}
        <AnimatePresence>
          {confirmDialog.isOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              ></motion.div>

              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-10 p-6 text-center"
              >
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center border border-indigo-100 text-indigo-500">
                    <Lock className="w-6 h-6 animate-pulse" />
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 text-base font-sans mb-2">
                  {confirmDialog.title}
                </h3>
                
                <p className="text-xs text-slate-600 leading-relaxed mb-6 font-sans">
                  {confirmDialog.message}
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      const onConfirmFn = confirmDialog.onConfirm;
                      setConfirmDialog(prev => ({ ...prev, isOpen: false }));
                      onConfirmFn();
                    }}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer shadow-md"
                  >
                    Yes, Authorize
                  </button>
                  <button
                    onClick={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs py-2.5 rounded-xl transition cursor-pointer border border-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
      <GuidedTour isOpen={isTourOpen} onClose={() => setIsTourOpen(false)} />
    </HashRouter>
  );
}
