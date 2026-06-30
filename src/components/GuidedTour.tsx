import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  Play, 
  CheckCircle2, 
  BookOpen, 
  Award,
  Zap
} from "lucide-react";

interface TourStep {
  title: string;
  description: string;
  targetId: string | null;
  route: string;
  position: "bottom" | "top" | "left" | "right" | "center";
  motivationalQuote?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to ManageME AI! 🚀",
    description: "Meet Aura, your AI assistant. Aura helps you list your tasks, plan your day, and stay focused.",
    targetId: null,
    route: "/",
    position: "center",
    motivationalQuote: "A journey of a thousand miles begins with a single step."
  },
  {
    title: "Task Backlog 📝",
    description: "Add your tasks here. Set a deadline, duration, and priority to easily build your daily focus list.",
    targetId: "#add-task-form",
    route: "/tasks",
    position: "right",
    motivationalQuote: "Clear your mind by writing down your tasks."
  },
  {
    title: "Hourly Planner 🗓️",
    description: "Set your work hours and click 'Plan My Day' to automatically map your priority tasks to your calendar.",
    targetId: "#planner-timeline-card",
    route: "/planner",
    position: "bottom",
    motivationalQuote: "Block out time for your tasks to secure your focus."
  },
  {
    title: "Dashboard 📊",
    description: "See your progress at a glance. Track completion rates, upcoming deadlines, and check on active goals.",
    targetId: "#metric-cards-container",
    route: "/",
    position: "bottom",
    motivationalQuote: "Track your progress to reach your goals."
  }
];

