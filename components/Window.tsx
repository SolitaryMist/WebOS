import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, ReactNode } from 'react';
import { X, Minus, Maximize2 } from 'lucide-react';
import { WindowState, Position } from '../types';

interface WindowProps {
  window: WindowState;
  children: ReactNode;
  isActive: boolean;
  dockAnchor: Position | null;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
  onCloseComplete: (id: string) => void;
  onMinimize: (id: string) => void;
  onMinimizeComplete: (id: string) => void;
  onMaximizeToggle: (id: string) => void;
  onAnimationSettled: (id: string) => void;
  onUpdatePosition: (id: string, pos: Position) => void;
}

const OPEN_DURATION = 520;
const CLOSE_DURATION = 480;
const DOCK_HALF_WIDTH = 24;

const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t);
const easeInOutSine = (t: number): number => 0.5 * (1 - Math.cos(Math.PI * t));
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/**
 * Exact 2D projective homography (CSS matrix3d) mapping rectangle (0,0)-(W,H)
 * to any convex trapezoid (x0,y0), (x1,y1), (x2,y2), (x3,y3) with zero cropping.
 */
const computeTrapezoidMatrix3d = (
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number
): string => {
  const dx1 = x1 - x2;
  const dy1 = y1 - y2;
  const dx2 = x3 - x2;
  const dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;

  if (Math.abs(det) < 1e-6 || w < 1 || h < 1) {
    return 'none';
  }

  const g = (sx * dy2 - dx2 * sy) / det;
  const hv = (dx1 * sy - sx * dy1) / det;

  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + hv * x3;
  const c = x0;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + hv * y3;
  const f = y0;

  const A = a / w;
  const B = b / h;
  const C = c;
  const D = d / w;
  const E = e / h;
  const F = f;
  const G = g / w;
  const H = hv / h;

  return `matrix3d(${A.toFixed(6)}, ${D.toFixed(6)}, 0, ${G.toFixed(
    8
  )}, ${B.toFixed(6)}, ${E.toFixed(6)}, 0, ${H.toFixed(
    8
  )}, 0, 0, 1, 0, ${C.toFixed(3)}, ${F.toFixed(3)}, 0, 1)`;
};

