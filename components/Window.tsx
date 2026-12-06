import React, { useState, useEffect, useRef, ReactNode } from 'react';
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

type VisualPhase = 'from-dock' | 'open' | 'closing' | 'to-dock' | 'minimized';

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
  const [phase, setPhase] = useState<VisualPhase>(
    win.status === 'opening' ? 'from-dock' : 'open'
  );
  const [enableMotion, setEnableMotion] = useState(false);
  const [isBoundsAnimating, setIsBoundsAnimating] = useState(false);

  const windowRef = useRef<HTMLDivElement>(null);
  const prevMaximizedRef = useRef(win.isMaximized);

  // Animate bounds smoothly only when toggling maximize/restore
  useEffect(() => {
    if (prevMaximizedRef.current !== win.isMaximized) {
      prevMaximizedRef.current = win.isMaximized;
      setIsBoundsAnimating(true);
      const timer = setTimeout(() => setIsBoundsAnimating(false), 300);
      return () => clearTimeout(timer);
    }
  }, [win.isMaximized]);

  // Drive authentic macOS open / close / minimize / restore animation lifecycles
  useEffect(() => {
    let raf1: number | null = null;
    let raf2: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (win.status === 'opening') {
      setEnableMotion(false);
      setPhase('from-dock');
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setEnableMotion(true);
          setPhase('open');
        });
      });
      timer = setTimeout(() => {
        onAnimationSettled(win.id);
      }, 360);
    } else if (win.status === 'restoring') {
      setEnableMotion(false);
      setPhase('to-dock');
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setEnableMotion(true);
          setPhase('open');
        });
      });
      timer = setTimeout(() => {
        onAnimationSettled(win.id);
      }, 380);
    } else if (win.status === 'closing') {
      setEnableMotion(true);
      setPhase('closing');
      timer = setTimeout(() => {
        onCloseComplete(win.id);
      }, 210);
    } else if (win.status === 'minimizing') {
      setEnableMotion(true);
      setPhase('to-dock');
      timer = setTimeout(() => {
        setPhase('minimized');
        onMinimizeComplete(win.id);
      }, 390);
    } else if (win.status === 'minimized') {
      setEnableMotion(false);
      setPhase('minimized');
    } else if (win.status === 'open') {
      setPhase('open');
    }

    return () => {
      if (raf1 !== null) cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
      if (timer !== null) clearTimeout(timer);
    };
  }, [win.status, win.id, onAnimationSettled, onCloseComplete, onMinimizeComplete]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (win.status !== 'open') return;
    onFocus(win.id);
    if ((e.target as HTMLElement).closest('.window-header') && !(e.target as HTMLElement).closest('button')) {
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

  // Compute exact vector from window center to its Dock icon center
  const winCenterX = win.position.x + win.size.width / 2;
  const winCenterY = win.position.y + win.size.height / 2;
  const anchorX = dockAnchor ? dockAnchor.x : window.innerWidth / 2;
  const anchorY = dockAnchor ? dockAnchor.y : window.innerHeight - 40;
  const dx = anchorX - winCenterX;
  const dy = anchorY - winCenterY;

  // Determine transform, opacity, filter, and transition curves per lifecycle phase
  let transform = 'translate3d(0, 0, 0) scale(1)';
  let opacity = isActive ? 1 : 0.96;
  let filter = 'blur(0px)';
  let transition = 'none';
  let visibility: React.CSSProperties['visibility'] = 'visible';
  let pointerEvents: React.CSSProperties['pointerEvents'] = 'auto';

  if (phase === 'from-dock') {
    transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.16)`;
    opacity = 0;
    filter = 'blur(4px)';
    pointerEvents = 'none';
  } else if (phase === 'to-dock') {
    transform = `perspective(1000px) translate3d(${dx}px, ${dy}px, 0) scaleX(0.13) scaleY(0.06) rotateX(16deg)`;
    opacity = 0;
    filter = 'blur(2px)';
    pointerEvents = 'none';
  } else if (phase === 'minimized') {
    transform = `perspective(1000px) translate3d(${dx}px, ${dy}px, 0) scaleX(0.13) scaleY(0.06) rotateX(16deg)`;
    opacity = 0;
    visibility = 'hidden';
    pointerEvents = 'none';
  } else if (phase === 'closing') {
    transform = 'translate3d(0, 14px, 0) scale(0.86)';
    opacity = 0;
    filter = 'blur(2px)';
    pointerEvents = 'none';
  }

  if (!isDragging) {
    const parts: string[] = [];
    if (enableMotion) {
      if (win.status === 'closing') {
        parts.push(
          'transform 200ms cubic-bezier(0.4, 0, 1, 1)',
          'opacity 180ms ease-in',
          'filter 180ms ease-in'
        );
      } else if (win.status === 'minimizing') {
        parts.push(
          'transform 380ms cubic-bezier(0.42, 0, 0.2, 1)',
          'opacity 280ms ease-in 70ms',
          'filter 280ms ease-in'
        );
      } else if (win.status === 'opening' || win.status === 'restoring') {
        parts.push(
          'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
          'opacity 230ms ease-out',
          'filter 240ms ease-out'
        );
      } else {
        parts.push('opacity 160ms ease-out', 'box-shadow 180ms ease-out');
      }
    } else {
      parts.push('box-shadow 180ms ease-out');
    }

    if (isBoundsAnimating) {
      parts.push(
        'left 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        'top 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        'width 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        'height 280ms cubic-bezier(0.22, 1, 0.36, 1)'
      );
    }

    transition = parts.join(', ');
  }

  return (
    <div
      ref={windowRef}
      className={`absolute flex flex-col rounded-xl overflow-hidden border bg-white/85 backdrop-blur-2xl will-change-[transform,opacity] ${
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
        transform,
        opacity,
        filter,
        transition,
        visibility,
        pointerEvents,
        transformOrigin: 'center center',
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
