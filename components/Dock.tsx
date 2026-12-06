import React, { useRef, useState, useEffect, useCallback } from 'react';
import { APPS_CONFIG } from '../constants';

type AppKey = keyof typeof APPS_CONFIG;

interface DockProps {
  onOpenApp: (appKey: AppKey) => void;
  openAppIds: string[];
  bouncingAppIds: string[];
  onRegisterIconEl: (appId: string, el: HTMLElement | null) => void;
}

const BASE_SIZE = 54;
const MAX_SIZE = 88;
const MAGNIFICATION_RADIUS = 155;
const ICON_GAP = 10;
const MAX_LIFT = 10;

const APP_ENTRIES = Object.entries(APPS_CONFIG) as [AppKey, (typeof APPS_CONFIG)[AppKey]][];

const Dock: React.FC<DockProps> = ({
  onOpenApp,
  openAppIds,
  bouncingAppIds,
  onRegisterIconEl,
}) => {
  const [hoveredKey, setHoveredKey] = useState<AppKey | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sizesRef = useRef<number[]>(APP_ENTRIES.map(() => BASE_SIZE));
  const mouseXRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const computeTargetSizes = useCallback((mouseX: number | null): number[] => {
    const count = APP_ENTRIES.length;
    if (mouseX === null) {
      return APP_ENTRIES.map(() => BASE_SIZE);
    }

    const dockCenterX = window.innerWidth / 2;
    const relMouseX = mouseX - dockCenterX;

    // Initial unmagnified icon centers relative to dock center
    let centers = APP_ENTRIES.map(
      (_, i) => (i - (count - 1) / 2) * (BASE_SIZE + ICON_GAP)
    );
    let targets = APP_ENTRIES.map(() => BASE_SIZE);

    // Two fixed-point relaxation passes keep magnification locked accurately
    // to the cursor with zero layout feedback jitter as the dock widens.
    for (let pass = 0; pass < 2; pass++) {
      targets = centers.map((center) => {
        const dist = Math.abs(relMouseX - center);
        if (dist >= MAGNIFICATION_RADIUS) return BASE_SIZE;
        const normalized = dist / MAGNIFICATION_RADIUS;
        const wave = Math.cos(normalized * (Math.PI / 2));
        const eased = Math.pow(wave, 1.5);
        return BASE_SIZE + (MAX_SIZE - BASE_SIZE) * eased;
      });

      const totalWidth =
        targets.reduce((acc, w) => acc + w, 0) + (count - 1) * ICON_GAP;
      let cursor = -totalWidth / 2;
      centers = targets.map((w) => {
        const c = cursor + w / 2;
        cursor += w + ICON_GAP;
        return c;
      });
    }

    return targets;
  }, []);

  const applySizesToDom = useCallback(() => {
    const sizes = sizesRef.current;
    for (let i = 0; i < sizes.length; i++) {
      const el = itemRefs.current[i];
      if (!el) continue;
      const size = sizes[i];
      const progress = Math.max(0, (size - BASE_SIZE) / (MAX_SIZE - BASE_SIZE));
      const lift = progress * MAX_LIFT;
      el.style.width = `${size.toFixed(2)}px`;
      el.style.height = `${size.toFixed(2)}px`;
      el.style.transform = `translate3d(0, ${(-lift).toFixed(2)}px, 0)`;
    }
  }, []);

  const tick = useCallback(
    (now: number) => {
      const dt = lastTimeRef.current
        ? Math.min((now - lastTimeRef.current) / 1000, 0.032)
        : 0.016;
      lastTimeRef.current = now;

      const targets = computeTargetSizes(mouseXRef.current);
      const alpha = 1 - Math.exp(-dt * 24);
      let maxDelta = 0;

      for (let i = 0; i < targets.length; i++) {
        const current = sizesRef.current[i];
        const next = current + (targets[i] - current) * alpha;
        const delta = Math.abs(targets[i] - next);
        if (delta > maxDelta) maxDelta = delta;
        sizesRef.current[i] = delta < 0.05 ? targets[i] : next;
      }

      applySizesToDom();

      if (mouseXRef.current !== null || maxDelta >= 0.05) {
        rafIdRef.current = requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
        lastTimeRef.current = 0;
      }
    },
    [applySizesToDom, computeTargetSizes]
  );

  const ensureLoopRunning = useCallback(() => {
    if (rafIdRef.current === null) {
      lastTimeRef.current = 0;
      rafIdRef.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    applySizesToDom();
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [applySizesToDom]);

  const handleDockMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    mouseXRef.current = e.clientX;
    ensureLoopRunning();
  };

  const handleDockMouseLeave = () => {
    mouseXRef.current = null;
    setHoveredKey(null);
    ensureLoopRunning();
  };

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[9999] pointer-events-auto">
      <div
        onMouseMove={handleDockMouseMove}
        onMouseLeave={handleDockMouseLeave}
        className="flex items-end px-3 pb-2.5 pt-2 h-[74px] bg-white/20 backdrop-blur-2xl border border-white/25 rounded-[22px] shadow-[0_20px_50px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.4)] overflow-visible select-none"
        style={{ gap: `${ICON_GAP}px` }}
      >
        {APP_ENTRIES.map(([key, config], index) => {
          const isOpen = openAppIds.includes(config.id);
          const isBouncing = bouncingAppIds.includes(config.id);
          const isHovered = hoveredKey === key;

          return (
            <div
              key={key}
              className="relative flex flex-col items-center justify-end"
            >
              <button
                ref={(el) => {
                  itemRefs.current[index] = el;
                  onRegisterIconEl(config.id, el);
                }}
                type="button"
                aria-label={config.title}
                onClick={() => onOpenApp(key)}
                onMouseEnter={() => setHoveredKey(key)}
                onMouseLeave={() => setHoveredKey((prev) => (prev === key ? null : prev))}
                style={{ width: BASE_SIZE, height: BASE_SIZE }}
                className="relative flex-shrink-0 flex items-center justify-center rounded-[22%] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:brightness-75 transition-[filter] duration-100 will-change-[width,height,transform] cursor-default"
              >
                {/* macOS Floating Frosted Tooltip */}
                <div
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+14px)] px-2.5 py-1 rounded-md bg-neutral-900/75 backdrop-blur-xl border border-white/15 text-white text-[12px] font-medium leading-none tracking-wide shadow-lg whitespace-nowrap transition-all duration-150 ${
                    isHovered
                      ? 'opacity-100 translate-y-0 scale-100'
                      : 'opacity-0 translate-y-1 scale-95'
                  }`}
                >
                  {config.title}
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 -translate-x-1/2 -bottom-[5px] w-2.5 h-2.5 rotate-45 bg-neutral-900/75 border-r border-b border-white/15"
                  />
                </div>

                {/* Icon Wrapper (handles launch bounce independently from hover magnification) */}
                <div
                  className={`w-full h-full ${isBouncing ? 'animate-dock-bounce' : ''}`}
                >
                  {config.icon}
                </div>
              </button>

              {/* Running Application Indicator Dot (pinned to Dock shelf baseline) */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white/95 shadow-[0_0_4px_rgba(255,255,255,0.85)] transition-all duration-200 ${
                  isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-0'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Dock;
