import * as React from "react";
import {
  Calendar as CalendarIcon,
  Lock,
  Plus,
  Trash2,
  Edit3,
  Globe,
  AlertTriangle,
  RefreshCw,
  LogOut,
  SlidersHorizontal
} from "lucide-react";
import { motion } from "motion/react";

interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime: string };
  end: { dateTime: string };
}

interface CalendarProps {
  googleCalendarEvents: CalendarEvent[];
  isFetchingCalendar: boolean;
  isCalendarConnected: boolean;
  calendarSource: string;
  activeDate: string;
  googleToken: string | null;
  handleClearGoogleToken: () => void;
  manualTokenInput: string;
  setManualTokenInput: React.Dispatch<React.SetStateAction<string>>;
  handleSaveManualToken: (token: string) => void;
  handleOpenCreateCalendarEvent: () => void;
  handleOpenEditCalendarEvent: (ev: CalendarEvent) => void;
  handleDeleteCalendarEvent: (id: string, summary: string) => Promise<void>;
}

export default function Calendar({
  googleCalendarEvents,
  isFetchingCalendar,
  isCalendarConnected,
  calendarSource,
  activeDate,
  googleToken,
  handleClearGoogleToken,
  manualTokenInput,
  setManualTokenInput,
  handleSaveManualToken,
  handleOpenCreateCalendarEvent,
  handleOpenEditCalendarEvent,
  handleDeleteCalendarEvent
}: CalendarProps) {
  return (
    <div className="space-y-8 animate-fade-in" id="calendar-root">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 font-sans">Calendar Synchronization</h2>
        <p className="text-xs text-slate-500 font-mono mt-0.5">Integrate Google Calendar API endpoints & schedule custom timeblocks</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* PROVIDER CONTROLS PANEL (Left 4 Columns) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4" id="calendar-gateway-card">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold font-mono text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-indigo-500" /> API Gateway Controller
              </h3>
            </div>

            {/* Connection State Info card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-500 font-semibold uppercase">Channel Status</span>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase ${
                  isCalendarConnected
                    ? "bg-emerald-50 text-emerald-600 border-emerald-200 animate-pulse"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}>
                  {isCalendarConnected ? "Linked" : "No Session"}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-800">
                  {calendarSource === "google" ? "Google Calendar API Connection" : "Local Sync Mode Active"}
                </p>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Aura partitions your calendars dynamically. Link a Google OAuth user session or provide a custom authorization bearer below.
                </p>
              </div>

              {googleToken && (
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-[9px] font-mono text-slate-400 max-w-[130px] truncate">Token: {googleToken}</span>
                  <button
                    onClick={handleClearGoogleToken}
                    className="text-[10px] text-rose-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" /> Unlink
                  </button>
                </div>
              )}
            </div>

            {/* Link Manual Token */}
            {!googleToken && (
              <div className="space-y-2.5 pt-1">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block">OAuth Bearer Token Bypass</label>
                  <input
                    type="text"
                    placeholder="Enter manual Bearer token..."
                    value={manualTokenInput}
                    onChange={(e) => setManualTokenInput(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-450 outline-none transition font-mono shadow-sm"
                  />
                </div>
                <button
                  onClick={() => manualTokenInput.trim() && handleSaveManualToken(manualTokenInput.trim())}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 rounded-xl transition cursor-pointer shadow-sm"
                >
                  Link Account Credentials
                </button>
              </div>
            )}

            {/* Configure Event Button */}
            <button
              onClick={handleOpenCreateCalendarEvent}
              className="w-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4 text-slate-500" />
              <span>Configure Custom Event</span>
            </button>
          </div>
        </div>

        {/* TODAY'S CALENDAR EVENT LIST (Right 8 Columns) */}
        <div className="lg:col-span-8">
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 font-sans flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-indigo-500" /> Calendared Events
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">Retrieved items for {activeDate}</p>
              </div>
              <span className="text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-600 px-2 py-1 rounded-full">
                {googleCalendarEvents.length} Events
              </span>
            </div>

            {isFetchingCalendar ? (
              <div className="text-center py-12">
                <RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500 font-mono">Fetching Google Calendar events...</p>
              </div>
            ) : googleCalendarEvents.length === 0 ? (
              <div className="text-center py-16 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <CalendarIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs text-slate-500">No events logged on {activeDate}.</p>
                <p className="text-[11px] text-slate-450 mt-1">Configure manual events or link OAuth above to sync endpoints.</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {googleCalendarEvents.map((ev) => {
                  const hasStart = ev.start && ev.start.dateTime;
                  const hasEnd = ev.end && ev.end.dateTime;
                  const formattedTime = hasStart
                    ? `${ev.start.dateTime.split("T")[1]?.substring(0, 5) || ""} - ${ev.end?.dateTime?.split("T")[1]?.substring(0, 5) || ""}`
                    : "All Day event";

                  return (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200 transition hover:border-slate-300 shadow-sm"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-white text-slate-600 border border-slate-200 px-2 py-0.5 rounded-md shadow-sm">
                            {formattedTime}
                          </span>
                        </div>
                        <h4 className="font-semibold text-slate-800 text-sm mt-2 font-sans">{ev.summary}</h4>
                        {ev.description && (
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{ev.description}</p>
                        )}
                      </div>

                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={() => handleOpenEditCalendarEvent(ev)}
                          className="p-1.5 hover:bg-white text-slate-400 hover:text-indigo-600 border border-transparent hover:border-slate-200 rounded-lg transition cursor-pointer"
                          title="Edit calendar block"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCalendarEvent(ev.id, ev.summary)}
                          className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-transparent hover:border-rose-100 rounded-lg transition cursor-pointer"
                          title="Delete event"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
}
