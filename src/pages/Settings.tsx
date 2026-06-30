import * as React from "react";
import {
  User,
  Calendar,
  Clock,
  LogOut,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  Shield,
  HelpCircle,
  Mail
} from "lucide-react";

interface SettingsProps {
  activeDate: string;
  setActiveDate: (date: string) => void;
  workHours: { start: string; end: string };
  setWorkHours: React.Dispatch<React.SetStateAction<{ start: string; end: string }>>;
  userProfile: { email: string; name: string };
  setIsAuthModalOpen: (open: boolean) => void;
  handleSignOut: () => void;
  googleToken: string | null;
  handleClearGoogleToken: () => void;
  onReplayTutorial: () => void;
}

export default function Settings({
  activeDate,
  setActiveDate,
  workHours,
  setWorkHours,
  userProfile,
  setIsAuthModalOpen,
  handleSignOut,
  googleToken,
  handleClearGoogleToken,
  onReplayTutorial
}: SettingsProps) {
  return (
    <div className="space-y-8 animate-fade-in" id="settings-root">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 font-sans">System Configuration</h2>
        <p className="text-xs text-slate-500 font-mono mt-0.5">Customize workspace parameters, simulation bounds, and linked user sessions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column (Profile summary & Account) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 text-center space-y-4">
            <div className="mx-auto w-20 h-20 rounded-full bg-indigo-50 border border-indigo-150 flex items-center justify-center text-indigo-600 relative overflow-hidden shadow-sm">
              {userProfile.email === "kucchalsuhani1027@gmail.com" ? (
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256"
                  alt="Suhani Kuchhal"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-extrabold font-sans uppercase">
                  {userProfile.name?.charAt(0) || userProfile.email?.charAt(0) || "U"}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800 font-sans">{userProfile.name}</h3>
              <p className="text-xs text-slate-500 font-mono flex items-center justify-center gap-1">
                <Mail className="w-3 h-3" /> {userProfile.email}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="w-full bg-indigo-50 hover:bg-indigo-100/70 border border-indigo-150 text-indigo-700 font-bold text-xs py-2.5 rounded-xl transition cursor-pointer shadow-sm"
              >
                Switch Google Account
              </button>
              <button
                onClick={handleSignOut}
                className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold text-xs py-2.5 rounded-xl transition cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Reset Workspace Session</span>
              </button>
            </div>
          </div>

          {/* Onboarding Tour Replay Card */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <HelpCircle className="w-4 h-4 text-indigo-500" />
              <h4 className="text-xs font-bold font-mono text-slate-700 uppercase tracking-wider">Onboarding System</h4>
            </div>
            <p className="text-[11px] text-slate-500 leading-normal font-sans text-left">
              Need a refresher on how Aura organizes your tasks and chronological blueprints? Replay the guided game-like tutorial.
            </p>
            <button
              onClick={onReplayTutorial}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2.5 rounded-xl transition cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Replay Guided Tutorial</span>
            </button>
          </div>
        </div>

        {/* Right column (Workspace preferences) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-sans border-b border-slate-100 pb-3 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-indigo-500" /> Workspace Settings
            </h3>

            {/* Target active date simulator */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" /> Simulation Focus Date
                </label>
                <p className="text-[11px] text-slate-500 leading-normal font-sans">
                  Choose the target day you want to view, schedule, and plan for. Task filters will partition database content relative to this date.
                </p>
                <input
                  type="date"
                  value={activeDate}
                  onChange={(e) => e.target.value && setActiveDate(e.target.value)}
                  className="w-full max-w-[240px] bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none transition font-mono shadow-sm mt-1"
                />
              </div>

              {/* Work bounds threshold hours */}
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" /> Chronological Bounds
                </label>
                <p className="text-[11px] text-slate-500 leading-normal font-sans">
                  Specify your regular active block hours boundaries. The Aura planner fits schedule intervals chronologically within these targets.
                </p>
                <div className="flex items-center space-x-2 mt-1">
                  <input
                    type="text"
                    value={workHours.start}
                    onChange={(e) => setWorkHours({ ...workHours, start: e.target.value })}
                    className="w-16 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-2.5 py-2 text-center font-mono text-xs text-slate-800 outline-none transition shadow-sm"
                  />
                  <span className="text-slate-400 text-xs">to</span>
                  <input
                    type="text"
                    value={workHours.end}
                    onChange={(e) => setWorkHours({ ...workHours, end: e.target.value })}
                    className="w-16 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-2.5 py-2 text-center font-mono text-xs text-slate-800 outline-none transition shadow-sm"
                  />
                </div>
              </div>
            </div>

            {/* API integrations list */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-800 font-sans flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-indigo-500" /> API Connections
              </h4>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-800">Google Workspace Integrations</p>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Sync chronological blueprints with your genuine personal calendars securely.
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  {googleToken ? (
                    <button
                      onClick={handleClearGoogleToken}
                      className="bg-white hover:bg-slate-50 text-rose-600 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      Clear Credentials
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold">Not Connected</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
