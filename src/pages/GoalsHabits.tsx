import * as React from "react";
import {
  TrendingUp,
  Flame,
  Plus,
  Trash2,
  Check,
  Calendar,
  Award,
  Zap,
  Target,
  Sparkles,
  RefreshCw
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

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

interface GoalsHabitsProps {
  goals: Goal[];
  habits: Habit[];
  activeDate: string;
  goalForm: { title: string };
  setGoalForm: React.Dispatch<React.SetStateAction<{ title: string }>>;
  habitForm: { name: string };
  setHabitForm: React.Dispatch<React.SetStateAction<{ name: string }>>;
  handleCreateGoal: (e: React.FormEvent) => Promise<void>;
  handleDeleteGoal: (id: string) => Promise<void>;
  handleUpdateGoalStatus?: (id: string, newStatus: "on_track" | "completed" | "at_risk") => Promise<void>;
  handleCreateHabit: (e: React.FormEvent) => Promise<void>;
  handleToggleHabit: (id: string) => Promise<void>;
  handleDeleteHabit: (id: string) => Promise<void>;
  handleAddDirectTask?: (task: { title: string; duration: number; category: string; importance: string }) => Promise<boolean>;
  handleAddDirectHabit?: (habit: { name: string; frequency: string }) => Promise<boolean>;
  userEmail?: string;
}

export default function GoalsHabits({
  goals,
  habits,
  activeDate,
  goalForm,
  setGoalForm,
  habitForm,
  setHabitForm,
  handleCreateGoal,
  handleDeleteGoal,
  handleUpdateGoalStatus,
  handleCreateHabit,
  handleToggleHabit,
  handleDeleteHabit,
  handleAddDirectTask,
  handleAddDirectHabit,
  userEmail
}: GoalsHabitsProps) {
  const [refinementResult, setRefinementResult] = React.useState<{
    goalId: string;
    smartRefinement: string;
    recommendedTasks: { title: string; duration: number; category: string; importance: string; added?: boolean }[];
    recommendedHabits: { name: string; frequency: string; added?: boolean }[];
  } | null>(null);
  const [isRefiningGoalId, setIsRefiningGoalId] = React.useState<string | null>(null);

  const handleRefineGoal = async (g: { id: string; title: string }) => {
    setIsRefiningGoalId(g.id);
    setRefinementResult(null);
    try {
      const res = await fetch("/api/goals/refine", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": userEmail || ""
        },
        body: JSON.stringify({ goalTitle: g.title })
      });
      if (res.ok) {
        const data = await res.json();
        setRefinementResult({
          goalId: g.id,
          smartRefinement: data.smartRefinement,
          recommendedTasks: data.recommendedTasks.map((t: any) => ({ ...t, added: false })),
          recommendedHabits: data.recommendedHabits.map((h: any) => ({ ...h, added: false }))
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsRefiningGoalId(null);
    }
  };

  const handleAddRefinedTask = async (idx: number, task: any) => {
    if (!handleAddDirectTask) return;
    const ok = await handleAddDirectTask({
      title: task.title,
      duration: task.duration,
      category: task.category,
      importance: task.importance
    });
    if (ok && refinementResult) {
      const updatedTasks = [...refinementResult.recommendedTasks];
      updatedTasks[idx].added = true;
      setRefinementResult({ ...refinementResult, recommendedTasks: updatedTasks });
    }
  };

  const handleAddRefinedHabit = async (idx: number, habit: any) => {
    if (!handleAddDirectHabit) return;
    const ok = await handleAddDirectHabit({
      name: habit.name,
      frequency: habit.frequency
    });
    if (ok && refinementResult) {
      const updatedHabits = [...refinementResult.recommendedHabits];
      updatedHabits[idx].added = true;
      setRefinementResult({ ...refinementResult, recommendedHabits: updatedHabits });
    }
  };

  return (
    <div className="space-y-8 animate-fade-in" id="goals-habits-root">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 font-sans">Goals & Habits Routines</h2>
        <p className="text-xs text-slate-500 font-mono mt-0.5">Commit to long-term ambitions and build atomic streaks</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8" id="goals-habits-container">
        {/* GOALS COMPONENT */}
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-2">
                <Target className="w-5 h-5 text-emerald-500" /> Life Objectives
              </h3>
              <span className="text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                {goals.length} Goals
              </span>
            </div>

            {/* Create Goal Form */}
            <form onSubmit={handleCreateGoal} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Add target life goal (e.g. Launch beta, Read 2 books)..."
                value={goalForm.title}
                onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                className="flex-1 bg-white border border-slate-200 focus:border-emerald-500 rounded-lg px-3 py-1.5 text-xs text-slate-800 outline-none transition placeholder-slate-450 shadow-sm"
              />
              <button
                type="submit"
                className="p-1 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 rounded-lg text-xs transition cursor-pointer shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {goals.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-xs text-slate-500 font-medium">No life objectives defined</p>
                <p className="text-[10px] text-slate-450 mt-0.5">Define your core milestones above to align focus backlogs.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {goals.map((g) => (
                    <motion.div
                      key={g.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      className="flex flex-col space-y-2 p-3 bg-slate-50 hover:bg-slate-50/80 rounded-xl border border-slate-200 shadow-sm transition"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="min-w-0 pr-2">
                          <h4 className="font-semibold text-slate-800 truncate">{g.title}</h4>
                          <p className="text-[10px] text-slate-500 font-mono mt-0.5">Target Horizon: {g.targetDate || "Q3 Goal"}</p>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                          <select
                            value={g.status || "on_track"}
                            onChange={(e) => handleUpdateGoalStatus?.(g.id, e.target.value as any)}
                            className={`text-[9px] font-mono font-bold px-2.5 py-1 rounded-full border outline-none transition cursor-pointer appearance-none shadow-sm ${
                              g.status === "completed"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : g.status === "on_track"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-150 hover:bg-indigo-100"
                                : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                            }`}
                          >
                            <option value="on_track">On Track</option>
                            <option value="completed">Completed</option>
                            <option value="at_risk">At Risk</option>
                          </select>

                          <button
                            onClick={() => handleRefineGoal(g)}
                            disabled={isRefiningGoalId === g.id}
                            className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer transition rounded hover:bg-white border border-transparent hover:border-slate-250 flex items-center justify-center"
                            title="Aura AI Action Plan & Refiner"
                          >
                            {isRefiningGoalId === g.id ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                            )}
                          </button>

                          <button
                            onClick={() => handleDeleteGoal(g.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer transition rounded hover:bg-white border border-transparent hover:border-slate-250"
                            title="Delete Goal"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* AI Refinement Result Card */}
            {refinementResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 border border-emerald-200 bg-emerald-50/30 rounded-xl p-4 space-y-4 shadow-inner"
              >
                <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                  <div className="flex items-center space-x-1.5 text-emerald-700 font-sans font-bold text-[10px] uppercase tracking-wider">
                    <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" />
                    <span>Aura S.M.A.R.T Blueprint</span>
                  </div>
                  <button
                    onClick={() => setRefinementResult(null)}
                    className="text-[10px] text-slate-400 hover:text-slate-600 font-mono font-bold cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 font-bold">SMART Statement</span>
                  <p className="text-xs text-slate-700 italic leading-normal bg-white/60 p-2.5 rounded-lg border border-slate-100 shadow-sm">
                    "{refinementResult.smartRefinement}"
                  </p>
                </div>

                {/* Tasks */}
                <div className="space-y-2">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 font-bold">Recommended Micro-Tasks</span>
                  <div className="space-y-1.5">
                    {refinementResult.recommendedTasks.map((t, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white border border-slate-100 p-2.5 rounded-lg text-xs shadow-sm">
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-slate-800 truncate">{t.title}</p>
                          <div className="flex space-x-2 mt-0.5 font-mono text-[9px] text-slate-500">
                            <span>⏱️ {t.duration}m</span>
                            <span>•</span>
                            <span className="uppercase">{t.category}</span>
                            <span>•</span>
                            <span className="uppercase text-amber-600 font-bold">{t.importance}</span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleAddRefinedTask(idx, t)}
                          disabled={t.added}
                          className={`px-2 py-1 text-[9px] font-mono font-bold rounded-lg border transition ${
                            t.added
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default"
                              : "bg-white text-indigo-600 border-slate-200 hover:border-indigo-300 hover:bg-slate-50 cursor-pointer"
                          }`}
                        >
                          {t.added ? "✓ Added" : "+ Add"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Habits */}
                <div className="space-y-2">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 font-bold">Recommended Routine Habits</span>
                  <div className="space-y-1.5">
                    {refinementResult.recommendedHabits.map((h, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white border border-slate-100 p-2.5 rounded-lg text-xs shadow-sm">
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-slate-800 truncate">{h.name}</p>
                          <span className="font-mono text-[9px] text-slate-500 uppercase tracking-wider font-bold">{h.frequency} routine</span>
                        </div>

                        <button
                          onClick={() => handleAddRefinedHabit(idx, h)}
                          disabled={h.added}
                          className={`px-2 py-1 text-[9px] font-mono font-bold rounded-lg border transition ${
                            h.added
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default"
                              : "bg-white text-orange-600 border-slate-200 hover:border-orange-300 hover:bg-slate-50 cursor-pointer"
                          }`}
                        >
                          {h.added ? "✓ Added" : "+ Add"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* HABITS ROUTINE COMPONENT */}
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500" /> Ritual Streaks
              </h3>
              <span className="text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                {habits.length} Habits
              </span>
            </div>

            {/* Create Habit Form */}
            <form onSubmit={handleCreateHabit} className="flex gap-2">
              <input
                type="text"
                required
                placeholder="New daily routine (e.g. Standup sync, Hydrate)..."
                value={habitForm.name}
                onChange={(e) => setHabitForm({ ...habitForm, name: e.target.value })}
                className="flex-1 bg-white border border-slate-200 focus:border-orange-500 rounded-lg px-3 py-1.5 text-xs text-slate-800 outline-none transition placeholder-slate-450 shadow-sm"
              />
              <button
                type="submit"
                className="p-1 px-3 bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-200 rounded-lg text-xs transition cursor-pointer shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {habits.length === 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs p-3 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 opacity-60">
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <div className="p-1 rounded-md border bg-white text-slate-300 border-slate-200 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-slate-400 italic truncate">Example: Morning Meditations</h4>
                      <span className="text-[9px] text-slate-400 font-mono uppercase tracking-wider">daily routine</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-[9px] font-mono font-semibold bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded">Placeholder</span>
                    <span className="flex items-center text-orange-400/80 font-mono font-bold text-xs bg-orange-50/50 border border-orange-100/50 px-2 py-0.5 rounded-full">
                      🔥 5 Streak
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs p-3 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 opacity-60">
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <div className="p-1 rounded-md border bg-white text-slate-300 border-slate-200 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-slate-400 italic truncate">Example: Deep Work Block (90m)</h4>
                      <span className="text-[9px] text-slate-400 font-mono uppercase tracking-wider">daily routine</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-[9px] font-mono font-semibold bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded">Placeholder</span>
                    <span className="flex items-center text-orange-400/80 font-mono font-bold text-xs bg-orange-50/50 border border-orange-100/50 px-2 py-0.5 rounded-full">
                      🔥 2 Streak
                    </span>
                  </div>
                </div>

                <div className="text-center py-4">
                  <p className="text-xs text-slate-500 font-medium">No routine streaks defined yet</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-sans">Type a habit above and click "+" to establish your actual routines!</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {habits.map((h) => {
                    const isCompletedToday = h.completions.includes(activeDate);
                    return (
                      <motion.div
                        key={h.id}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="flex items-center justify-between text-xs p-3 bg-slate-50 hover:bg-slate-50/80 rounded-xl border border-slate-200 shadow-sm transition"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                          <button
                            onClick={() => handleToggleHabit(h.id)}
                            className={`p-1 rounded-md border transition cursor-pointer shrink-0 ${
                              isCompletedToday
                                ? "bg-orange-100 text-orange-600 border-orange-200"
                                : "bg-white text-slate-450 border-slate-200 hover:border-orange-300"
                            }`}
                            title="Complete habit today"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <div className="min-w-0">
                            <h4 className={`font-semibold truncate ${
                              isCompletedToday ? "text-slate-400 line-through font-normal" : "text-slate-800"
                            }`}>
                              {h.name}
                            </h4>
                            <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">{h.frequency} routine</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                          <span className="flex items-center text-orange-600 font-mono font-bold text-xs bg-orange-50 border border-orange-100 px-2 py-0.5 rounded-full">
                            🔥 {h.streak} Streak
                          </span>
                          <button
                            onClick={() => handleDeleteHabit(h.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer transition rounded hover:bg-white border border-transparent hover:border-slate-250"
                            title="Delete Habit"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