interface GuidedTourProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GuidedTour({ isOpen, onClose }: GuidedTourProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentStep, setCurrentStep] = useState(0);
  const [highlightRect, setHighlightRect] = useState<DOMRect | null>(null);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [elementVisible, setElementVisible] = useState(false);

  const step = TOUR_STEPS[currentStep];

  // Reset step to 0 whenever tour is opened
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
    }
  }, [isOpen]);

  // Monitor window resize
  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Sync route and search for target element position
  useEffect(() => {
    if (!isOpen) return;

    // Route guard: if step requires a different page, redirect first
    if (location.pathname !== step.route) {
      navigate(step.route);
      setHighlightRect(null);
      setElementVisible(false);
      return;
    }

    let retryCount = 0;
    const maxRetries = 30; // up to 1.5 seconds delay

    const updatePosition = () => {
      if (!step.targetId) {
        setHighlightRect(null);
        setElementVisible(true);
        return;
      }

      const element = document.querySelector(step.targetId);
      if (element) {
        const rect = element.getBoundingClientRect();
        // Check if element has actual layout coordinates
        if (rect.width > 0 && rect.height > 0) {
          setHighlightRect(rect);
          setElementVisible(true);
          
          // Scroll target element into view smoothly if it's off-screen
          const isOffscreen = rect.top < 0 || rect.bottom > window.innerHeight;
          if (isOffscreen) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          return;
        }
      }

      // If element not mounted yet, retry shortly
      if (retryCount < maxRetries) {
        retryCount++;
        setTimeout(updatePosition, 50);
      } else {
        setHighlightRect(null);
        setElementVisible(false);
      }
    };

    // Delay calculation slightly to allow layout calculations to settle
    const timer = setTimeout(updatePosition, 150);

    // Continuous scroll listener to lock highlight during manual scroll
    const handleScroll = () => {
      if (step.targetId) {
        const element = document.querySelector(step.targetId);
        if (element) {
          setHighlightRect(element.getBoundingClientRect());
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isOpen, currentStep, location.pathname, step.targetId, step.route, navigate]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = () => {
    const userEmail = localStorage.getItem("aura_user_email") || "default";
    localStorage.setItem(`aura_tour_completed_${userEmail.toLowerCase().trim()}`, "true");
    onClose();
    // Redirect user to the dashboard
    navigate("/");
  };

  // Build the SVG Overlay Cutout coordinates
  const renderSpotlightMask = () => {
    const padding = 12;
    const rx = (highlightRect && elementVisible) ? Math.max(0, highlightRect.left - padding) : dimensions.width / 2;
    const ry = (highlightRect && elementVisible) ? Math.max(0, highlightRect.top - padding) : dimensions.height / 2;
    const rw = (highlightRect && elementVisible) ? highlightRect.width + padding * 2 : 0;
    const rh = (highlightRect && elementVisible) ? highlightRect.height + padding * 2 : 0;
    const borderRad = (highlightRect && elementVisible) ? 16 : 0; // Rounded cutout corner radius

    // Premium outer overlay path coupled with a rounded internal rect cutout (always structurally aligned!)
    const d = `M 0 0 L ${dimensions.width} 0 L ${dimensions.width} ${dimensions.height} L 0 ${dimensions.height} Z 
            M ${rx + borderRad} ${ry} 
            h ${rw - borderRad * 2} 
            a ${borderRad} ${borderRad} 0 0 1 ${borderRad} ${borderRad} 
            v ${rh - borderRad * 2} 
            a ${borderRad} ${borderRad} 0 0 1 -${borderRad} ${borderRad} 
            h -${rw - borderRad * 2} 
            a ${borderRad} ${borderRad} 0 0 1 -${borderRad} -${borderRad} 
            v -${rh - borderRad * 2} 
            a ${borderRad} ${borderRad} 0 0 1 ${borderRad} -${borderRad} 
            Z`;

    return (
      <motion.path
        animate={{ d }}
        transition={{ type: "spring", stiffness: 180, damping: 24 }}
        fill="rgba(15, 23, 42, 0.72)"
        fillRule="evenodd"
      />
    );
  };

  // Determine Tooltip Coordinate placement based on highlight area
  const getTooltipStyle = () => {
    const tooltipWidth = Math.min(420, dimensions.width - 32);

    // Mobile / Tablet fallback layout: Fixed bottom sheet position for maximum usability
    if (dimensions.width < 768) {
      return {
        x: dimensions.width / 2 - tooltipWidth / 2,
        y: dimensions.height - 430,
        width: tooltipWidth,
      };
    }

    if (!highlightRect || !elementVisible || step.position === "center") {
      return {
        x: dimensions.width / 2 - tooltipWidth / 2,
        y: dimensions.height / 2 - 200,
        width: tooltipWidth,
      };
    }

    const padding = 20;
    const tooltipHeight = 395; // Safe upper-bound estimate of overall height with quotes and controls

    let left = highlightRect.left + highlightRect.width / 2 - tooltipWidth / 2;
    // Boundary check for horizontal bounds
    if (left < 16) left = 16;
    if (left + tooltipWidth > dimensions.width - 16) {
      left = dimensions.width - tooltipWidth - 16;
    }

    let top = highlightRect.bottom + padding;

    // Check if showing at the bottom overflows the window height
    if (step.position === "top" || (top + tooltipHeight > dimensions.height && highlightRect.top > tooltipHeight + padding)) {
      top = highlightRect.top - tooltipHeight - padding;
    }

    // Fallback boundary checks for top
    if (top < 16) top = highlightRect.bottom + padding;

    // Rigid viewport clamp to ensure the card is NEVER pushed below the visible area
    const maxTop = dimensions.height - tooltipHeight - 24;
    top = Math.max(16, Math.min(top, maxTop >= 16 ? maxTop : 16));

    return {
      x: left,
      y: top,
      width: tooltipWidth,
    };
  };

  const progressPercentage = ((currentStep + 1) / TOUR_STEPS.length) * 100;
  const tooltipCoords = getTooltipStyle();

  return (
    <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none">
      {/* SVG Background Dim Overlay Mask with absolute click capture */}
      <svg className="absolute inset-0 w-full h-full pointer-events-auto">
        {renderSpotlightMask()}
      </svg>

      {/* Interactive Highlight Border Pulse Ring */}
      <AnimatePresence>
        {highlightRect && elementVisible && (
          <motion.div
            initial={{ 
              opacity: 0, 
              scale: 0.95,
              x: highlightRect.left - 12,
              y: highlightRect.top - 12,
              width: highlightRect.width + 24,
              height: highlightRect.height + 24,
            }}
            animate={{ 
              opacity: 1, 
              scale: 1,
              outline: "3px solid #6366f1",
              outlineOffset: "8px",
              boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.1), 0 0 25px 5px rgba(99, 102, 241, 0.4)",
              x: highlightRect.left - 12,
              y: highlightRect.top - 12,
              width: highlightRect.width + 24,
              height: highlightRect.height + 24,
            }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 150, damping: 22 }}
            style={{
              position: "fixed",
              left: 0,
              top: 0,
              borderRadius: "18px",
              pointerEvents: "none",
              zIndex: 49,
            }}
          />
        )}
      </AnimatePresence>

      {/* Tooltip Content Dialog Box */}
      <motion.div 
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          width: `${tooltipCoords.width}px`,
          zIndex: 50,
        }}
        animate={{
          x: tooltipCoords.x,
          y: tooltipCoords.y,
        }}
        transition={{ type: "spring", stiffness: 150, damping: 22 }}
        className="pointer-events-auto"
      >
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 15, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -15, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
          className="w-full bg-white border-2 border-indigo-150 rounded-2xl shadow-2xl p-5 relative flex flex-col justify-between overflow-hidden"
        >
          {/* Top Decorative Sparkles Banner */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600"></div>

          {/* Header row */}
          <div className="flex justify-between items-start gap-3 mt-1">
            <span className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full shrink-0">
              <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
              <span>Aura Companion Tour</span>
            </span>

            <span className="text-xs font-mono text-slate-400 font-bold">
              {currentStep + 1} / {TOUR_STEPS.length}
            </span>
          </div>

          {/* Content */}
          <div className="space-y-3 mt-3 overflow-y-auto max-h-[160px] md:max-h-[220px] pr-1">
            <h3 className="text-base font-bold text-slate-800 font-sans tracking-tight">
              {step.title}
            </h3>
            
            <p className="text-xs text-slate-600 leading-relaxed font-sans font-medium">
              {step.description}
            </p>

            {/* Quote of Motivation */}
            {step.motivationalQuote && (
              <div className="bg-slate-50 border-l-4 border-indigo-500 p-2.5 rounded-r-lg mt-2 flex items-start gap-1.5">
                <Zap className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                <p className="text-[10.5px] italic text-slate-500 font-sans leading-normal">
                  &ldquo;{step.motivationalQuote}&rdquo;
                </p>
              </div>
            )}
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden border border-slate-200/50">
            <div 
              className="bg-indigo-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>

          {/* Footer Controls Row */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
            <button
              onClick={handleSkip}
              className="text-xs text-slate-400 hover:text-slate-600 font-semibold transition cursor-pointer"
            >
              Skip Tutorial
            </button>

            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <button
                  onClick={handleBack}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold py-1.5 px-3 rounded-lg transition inline-flex items-center gap-1 cursor-pointer shadow-sm"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}

              <button
                onClick={handleNext}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold py-2 px-4 rounded-lg transition inline-flex items-center gap-1 cursor-pointer shadow-md shadow-indigo-100"
              >
                <span>{currentStep === TOUR_STEPS.length - 1 ? "Get Started" : "Next"}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
