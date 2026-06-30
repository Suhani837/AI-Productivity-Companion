import * as React from "react";
import {
  CheckCircle,
  AlertTriangle,
  Brain,
  Activity,
  Calendar,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Flame,
  Check
} from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";

interface Task {
  id: string;
  title: string;
  deadline: string;
  duration: number;
  importance: "low" | "medium" | "high";
  category: string;
  status: "todo" | "in_progress" | "completed";
  subtasks: { id: string; title: string; completed: boolean }[];
  aiRank?: number;
  aiRecommendation?: string;
}

interface Goal {
  id: string;
  title: string;
  targetDate: string;
  status: "on_track" | "completed" | "at_risk";
}

interface Habit {
  id: string;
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

interface DailySchedule {
  date: string;
  items: ScheduleItem[];
  riskLevel?: string;
  riskAnalysis?: string;
  nextAction?: string;
}

interface DashboardProps {
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  schedule: DailySchedule | null;
  activeDate: string;
  isOptimizingPlan: boolean;
  handleAIEngineRank: () => Promise<void>;
  handleBreakTaskDown: (id: string) => Promise<void>;
  handleUpdateTaskStatus: (id: string, currentStatus: "todo" | "in_progress" | "completed") => Promise<void>;
  handleRescheduleTask: (id: string, date: string) => Promise<void>;
  isBreakingTask: string | null;
  setIsChatOpen: (open: boolean) => void;
}

export default function Dashboard({
  tasks,
  goals,
  habits,
  schedule,
  activeDate,
  isOptimizingPlan,
  handleAIEngineRank,
  handleBreakTaskDown,
  handleUpdateTaskStatus,
  handleRescheduleTask,
  isBreakingTask,
  setIsChatOpen
}: DashboardProps) {
  // Filters
  const overdueTasks = tasks.filter(
    (t) => t.status !== "completed" && t.deadline < activeDate
  );
  const urgentTasksToday = tasks.filter(
    (t) => t.status !== "completed" && t.deadline === activeDate && t.importance === "high"
  );
  const totalTasksCount = tasks.length;
  const completedTasksCount = tasks.filter((t) => t.status === "completed").length;

  const atRiskTasks = tasks
    .filter((t) => t.status !== "completed")
    .map((t) => {
      let riskType = "";
      let riskLevel = "";
      let suggestion = "";
      let actionLabel = "";
      let actionType: "breakdown" | "reschedule" | "inprogress" = "inprogress";

      if (t.deadline < activeDate) {
        riskType = "Overdue Deadline";
        riskLevel = "Critical";
        suggestion = "Procrastination checkpoint. Aura recommends breaking this overdue task down into subtasks or rescheduling it to today to rebuild momentum.";
        actionLabel = "AI Breakdown";
        actionType = "breakdown";
      } else if (t.deadline === activeDate && t.importance === "high") {
        riskType = "High Priority Due Today";
        riskLevel = "High";
        suggestion = "Immediate action needed. Start focused execution now to prevent missing your end-of-day milestone.";
        actionLabel = "Start Focusing";
        actionType = "inprogress";
      } else if (t.duration >= 60 && t.deadline <= activeDate) {
        riskType = "Heavy Workload Bottleneck";
        riskLevel = "Medium";
        suggestion = "Large time block detected. Aura recommends breaking this down into smaller subtasks or beginning execution now.";
        actionLabel = "AI Breakdown";
        actionType = "breakdown";
      }

      return riskType ? { ...t, riskType, riskLevel, suggestion, actionLabel, actionType } : null;
    })
    .filter((t) => t !== null) as any[];

  const currentRecommendTask = tasks
    .filter((t) => t.status !== "completed" && t.aiRank)
    .sort((a, b) => (a.aiRank || 99) - (b.aiRank || 99))[0];

  return (
    <div className="space-y-8 animate-fade-in" id="dashboard-root">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-indigo-500 to-blue-600 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-15 pointer-events-none">
          <svg className="w-full h-full text-white" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0,100 C30,40 70,60 100,0 L100,100 Z" fill="currentColor" />
          </svg>
        </div>
        <div className="relative z-10 max-w-xl space-y-2">
          <span className="text-[10px] font-mono font-bold uppercase bg-white/20 px-2.5 py-1 rounded-full border border-white/10 tracking-widest">
            AURA PRODUCTIVITY MATRIX
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Optimize Your Focus Horizon</h2>
          <p className="text-xs text-indigo-100 leading-relaxed font-medium">
            Welcome to your focus center. Aura maps your target list chronologically to help you eliminate bottlenecks, lock routines, and finish your day with satisfaction.
          </p>
          <div className="pt-2 flex flex-wrap gap-2">
            <button
              onClick={() => setIsChatOpen(true)}
              className="bg-white text-indigo-600 hover:bg-slate-50 text-xs font-bold py-2 px-4 rounded-xl shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Brain className="w-3.5 h-3.5" />
              <span>Ask Aura Companion</span>
            </button>
            <Link
              to="/planner"
              className="bg-indigo-600/30 hover:bg-indigo-600/50 border border-white/20 text-white text-xs font-bold py-2 px-4 rounded-xl transition inline-flex items-center gap-1.5"
            >
              <span>View Day Schedule</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* METRIC BADGES CARD GROUP */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="metric-cards-container">
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between h-32 hover:border-rose-200 transition">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full filter blur-xl"></div>
          <div>
            <div className="inline-flex p-2 bg-rose-50 rounded-lg text-rose-600 border border-rose-100 mb-2">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-500 font-mono">Overdue Backlog</p>
          </div>
          <p className="text-3xl font-extrabold tracking-tight text-rose-600">
            {overdueTasks.length} <span className="text-xs font-normal text-slate-500 font-sans">risks</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between h-32 hover:border-emerald-200 transition">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full filter blur-xl"></div>
          <div>
            <div className="inline-flex p-2 bg-emerald-50 rounded-lg text-emerald-600 border border-emerald-100 mb-2">
              <CheckCircle className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-500 font-mono">Overall Completion</p>
          </div>
          <p className="text-3xl font-extrabold tracking-tight text-emerald-600">
            {completedTasksCount} <span className="text-xs font-normal text-slate-500 font-sans">/ {totalTasksCount} tasks</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between h-32 hover:border-amber-200 transition">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full filter blur-xl"></div>
          <div>
            <div className="inline-flex p-2 bg-amber-50 rounded-lg text-amber-600 border border-amber-100 mb-2">
              <Activity className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-500 font-mono">High Priority Today</p>
          </div>
          <p className="text-3xl font-extrabold tracking-tight text-amber-600">
            {urgentTasksToday.length} <span className="text-xs font-normal text-slate-500 font-sans">immediate</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* RECOMMENDATIONS & INSIGHTS (Left 8 Columns) */}
        <div className="lg:col-span-8 space-y-6">
          {/* AI RECOMMENDATION SPOTLIGHT */}
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50/50 border border-indigo-100/80 rounded-2xl p-6 relative overflow-hidden shadow-sm" id="recommendation-spotlight">
            <div className="absolute -right-16 -top-16 w-36 h-36 bg-indigo-500/5 rounded-full filter blur-2xl"></div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Brain className="w-5 h-5 text-indigo-600" />
                <span className="text-xs font-bold tracking-widest text-indigo-700/90 uppercase font-mono">Aura AI Recommendation Spotlight</span>
              </div>
              <button
                onClick={handleAIEngineRank}
                disabled={isOptimizingPlan || tasks.length === 0}
                className="inline-flex items-center space-x-1.5 text-xs text-indigo-600 hover:text-indigo-700 font-medium bg-white border border-indigo-200 rounded-lg px-2.5 py-1 transition shadow-sm cursor-pointer disabled:opacity-40"
              >
                {isOptimizingPlan ? <RefreshCwIcon className="w-3 h-3 animate-spin" /> : <Activity className="w-3 h-3" />}
                <span>{isOptimizingPlan ? "Optimizing..." : "Analyze Workload"}</span>
              </button>
            </div>

            {currentRecommendTask ? (
              <div className="mt-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] bg-indigo-100/60 text-indigo-700 border border-indigo-200/50 font-mono px-2 py-0.5 rounded-full">
                      RANK #{currentRecommendTask.aiRank} FOCUS INTENSITY
                    </span>
                    <h4 className="text-base font-semibold text-slate-850 mt-1.5 font-sans">{currentRecommendTask.title}</h4>
                  </div>
                  <span className="text-xs text-slate-500 font-mono">{currentRecommendTask.category}</span>
                </div>
                <p className="text-xs text-indigo-900 leading-relaxed font-sans italic">
                  &ldquo;{currentRecommendTask.aiRecommendation || "Aura ranks this task as your immediate morning focus due to deadline constraints."}&rdquo;
                </p>
                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => handleUpdateTaskStatus(currentRecommendTask.id, "in_progress")}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-1.5 px-3.5 rounded-lg transition shadow-sm cursor-pointer"
                  >
                    Start Focus Segment
                  </button>
                  <button
                    onClick={() => handleBreakTaskDown(currentRecommendTask.id)}
                    disabled={isBreakingTask !== null}
                    className="bg-white hover:bg-slate-50 text-indigo-600 border border-indigo-150 text-xs font-semibold py-1.5 px-3.5 rounded-lg transition shadow-sm cursor-pointer"
                  >
                    {isBreakingTask === currentRecommendTask.id ? "Analyzing..." : "⚡ AI Breakdown"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 text-center py-4">
                <p className="text-xs text-slate-500">
                  No task recommendations loaded. Click <strong className="text-indigo-600">Analyze Workload</strong> above to let Aura priority rank your target backlog!
                </p>
              </div>
            )}
          </div>

          {/* DYNAMIC RISK AND DEADLINE GUARD */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-6" id="proactive-insights-container">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800 font-sans flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" /> Aura Proactive Insights
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">Real-time deadline risk guard & immediate micro-actions</p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-slate-100 border border-slate-200 text-slate-600 px-2 py-1 rounded-full">
                {atRiskTasks.length} Active Risks
              </span>
            </div>

            {atRiskTasks.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {atRiskTasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    className="bg-slate-50/50 border border-slate-200 rounded-xl p-4.5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:border-slate-300 relative overflow-hidden"
                  >
                    <div
                      className={`absolute top-0 bottom-0 left-0 w-1 ${
                        task.riskLevel === "Critical"
                          ? "bg-rose-500"
                          : task.riskLevel === "High"
                          ? "bg-amber-500"
                          : "bg-teal-500"
                      }`}
                    />

                    <div className="space-y-2 flex-1 pl-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            task.riskLevel === "Critical"
                              ? "bg-rose-50 text-rose-600 border border-rose-100"
                              : task.riskLevel === "High"
                              ? "bg-amber-50 text-amber-700 border-amber-100"
                              : "bg-teal-50 text-teal-700 border-teal-100"
                          }`}
                        >
                          {task.riskLevel} Risk
                        </span>
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest bg-white px-2 py-0.5 rounded border border-slate-200">
                          {task.riskType}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Due: {task.deadline} • {task.duration}m
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-slate-800 font-sans">{task.title}</h4>
                        {task.category && (
                          <span className="text-[10px] text-indigo-600 font-mono font-bold block mt-0.5 uppercase tracking-wider">
                            #{task.category}
                          </span>
                        )}
                      </div>

                      <div className="bg-amber-50/50 border border-amber-100/60 rounded-lg p-2.5 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-amber-800 font-medium block mb-0.5">💡 Action Suggestion:</strong>
                          {task.suggestion}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0 md:flex-col justify-end md:items-end pl-2">
                      {task.actionType === "breakdown" ? (
                        <button
                          onClick={() => handleBreakTaskDown(task.id)}
                          disabled={isBreakingTask !== null}
                          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-teal-600 bg-teal-50 border border-teal-200 hover:border-teal-400 rounded-lg px-3 py-1.5 transition duration-150 cursor-pointer disabled:opacity-40 shadow-sm"
                        >
                          {isBreakingTask === task.id ? (
                            <RefreshCwIcon className="w-3 h-3 animate-spin" />
                          ) : (
                            <Brain className="w-3 h-3" />
                          )}
                          <span>AI Breakdown</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleUpdateTaskStatus(task.id, "in_progress")}
                          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-200 hover:border-indigo-400 rounded-lg px-3 py-1.5 transition duration-150 cursor-pointer shadow-sm"
                        >
                          <Activity className="w-3 h-3" />
                          <span>Start Focusing</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleRescheduleTask(task.id, activeDate)}
                        className="inline-flex items-center space-x-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg px-3 py-1.5 transition duration-150 cursor-pointer shadow-sm"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>Move to Today</span>
                      </button>
                    </div>
                  </div>
                ))}

                {atRiskTasks.length > 3 && (
                  <Link
                    to="/tasks"
                    className="block text-center text-xs text-indigo-600 font-bold hover:underline py-1"
                  >
                    View remaining {atRiskTasks.length - 3} risk tasks in Tasks Backlog →
                  </Link>
                )}
              </div>
            ) : (
              <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-6 flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">All Backlogs Aligned</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-md font-sans">
                    All set! Aura detects zero overdue milestones or focus conflicts. You're completely on-track today.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* TODAY'S SCHEDULE & ROUTINES BRIEF (Right 4 Columns) */}
        <div className="lg:col-span-4 space-y-6">
          {/* DAILY SCHEDULE SUMMARY */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-500" /> Today's Blueprint
              </h3>
              <Link to="/planner" className="text-[10px] text-indigo-600 font-bold hover:underline">
                View Timeline →
              </Link>
            </div>

            {schedule && schedule.items.length > 0 ? (
              <div className="space-y-3">
                {schedule.items.slice(0, 4).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-150">
                    <div className="min-w-0 pr-2">
                      <span className="text-[9px] font-mono font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100">
                        {item.time}
                      </span>
                      <p className="text-xs font-semibold text-slate-800 truncate mt-1.5">{item.taskTitle}</p>
                    </div>
                    <span className="text-[9px] uppercase font-mono text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded shrink-0">
                      {item.duration}m
                    </span>
                  </div>
                ))}
                {schedule.items.length > 4 && (
                  <p className="text-[10px] text-slate-400 text-center font-mono">
                    + {schedule.items.length - 4} more intervals scheduled
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-xs text-slate-500 font-medium">No day plan generated</p>
                <Link
                  to="/planner"
                  className="mt-2 inline-block text-[10px] bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold border border-indigo-100 px-2.5 py-1 rounded"
                >
                  Configure Planner
                </Link>
              </div>
            )}
          </div>

          {/* HABITS & AMBITIONS MINI HUB */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-500" /> Routine Streaks
              </h3>
              <Link to="/goals" className="text-[10px] text-indigo-600 font-bold hover:underline">
                View All →
              </Link>
            </div>

            {habits.length > 0 ? (
              <div className="space-y-2">
                {habits.slice(0, 3).map((h) => {
                  const isCompletedToday = h.completions.includes(activeDate);
                  return (
                    <div key={h.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-150">
                      <span className={`text-xs font-semibold truncate ${isCompletedToday ? "text-slate-400 line-through" : "text-slate-700"}`}>
                        {h.name}
                      </span>
                      <div className="flex items-center space-x-2 shrink-0">
                        <span className="flex items-center text-orange-600 font-mono font-bold text-[10px]">
                          🔥 {h.streak}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 bg-slate-50/50 rounded-lg border border-dashed border-slate-200 opacity-60">
                  <span className="text-xs font-medium text-slate-400 italic truncate">
                    Example: Morning Meditation
                  </span>
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <span className="text-[9px] font-mono font-semibold bg-slate-100 text-slate-450 px-1.5 py-0.5 rounded">Placeholder</span>
                    <span className="flex items-center text-orange-400/80 font-mono font-bold text-[10px]">
                      🔥 5
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-50/50 rounded-lg border border-dashed border-slate-200 opacity-60">
                  <span className="text-xs font-medium text-slate-400 italic truncate">
                    Example: Deep Work Block
                  </span>
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <span className="text-[9px] font-mono font-semibold bg-slate-100 text-slate-450 px-1.5 py-0.5 rounded">Placeholder</span>
                    <span className="flex items-center text-orange-400/80 font-mono font-bold text-[10px]">
                      🔥 2
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 italic text-center pt-1 font-sans">
                  No habits added yet. Go to Goals & Habits to create one!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Compact helper icon component to avoid imports issues
function RefreshCwIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M16 3h5v5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 21H3v-5" />
    </svg>
  );
}
