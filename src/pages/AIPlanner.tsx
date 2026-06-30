import * as React from "react";
import {
  Calendar,
  Sparkles,
  CheckCircle,
  Clock,
  TrendingUp,
  AlertTriangle,
  Lock
} from "lucide-react";
import { motion } from "motion/react";

interface ScheduleItem {
  time: string;
  taskTitle: string;
  duration: number;
  category: string;
}

interface RankedTask {
  taskId: string;
  rank: number;
  title: string;
  urgencyReason: string;
}

interface DailySchedule {
  date: string;
  items: ScheduleItem[];
  riskLevel?: string;
  riskAnalysis?: string;
  nextAction?: string;
  regeneratedAt: string;
  rankedTasks?: RankedTask[];
}

interface AIPlannerProps {
  workHours: { start: string; end: string };
  setWorkHours: React.Dispatch<React.SetStateAction<{ start: string; end: string }>>;
  schedule: DailySchedule | null;
  handleAIGenerateSchedule: () => Promise<void>;
  isGeneratingSchedule: boolean;
  handleOpenCalendarPreview: () => Promise<void>;
}

export default function AIPlanner({
  workHours,
  setWorkHours,
  schedule,
  handleAIGenerateSchedule,
  isGeneratingSchedule,
  handleOpenCalendarPreview
}: AIPlannerProps) {
  return (
    <div className="space-y-8 animate-fade-in" id="ai-planner-root">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 font-sans">Aura AI Planner</h2>
        <p className="text-xs text-slate-500 font-mono mt-0.5">Chronologically optimized hourly schedule blueprint & predictive priority sequencing</p>
      </div>

      {/* DAILY SCHEDULE TIMELINE SECTION */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6" id="planner-timeline-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-800 font-sans flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" /> Daily Timeline Strategy
            </h3>
            <p className="text-xs text-slate-500 font-mono mt-0.5">Custom work hours bounds analyzer</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-sm">
              <span className="text-[10px] font-mono text-slate-400 mr-2 uppercase font-bold">Hours:</span>
              <input
                type="text"
                value={workHours.start}
                onChange={(e) => setWorkHours({ ...workHours, start: e.target.value })}
                className="w-14 bg-transparent text-center font-mono text-xs text-slate-700 border-none focus:outline-none"
              />
              <span className="text-slate-400 text-xs">-</span>
              <input
                type="text"
                value={workHours.end}
                onChange={(e) => setWorkHours({ ...workHours, end: e.target.value })}
                className="w-14 bg-transparent text-center font-mono text-xs text-slate-700 border-none focus:outline-none"
              />
            </div>

            <button
              onClick={handleAIGenerateSchedule}
              disabled={isGeneratingSchedule}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl transition cursor-pointer disabled:opacity-50 inline-flex items-center space-x-1 shadow-sm shadow-indigo-100"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{isGeneratingSchedule ? "Optimizing plan..." : "Plan My Day"}</span>
            </button>
          </div>
        </div>

        {schedule ? (
          <div className="mt-6 space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-3">
              <span className="font-mono">Timeline Date: {schedule.date}</span>
              <span className="font-mono text-slate-450">
                Generated: {schedule.regeneratedAt ? new Date(schedule.regeneratedAt).toLocaleTimeString() : ""}
              </span>
            </div>

            {/* AURA AI PLANNER INSIGHTS SECTION */}
            {(schedule.riskLevel || schedule.nextAction || (schedule.rankedTasks && schedule.rankedTasks.length > 0)) && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h4 className="text-xs font-bold font-mono text-indigo-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Aura AI Planner Insights
                  </h4>

                  {schedule.riskLevel && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-mono">Risk Level:</span>
                      <span className={`text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full border ${
                        schedule.riskLevel.toLowerCase() === "high"
                          ? "bg-rose-50 text-rose-600 border-rose-200"
                          : schedule.riskLevel.toLowerCase() === "medium"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}>
                        {schedule.riskLevel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Immediate Next Action Hero */}
                {schedule.nextAction && (
                  <div className="bg-gradient-to-r from-indigo-50/50 to-slate-50/50 border border-indigo-150 rounded-xl p-4 flex items-start gap-3 shadow-sm">
                    <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600 mt-0.5">
                      <CheckCircle className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <span className="text-[10px] font-bold font-mono text-indigo-700 uppercase tracking-wider">AI Suggested Next Action</span>
                      <p className="text-sm font-semibold text-slate-850 mt-0.5">{schedule.nextAction}</p>
                    </div>
                  </div>
                )}

                {/* Risk Analysis Explanation */}
                {schedule.riskAnalysis && (
                  <p className="text-xs text-slate-600 italic pl-1.5 leading-relaxed border-l-2 border-slate-300">
                    &ldquo;{schedule.riskAnalysis}&rdquo;
                  </p>
                )}

                {/* Ranked Tasks Section */}
                {schedule.rankedTasks && schedule.rankedTasks.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">AI Rank Priority Queue</span>
                    <div className="grid grid-cols-1 gap-2.5">
                      {schedule.rankedTasks.map((ranked) => (
                        <div key={ranked.taskId} className="bg-white border border-slate-200 shadow-sm rounded-xl p-3.5 flex items-start gap-3 justify-between">
                          <div className="flex items-start gap-2.5">
                            <div className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-mono text-[10px] font-bold border border-indigo-100 shrink-0 mt-0.5">
                              {ranked.rank}
                            </div>
                            <div>
                              <h5 className="text-xs font-semibold text-slate-800">{ranked.title}</h5>
                              <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">{ranked.urgencyReason}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Daily Timeline */}
            <div className="relative pl-6 border-l border-indigo-100 space-y-6 pt-2">
              {schedule.items.map((item, idx) => (
                <div key={idx} className="relative">
                  {/* Bullet tracker node */}
                  <div className="absolute -left-[31px] top-1 w-4.5 h-4.5 rounded-full bg-white border-2 border-indigo-500 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400"></div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 transition">
                    <div>
                      <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-100">
                        {item.time}
                      </span>
                      <h4 className="text-sm font-semibold text-slate-800 mt-2">{item.taskTitle}</h4>
                    </div>

                    <div className="flex items-center space-x-3 mt-2 sm:mt-0">
                      <span className="text-xs text-slate-500 font-mono">{item.duration} mins effort</span>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200">
                        {item.category}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Calendar Sync Hook buttons Block */}
            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-center bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/40">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-indigo-850 font-mono">Google Calendar Link Preview</h4>
                <p className="text-[10px] text-slate-500">Prepare Aura schedule segments to integrate with real endpoints.</p>
              </div>

              <button
                onClick={handleOpenCalendarPreview}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold bg-indigo-600 text-white px-3.5 py-1.5 rounded-lg hover:bg-indigo-700 transition cursor-pointer shadow-sm shadow-indigo-100"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Configure Calendar Hooks</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500">No active daily plan generated.</p>
            <p className="text-[11px] text-slate-450 mt-1">Click the <strong className="text-indigo-600">Plan My Day</strong> button above to sequence your backlog tasks.</p>
          </div>
        )}
      </div>
    </div>
  );
}
