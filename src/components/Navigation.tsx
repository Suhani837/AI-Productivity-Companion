import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  CheckCircle,
  Brain,
  Calendar,
  Target,
  Settings,
  Menu,
  X,
  Sparkles
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface NavigationProps {
  userProfile: { name: string; email: string };
  setIsAuthModalOpen: (open: boolean) => void;
  activeDate: string;
}

export default function Navigation({ userProfile, setIsAuthModalOpen, activeDate }: NavigationProps) {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutGrid },
    { name: "Tasks Backlog", path: "/tasks", icon: CheckCircle },
    { name: "AI Planner", path: "/planner", icon: Brain },
    { name: "Calendar", path: "/calendar", icon: Calendar },
    { name: "Goals & Habits", path: "/goals", icon: Target },
    { name: "Settings", path: "/settings", icon: Settings }
  ];

  const handleLinkClick = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* DESKTOP SIDEBAR PANEL */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200 h-screen fixed top-0 left-0 z-30">
        {/* Brand / Logo Section */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 bg-indigo-600 text-white rounded-xl flex items-center justify-center font-extrabold shadow-md shadow-indigo-100">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h1 className="text-xs font-bold text-slate-800 tracking-tight font-sans">ManageME AI</h1>
              <p className="text-[9px] font-mono font-bold text-indigo-600 tracking-wider uppercase">Productivity Engine</p>
            </div>
          </div>
        </div>

        {/* Navigation Items List */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition duration-150 ${
                  isActive
                    ? "bg-indigo-50/70 text-indigo-700 font-bold border border-indigo-100/50"
                    : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User profile footer bar */}
        <div className="p-4 border-t border-slate-100">
          <button
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full flex items-center space-x-3 p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 transition text-left cursor-pointer shadow-sm"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-600 font-extrabold relative overflow-hidden shrink-0">
              {userProfile.email === "kucchalsuhani1027@gmail.com" ? (
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256"
                  alt="Suhani Kuchhal"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs uppercase font-sans">{userProfile.name?.charAt(0)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-800 truncate font-sans">{userProfile.name}</h4>
              <p className="text-[9px] text-slate-400 font-mono truncate">{userProfile.email}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER BAR */}
      <header className="lg:hidden bg-white border-b border-slate-200 fixed top-0 left-0 right-0 h-16 z-40 flex items-center justify-between px-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 bg-indigo-600 text-white rounded-lg flex items-center justify-center font-extrabold shadow-md">
            <Sparkles className="w-4.5 h-4.5 text-amber-300" />
          </div>
          <div>
            <h1 className="text-xs font-bold text-slate-800 tracking-tight font-sans">ManageME AI</h1>
            <p className="text-[9px] font-mono text-indigo-600">Simulating: {activeDate}</p>
          </div>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1.5 hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-600 cursor-pointer"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* MOBILE DRAWER OVERLAY */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />

            {/* Sidebar menu drawer */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="absolute top-0 bottom-0 left-0 w-64 bg-white border-r border-slate-200 flex flex-col pt-16"
            >
              <nav className="flex-1 px-4 py-6 space-y-1">
                {menuItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={handleLinkClick}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition duration-150 ${
                        isActive
                          ? "bg-indigo-50 text-indigo-700 font-bold"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-slate-100">
                <button
                  onClick={() => {
                    setIsAuthModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center space-x-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-left cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 font-extrabold relative overflow-hidden">
                    {userProfile.email === "kucchalsuhani1027@gmail.com" ? (
                      <img
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256"
                        alt="Suhani Kuchhal"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs uppercase font-sans">{userProfile.name?.charAt(0)}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-semibold text-slate-800 truncate font-sans">{userProfile.name}</h4>
                    <p className="text-[9px] text-slate-500 font-mono truncate">{userProfile.email}</p>
                  </div>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
