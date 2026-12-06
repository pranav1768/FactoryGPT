import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  type ElementType,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { SPRING_LAYOUT } from "@/components/ui/animated-sidebar-utils/ease";
import { cn } from "@/lib/utils";

export interface SharedLayoutBgProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  inset?: number;
  pillClassName?: string;
  pillContainerClassName?: string;
  children?: ReactNode;
}

export const SharedLayoutBg = forwardRef<HTMLElement, SharedLayoutBgProps>(
  function SharedLayoutBg(
    {
      as: Component = "div",
      inset = 0,
      pillClassName,
      pillContainerClassName,
      className,
      children,
      onMouseMove,
      onMouseLeave,
      ...props
    },
    forwardedRef,
  ) {
    const containerRef = useRef<HTMLElement | null>(null);
    const reduce = useReducedMotion() ?? false;
    const [hoverRect, setHoverRect] = useState<{
      top: number;
      height: number;
    } | null>(null);

    const setRef = useCallback(
      (node: HTMLElement | null) => {
        containerRef.current = node;
        if (typeof forwardedRef === "function") {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef],
    );

    const handleMouseMove = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        onMouseMove?.(event);
        const container = containerRef.current;
        if (!container) return;
        const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(
          "[data-slot='sidebar-menu-item']",
        );
        if (!target || !container.contains(target)) {
          setHoverRect(null);
          return;
        }
        const cRect = container.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        setHoverRect({
          top: tRect.top - cRect.top + inset,
          height: Math.max(0, tRect.height - inset * 2),
        });
      },
      [inset, onMouseMove],
    );

    const handleMouseLeave = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        onMouseLeave?.(event);
        setHoverRect(null);
      },
      [onMouseLeave],
    );

    return (
      <Component
        {...props}
        ref={setRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn("relative", className)}
      >
        {hoverRect ? (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: 1,
              y: hoverRect.top,
              height: hoverRect.height,
            }}
            transition={reduce ? { duration: 0 } : SPRING_LAYOUT}
            style={{ left: inset, right: inset }}
            className={cn(
              "pointer-events-none absolute top-0 z-0",
              pillContainerClassName,
              pillClassName,
            )}
          />
        ) : null}
        {children}
      </Component>
    );
  },
);
