"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Home,
  Settings,
  Upload,
  User,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

/**
 * Integrated from 21st.dev MCP component:
 * Animated Progress Stepper [id: 28558] by shadcnspace (stepper-03)
 * Extended with reusable PipelineStepper for FactoryGPT Milestone 1 stages.
 */

export type StepperNodeStatus = "completed" | "active" | "upcoming" | "error";

export interface PipelineStepNode {
  id: string;
  title: string;
  icon: LucideIcon;
  status: StepperNodeStatus;
  subtitle?: string;
}

export interface PipelineStepperProps {
  steps: PipelineStepNode[];
  selectedIndex?: number;
  onSelectStep?: (index: number) => void;
  className?: string;
}

export function PipelineStepper({
  steps,
  selectedIndex,
  onSelectStep,
  className,
}: PipelineStepperProps) {
  const prefersReducedMotion = useReducedMotion();
  const count = Math.max(1, steps.length);

  // Determine the furthest active/completed/error index for the spring progress bar
  let progressIndex = 0;
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].status !== "upcoming") {
      progressIndex = i;
    }
  }

  const progress = count > 1 ? progressIndex / (count - 1) : 0;
  const edgePct = 100 / (2 * count);
  const spanPct = 100 - 2 * edgePct;

  return (
    <div className={cn("relative w-full", className)}>
      {/* Base rail */}
      {count > 1 && (
        <>
          <div
            aria-hidden="true"
            className="absolute top-5 h-0.5 rounded-full bg-border"
            style={{ left: `${edgePct}%`, right: `${edgePct}%` }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute top-5 h-0.5 origin-left rounded-full bg-primary"
            style={{ left: `${edgePct}%`, right: `${edgePct}%` }}
            initial={false}
            animate={{ scaleX: progress }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 120, damping: 20 }
            }
          />
          <motion.span
            aria-hidden="true"
            className="absolute size-2.5 rounded-full border-2 border-card bg-primary shadow-xs"
            style={{ top: 21, x: "-50%", y: "-50%" }}
            initial={false}
            animate={{ left: `${edgePct + progress * spanPct}%` }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 160, damping: 24 }
            }
          />
        </>
      )}

      <div className="relative flex items-start justify-between gap-2">
        {steps.map((step, index) => {
          const isCompleted = step.status === "completed";
          const isActive = step.status === "active";
          const isError = step.status === "error";
          const isSelected = selectedIndex === index;
          const StepIcon = step.icon;

          return (
            <div
              key={step.id}
              className="flex flex-1 flex-col items-center gap-2 text-center"
            >
              <button
                type="button"
                onClick={() => onSelectStep?.(index)}
                aria-current={isActive ? "step" : undefined}
                aria-label={`${step.title} (${step.status})`}
                className={cn(
                  "group relative z-10 flex size-10 items-center justify-center rounded-full transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  onSelectStep ? "cursor-pointer" : "cursor-default",
                )}
              >
                <span
                  className={cn(
                    "absolute inset-0 rounded-full border transition-colors duration-300",
                    isError
                      ? "border-red-600 bg-red-600"
                      : isCompleted
                        ? "border-emerald-600 bg-emerald-600"
                        : isActive
                          ? "border-primary bg-primary"
                          : "border-border bg-muted group-hover:bg-muted/80",
                    isSelected &&
                      "ring-2 ring-primary/35 ring-offset-2 ring-offset-card",
                  )}
                />

                {isActive && !prefersReducedMotion && (
                  <motion.span
                    className="absolute inset-0 rounded-full ring-2 ring-primary/45"
                    initial={{ scale: 1, opacity: 0.9 }}
                    animate={{
                      scale: [1, 1.42, 1],
                      opacity: [0.9, 0.15, 0.9],
                    }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      repeatType: "mirror",
                      ease: "easeInOut",
                    }}
                  />
                )}

                <motion.div
                  className="relative flex items-center justify-center"
                  animate={{ scale: isActive ? 1.08 : 1 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 320, damping: 18 }
                  }
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isError ? (
                      <motion.span
                        key="error"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 22,
                        }}
                        className="flex items-center justify-center text-white"
                      >
                        <AlertCircle className="size-4.5" />
                      </motion.span>
                    ) : isCompleted ? (
                      <motion.span
                        key="check"
                        initial={{ scale: 0, rotate: -90, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        exit={{ scale: 0, rotate: 90, opacity: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 22,
                        }}
                        className="flex items-center justify-center text-white"
                      >
                        <Check className="size-4.5" strokeWidth={2.75} />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="icon"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 22,
                        }}
                        className="flex items-center justify-center"
                      >
                        <StepIcon
                          className={cn(
                            "size-4.5",
                            isActive ? "text-white" : "text-muted-foreground",
                          )}
                        />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>
              </button>

              <div className="space-y-0.5">
                <div
                  className={cn(
                    "text-xs font-semibold transition-colors duration-200",
                    isError
                      ? "text-red-700"
                      : isActive || isCompleted
                        ? "text-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  {step.title}
                </div>
                {step.subtitle && (
                  <div className="font-mono text-[10.5px] text-muted-foreground">
                    {step.subtitle}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Preserved original default Stepper03 export from 21st.dev */
interface Step {
  title: string;
  icon: LucideIcon;
  content: string;
}

const demoSteps: Step[] = [
  { title: "Account", icon: User, content: "Account details are here" },
  { title: "Profile", icon: Settings, content: "Profile settings are here" },
  { title: "Upload", icon: Upload, content: "Upload your files here" },
  { title: "Done", icon: Home, content: "Everything is ready" },
];

export default function Stepper03() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="flex flex-col gap-6 rounded-xl border border-border bg-background p-6">
        <PipelineStepper
          steps={demoSteps.map((s, idx) => ({
            id: s.title,
            title: s.title,
            icon: s.icon,
            status:
              idx < activeStep
                ? "completed"
                : idx === activeStep
                  ? "active"
                  : "upcoming",
          }))}
          selectedIndex={activeStep}
          onSelectStep={setActiveStep}
        />
        <Separator />
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setActiveStep((p) => Math.max(0, p - 1))}
            disabled={activeStep === 0}
          >
            <ChevronLeft />
            Back
          </Button>
          <p className="text-sm text-muted-foreground">
            Step {activeStep + 1} of {demoSteps.length}
          </p>
          <Button
            onClick={() =>
              setActiveStep((p) => Math.min(demoSteps.length - 1, p + 1))
            }
            disabled={activeStep === demoSteps.length - 1}
          >
            Continue
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