const Window: React.FC<WindowProps> = ({
  window: win,
  children,
  isActive,
  dockAnchor,
  onFocus,
  onClose,
  onCloseComplete,
  onMinimize,
  onMinimizeComplete,
  onMaximizeToggle,
  onAnimationSettled,
  onUpdatePosition,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isBoundsAnimating, setIsBoundsAnimating] = useState(false);

  const outerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const prevMaximizedRef = useRef(win.isMaximized);

  const geomRef = useRef({
    pos: win.position,
    size: win.size,
    anchor: dockAnchor,
    isActive,
  });
  geomRef.current = {
    pos: win.position,
    size: win.size,
    anchor: dockAnchor,
    isActive,
  };

  useEffect(() => {
    if (prevMaximizedRef.current !== win.isMaximized) {
      prevMaximizedRef.current = win.isMaximized;
      setIsBoundsAnimating(true);
      const timer = setTimeout(() => setIsBoundsAnimating(false), 300);
      return () => clearTimeout(timer);
    }
  }, [win.isMaximized]);

  const applyTrapezoidFrame = useCallback((u: number) => {
    const outer = outerRef.current;
    if (!outer) return;

    const { pos, size, anchor, isActive: active } = geomRef.current;
    const w = size.width;
    const h = size.height;

    if (u <= 0.0005) {
      outer.style.transform = 'none';
      outer.style.opacity = active ? '1' : '0.96';
      outer.style.visibility = 'visible';
      outer.style.pointerEvents = 'auto';
      return;
    }

    const anchorX = anchor ? anchor.x : window.innerWidth / 2;
    const anchorY = anchor ? anchor.y : window.innerHeight - 38;

    // Dock icon coordinates in window-local space (relative to top-left of window)
    const relDockX = anchorX - pos.x;
    const relDockY = anchorY - pos.y;
    const dockLeft = relDockX - DOCK_HALF_WIDTH;
    const dockRight = relDockX + DOCK_HALF_WIDTH;

    // Bottom edge leads inward & downward ahead of top edge to form a true uncropped trapezoid
    // while height shrinks monotonically into the Dock (never rubber-stretching taller).
    const bottomX = 1 - Math.pow(1 - u, 2.6);
    const topX = Math.pow(u, 2.2);
    const bottomYProgress = 1 - Math.pow(1 - u, 1.8);
    const topYProgress = Math.pow(u, 1.35);

    const targetTopY = relDockY - 6;
    const targetBottomY = relDockY + 2;

    const yTop = targetTopY * topYProgress;
    const yBottomRaw = h + (targetBottomY - h) * bottomYProgress;
    const yBottom = Math.max(yTop + 6, yBottomRaw);

    const xTopLeft = dockLeft * topX;
    const xTopRight = w + (dockRight - w) * topX;
    const xBottomLeft = dockLeft * bottomX;
    const xBottomRight = w + (dockRight - w) * bottomX;

    const matrix = computeTrapezoidMatrix3d(
      w,
      h,
      xTopLeft,
      yTop,
      xTopRight,
      yTop,
      xBottomRight,
      yBottom,
      xBottomLeft,
      yBottom
    );

    const opacity = 1 - smoothstep(0.82, 1.0, u);

    outer.style.visibility = u >= 0.999 ? 'hidden' : 'visible';
    outer.style.pointerEvents = 'none';
    outer.style.opacity = opacity.toFixed(3);
    outer.style.transform = matrix;
  }, []);

  useLayoutEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (win.status === 'open') {
      applyTrapezoidFrame(0);
      return;
    }

    if (win.status === 'minimized') {
      applyTrapezoidFrame(1);
      return;
    }

    const isExpanding = win.status === 'opening' || win.status === 'restoring';
    const isCollapsing = win.status === 'closing' || win.status === 'minimizing';

    if (!isExpanding && !isCollapsing) return;

    if (prefersReducedMotion) {
      if (isExpanding) {
        applyTrapezoidFrame(0);
        onAnimationSettled(win.id);
      } else if (win.status === 'closing') {
        onCloseComplete(win.id);
      } else {
        applyTrapezoidFrame(1);
        onMinimizeComplete(win.id);
      }
      return;
    }

    applyTrapezoidFrame(isExpanding ? 1 : 0);

    const duration = isExpanding ? OPEN_DURATION : CLOSE_DURATION;
    let startTime: number | null = null;

    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const rawT = Math.min(1, (now - startTime) / duration);

      const u = isExpanding
        ? 1 - easeOutQuad(rawT)
        : easeInOutSine(rawT);

      applyTrapezoidFrame(u);

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        if (isExpanding) {
          applyTrapezoidFrame(0);
          onAnimationSettled(win.id);
        } else if (win.status === 'closing') {
          onCloseComplete(win.id);
        } else if (win.status === 'minimizing') {
          applyTrapezoidFrame(1);
          onMinimizeComplete(win.id);
        }
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [
    win.status,
    win.id,
    applyTrapezoidFrame,
    onAnimationSettled,
    onCloseComplete,
    onMinimizeComplete,
  ]);

  useEffect(() => {
    if (win.status === 'open' && outerRef.current) {
      outerRef.current.style.opacity = isActive ? '1' : '0.96';
    }
  }, [isActive, win.status]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (win.status !== 'open') return;
    onFocus(win.id);
    if (
      (e.target as HTMLElement).closest('.window-header') &&
      !(e.target as HTMLElement).closest('button')
    ) {
      setIsDragging(true);
      setIsBoundsAnimating(false);
      setDragOffset({
        x: e.clientX - win.position.x,
        y: e.clientY - win.position.y,
      });
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const newX = e.clientX - dragOffset.x;
        const newY = Math.max(32, e.clientY - dragOffset.y);
        onUpdatePosition(win.id, { x: newX, y: newY });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, win.id, onUpdatePosition]);

  const boundsTransition =
    !isDragging && isBoundsAnimating
      ? 'left 280ms cubic-bezier(0.22, 1, 0.36, 1), top 280ms cubic-bezier(0.22, 1, 0.36, 1), width 280ms cubic-bezier(0.22, 1, 0.36, 1), height 280ms cubic-bezier(0.22, 1, 0.36, 1)'
      : 'none';

  return (
    <div
      ref={outerRef}
      className={`absolute flex flex-col rounded-xl overflow-hidden border bg-white/85 backdrop-blur-2xl will-change-[transform,opacity] transition-shadow duration-200 ${
        isActive
          ? 'border-white/40 shadow-[0_28px_70px_rgba(0,0,0,0.38),0_0_0_0.5px_rgba(0,0,0,0.12)]'
          : 'border-white/25 shadow-[0_14px_38px_rgba(0,0,0,0.22),0_0_0_0.5px_rgba(0,0,0,0.08)]'
      }`}
      style={{
        left: win.position.x,
        top: win.position.y,
        width: win.size.width,
        height: win.size.height,
        zIndex: win.zIndex,
        transformOrigin: '0 0',
        transition: boundsTransition,
      }}
      onMouseDown={() => {
        if (win.status === 'open') onFocus(win.id);
      }}
    >
      {/* Window Header */}
      <div
        className={`window-header h-10 border-b border-black/[0.07] flex items-center px-3.5 cursor-default select-none ${
          isActive ? 'bg-white/60' : 'bg-neutral-200/50'
        }`}
        onMouseDown={handleMouseDown}
        onDoubleClick={() => onMaximizeToggle(win.id)}
      >
        {/* macOS Traffic Light Controls */}
        <div className="flex items-center space-x-2 group/lights">
          <button
            type="button"
            aria-label="关闭窗口"
            onClick={(e) => {
              e.stopPropagation();
              onClose(win.id);
            }}
            className={`w-3 h-3 rounded-full flex items-center justify-center transition-colors duration-150 ${
              isActive
                ? 'bg-[#FF5F57] border border-[#E0443E]'
                : 'bg-black/15 border border-black/10 group-hover/lights:bg-[#FF5F57] group-hover/lights:border-[#E0443E]'
            }`}
          >
            <X
              size={8}
              strokeWidth={3}
              className="text-black/65 opacity-0 group-hover/lights:opacity-100 transition-opacity duration-100"
            />
          </button>
          <button
            type="button"
            aria-label="最小化窗口"
            onClick={(e) => {
              e.stopPropagation();
              onMinimize(win.id);
            }}
            className={`w-3 h-3 rounded-full flex items-center justify-center transition-colors duration-150 ${
              isActive
                ? 'bg-[#FEBC2E] border border-[#D89E24]'
                : 'bg-black/15 border border-black/10 group-hover/lights:bg-[#FEBC2E] group-hover/lights:border-[#D89E24]'
            }`}
          >
            <Minus
              size={8}
              strokeWidth={3}
              className="text-black/65 opacity-0 group-hover/lights:opacity-100 transition-opacity duration-100"
            />
          </button>
          <button
            type="button"
            aria-label={win.isMaximized ? '还原窗口大小' : '最大化窗口'}
            onClick={(e) => {
              e.stopPropagation();
              onMaximizeToggle(win.id);
            }}
            className={`w-3 h-3 rounded-full flex items-center justify-center transition-colors duration-150 ${
              isActive
                ? 'bg-[#28C840] border border-[#1AAB29]'
                : 'bg-black/15 border border-black/10 group-hover/lights:bg-[#28C840] group-hover/lights:border-[#1AAB29]'
            }`}
          >
            <Maximize2
              size={6.5}
              strokeWidth={3}
              className="text-black/65 opacity-0 group-hover/lights:opacity-100 transition-opacity duration-100"
            />
          </button>
        </div>

        <div
          className={`flex-1 text-center text-[13px] font-medium pointer-events-none truncate px-2 ${
            isActive ? 'text-neutral-800' : 'text-neutral-500'
          }`}
        >
          {win.title}
        </div>
        <div className="w-[52px]" />
      </div>

      {/* Window Content */}
      <div className="flex-1 relative overflow-auto bg-white/60">
        {children}
      </div>
    </div>
  );
};

export default Window;
