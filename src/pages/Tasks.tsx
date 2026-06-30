import * as React from "react";
import {
  Plus,
  Trash2,
  CheckCircle,
  Activity,
  Calendar,
  Sparkles,
  Search,
  SlidersHorizontal,
  Brain,
  CheckSquare,
  Square,
  Clock,
  Briefcase,
  User,
  Zap,
  MoreVertical
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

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

interface TasksProps {
  tasks: Task[];
  activeDate: string;
  isLoadingTasks: boolean;
  taskForm: {
    title: string;
    deadline: string;
    duration: number;
    importance: "low" | "medium" | "high";
    category: string;
  };
  setTaskForm: React.Dispatch<React.SetStateAction<{
    title: string;
    deadline: string;
    duration: number;
    importance: "low" | "medium" | "high";
    category: string;
  }>>;
  handleCreateTask: (e: React.FormEvent) => Promise<void>;
  handleUpdateTaskStatus: (id: string, currentStatus: "todo" | "in_progress" | "completed") => Promise<void>;
  handleDeleteTask: (id: string) => Promise<void>;
  handleBreakTaskDown: (id: string) => Promise<void>;
  handleToggleSubtask: (taskId: string, subtaskId: string, currentCompleted: boolean) => Promise<void>;
  isBreakingTask: string | null;
}

export default function Tasks({
  tasks,
  activeDate,
  isLoadingTasks,
  taskForm,
  setTaskForm,
  handleCreateTask,
  handleUpdateTaskStatus,
  handleDeleteTask,
  handleBreakTaskDown,
  handleToggleSubtask,
  isBreakingTask
}: TasksProps) {
  // Local filter states
  const [searchTerm, setSearchTerm] = React.useState("");
  const [importanceFilter, setImportanceFilter] = React.useState<string>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");

  // Get distinct categories
  const categories = React.useMemo(() => {
    const list = new Set(tasks.map((t) => t.category).filter(Boolean));
    return Array.from(list);
  }, [tasks]);

  // Filter tasks list
  const filteredTasks = React.useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesImportance = importanceFilter === "all" || t.importance === importanceFilter;
      const matchesCategory = categoryFilter === "all" || t.category === categoryFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "completed" && t.status === "completed") ||
        (statusFilter === "active" && t.status !== "completed") ||
        (statusFilter === "today" && t.deadline === activeDate);
      return matchesSearch && matchesImportance && matchesCategory && matchesStatus;
    });
  }, [tasks, searchTerm, importanceFilter, categoryFilter, statusFilter, activeDate]);

  return (
    <div className="space-y-8 animate-fade-in" id="tasks-root">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 font-sans">Focus backlog</h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">Categorize, break down, and sequence daily tasks</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ADD TASK FORM PANEL (Left 4 Columns) */}
        <div className="lg:col-span-4">
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4 lg:sticky lg:top-6" id="add-task-form">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold font-mono text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-indigo-500" /> Catalog Focus Task
              </h3>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Task Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Write architecture notes, run tests..."
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none transition shadow-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Deadline Target *</label>
                  <input
                    type="date"
                    required
                    value={taskForm.deadline}
                    onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none transition font-mono shadow-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Duration (Mins) *</label>
                  <input
                    type="number"
                    required
                    min={5}
                    value={taskForm.duration}
                    onChange={(e) => setTaskForm({ ...taskForm, duration: parseInt(e.target.value) || 0 })}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none transition font-mono shadow-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Importance *</label>
                  <select
                    value={taskForm.importance}
                    onChange={(e) => setTaskForm({ ...taskForm, importance: e.target.value as any })}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none transition cursor-pointer shadow-sm"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">Category Tag *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Work, Routine, Health..."
                    value={taskForm.category}
                    onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none transition shadow-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2.5 rounded-xl transition cursor-pointer shadow-sm shadow-indigo-100 flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Backlog Item</span>
              </button>
            </form>
          </div>
        </div>

        {/* SEARCH, FILTER, AND TASK LISTING (Right 8 Columns) */}
        <div className="lg:col-span-8 space-y-4">
          {/* SEARCH & FILTERS CONTROLS */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3 justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search backlog..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-xs text-slate-800 placeholder-slate-450 outline-none transition"
              />
            </div>

            {/* Quick Filters Group */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 outline-none cursor-pointer transition shadow-sm"
              >
                <option value="all">All Status</option>
                <option value="active">Active Backlog</option>
                <option value="completed">Completed</option>
                <option value="today">Due Today</option>
              </select>

              {/* Priority Filter */}
              <select
                value={importanceFilter}
                onChange={(e) => setImportanceFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 outline-none cursor-pointer transition shadow-sm"
              >
                <option value="all">All Priorities</option>
                <option value="high">🔴 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>

              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 outline-none cursor-pointer transition shadow-sm"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* TASKS LIST GRID */}
          {isLoadingTasks ? (
            <div className="text-center py-12 bg-white border border-slate-200 rounded-2xl shadow-sm">
              <p className="text-xs text-slate-500 font-mono">Loading focus list...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-800">No matching backlog items found</p>
                <p className="text-[11px] text-slate-500">Refine your search or create a new task in the left catalog panel.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {filteredTasks.map((t) => {
                  const hasSubtasks = t.subtasks && t.subtasks.length > 0;
                  const completedSubtasks = t.subtasks ? t.subtasks.filter((s) => s.completed).length : 0;
                  const totalSubtasksCount = t.subtasks ? t.subtasks.length : 0;

                  return (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-white border border-slate-200 hover:border-slate-300 transition-all rounded-2xl shadow-sm overflow-hidden"
                    >
                      <div className="p-4.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Task summary details */}
                        <div className="flex items-start gap-3.5 flex-1 min-w-0">
                          {/* Circle Status Toggle Action */}
                          <button
                            onClick={() =>
                              handleUpdateTaskStatus(
                                t.id,
                                t.status === "completed" ? "todo" : "completed"
                              )
                            }
                            className={`p-1 rounded-full border transition cursor-pointer shrink-0 mt-0.5 ${
                              t.status === "completed"
                                ? "bg-indigo-50 text-indigo-600 border-indigo-200"
                                : "bg-white text-slate-400 border-slate-200 hover:border-indigo-400"
                            }`}
                          >
                            <CheckSquare className="w-4 h-4" />
                          </button>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                                  t.importance === "high"
                                    ? "bg-rose-50 text-rose-600 border border-rose-100"
                                    : t.importance === "medium"
                                    ? "bg-amber-50 text-amber-700 border border-amber-100"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-100"
                                }`}
                              >
                                {t.importance}
                              </span>
                              {t.category && (
                                <span className="text-[9px] font-mono font-bold text-indigo-700 bg-indigo-50/50 border border-indigo-100/60 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                  {t.category}
                                </span>
                              )}
                              {t.aiRank && (
                                <span className="text-[9px] font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded uppercase flex items-center gap-0.5">
                                  <Sparkles className="w-2.5 h-2.5" /> Rank {t.aiRank}
                                </span>
                              )}
                            </div>

                            <h4
                              className={`text-sm font-semibold font-sans leading-snug break-words ${
                                t.status === "completed" ? "text-slate-400 line-through font-normal" : "text-slate-800"
                              }`}
                            >
                              {t.title}
                            </h4>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 font-mono pt-1">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" /> {t.deadline}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" /> {t.duration} mins effort
                              </span>
                              {hasSubtasks && (
                                <span className="text-indigo-600 font-bold bg-indigo-50 px-1.5 py-0.5 rounded">
                                  {completedSubtasks}/{totalSubtasksCount} subtasks
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 shrink-0 md:justify-end pl-10 md:pl-0">
                          {/* Dropdown status setter buttons */}
                          <div className="flex bg-slate-50 border border-slate-200 rounded-lg p-0.5 shadow-sm">
                            <button
                              onClick={() => handleUpdateTaskStatus(t.id, "todo")}
                              className={`text-[9px] font-mono font-bold px-2 py-1 rounded transition cursor-pointer ${
                                t.status === "todo" ? "bg-white text-slate-800 shadow-sm border border-slate-200/50" : "text-slate-500 hover:text-slate-800"
                              }`}
                            >
                              Todo
                            </button>
                            <button
                              onClick={() => handleUpdateTaskStatus(t.id, "in_progress")}
                              className={`text-[9px] font-mono font-bold px-2 py-1 rounded transition cursor-pointer ${
                                t.status === "in_progress" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"
                              }`}
                            >
                              Active
                            </button>
                            <button
                              onClick={() => handleUpdateTaskStatus(t.id, "completed")}
                              className={`text-[9px] font-mono font-bold px-2 py-1 rounded transition cursor-pointer ${
                                t.status === "completed" ? "bg-white text-emerald-600 shadow-sm border border-slate-200/50" : "text-slate-500 hover:text-slate-800"
                              }`}
                            >
                              Done
                            </button>
                          </div>

                          <button
                            onClick={() => handleBreakTaskDown(t.id)}
                            disabled={isBreakingTask !== null}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200/50 p-1.5 rounded-lg text-xs transition cursor-pointer shrink-0"
                            title="Aura AI Subtask Breakdown"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteTask(t.id)}
                            className="p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition cursor-pointer shrink-0 border border-transparent hover:border-rose-100"
                            title="Delete Task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Expandable Subtask List */}
                      {hasSubtasks && (
                        <div className="bg-slate-50/50 border-t border-slate-100 p-4 pl-12 space-y-2">
                          <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-slate-500">
                            Aura Segmented Subtasks
                          </span>
                          <div className="grid grid-cols-1 gap-1.5">
                            {t.subtasks.map((sub) => (
                              <div
                                key={sub.id}
                                className="flex items-center space-x-2.5 text-xs bg-white p-2 rounded-lg border border-slate-200"
                              >
                                <button
                                  onClick={() => handleToggleSubtask(t.id, sub.id, sub.completed)}
                                  className="text-slate-400 hover:text-indigo-600 cursor-pointer"
                                >
                                  {sub.completed ? (
                                    <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                                  ) : (
                                    <Square className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <span
                                  className={`${
                                    sub.completed ? "text-slate-400 line-through" : "text-slate-700 font-medium"
                                  }`}
                                >
                                  {sub.title}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
