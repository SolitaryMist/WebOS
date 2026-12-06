import React, { useState, useCallback, useRef } from 'react';
import MenuBar from './components/MenuBar';
import Dock from './components/Dock';
import Window from './components/Window';
import Finder from './apps/Finder';
import Calculator from './apps/Calculator';
import GeminiAssistant from './apps/GeminiAssistant';
import { WALLPAPER_URL, APPS_CONFIG } from './constants';
import { WindowState, Position } from './types';
import { Settings } from 'lucide-react';

const getAppComponent = (id: string) => {
  switch (id) {
    case 'finder':
      return <Finder />;
    case 'calculator':
      return <Calculator />;
    case 'gemini':
      return <GeminiAssistant />;
    case 'settings':
      return (
        <div className="flex items-center justify-center h-full flex-col text-gray-500">
          <Settings size={48} />
          <p className="mt-4">设置功能暂不可用</p>
        </div>
      );
    default:
      return <div>App not found</div>;
  }
};

const App: React.FC = () => {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [nextZIndex, setNextZIndex] = useState(10);
  const [bouncingAppIds, setBouncingAppIds] = useState<string[]>([]);
  const [dockAnchors, setDockAnchors] = useState<Record<string, Position>>({});

  const dockIconElsRef = useRef<Record<string, HTMLElement | null>>({});

  const handleRegisterIconEl = useCallback((appId: string, el: HTMLElement | null) => {
    dockIconElsRef.current[appId] = el;
  }, []);

  const captureDockAnchor = useCallback((appId: string): Position | null => {
    const el = dockIconElsRef.current[appId];
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const pos = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    setDockAnchors((prev) => ({ ...prev, [appId]: pos }));
    return pos;
  }, []);

  const triggerDockBounce = useCallback((appId: string) => {
    setBouncingAppIds((prev) => (prev.includes(appId) ? prev : [...prev, appId]));
    setTimeout(() => {
      setBouncingAppIds((prev) => prev.filter((id) => id !== appId));
    }, 580);
  }, []);

  const handleFocusWindow = useCallback(
    (id: string) => {
      if (activeWindowId === id) return;
      setActiveWindowId(id);
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, zIndex: nextZIndex } : w))
      );
      setNextZIndex((prev) => prev + 1);
    },
    [activeWindowId, nextZIndex]
  );

  // Open, focus, or restore app from Dock with authentic macOS animations
  const handleOpenApp = useCallback(
    (appKey: keyof typeof APPS_CONFIG) => {
      const config = APPS_CONFIG[appKey];
      captureDockAnchor(config.id);

      const existingWindow = windows.find(
        (w) => w.appId === config.id && w.status !== 'closing'
      );

      if (existingWindow) {
        if (existingWindow.isMinimized || existingWindow.status === 'minimized' || existingWindow.status === 'minimizing') {
          // Restore smoothly from the exact Dock icon position
          setActiveWindowId(existingWindow.id);
          setWindows((prev) =>
            prev.map((w) =>
              w.id === existingWindow.id
                ? {
                    ...w,
                    isMinimized: false,
                    status: 'restoring',
                    zIndex: nextZIndex,
                  }
                : w
            )
          );
          setNextZIndex((prev) => prev + 1);
        } else {
          handleFocusWindow(existingWindow.id);
        }
        return;
      }

      // Launch new app: bounce its Dock icon and spring window open from Dock
      triggerDockBounce(config.id);

      const width = config.defaultWidth || 600;
      const height = config.defaultHeight || 400;
      const openCount = windows.filter((w) => w.status !== 'closing').length;
      const cascadeOffset = (openCount % 6) * 28;
      const initialX = Math.max(
        24,
        Math.min(
          window.innerWidth - width - 24,
          Math.round((window.innerWidth - width) / 2 - 40 + cascadeOffset)
        )
      );
      const initialY = Math.max(
        52,
        Math.min(
          window.innerHeight - height - 110,
          Math.round((window.innerHeight - height) / 2 - 40 + cascadeOffset)
        )
      );

      const newWindow: WindowState = {
        id: `${config.id}-${Date.now()}`,
        appId: config.id,
        title: config.title,
        position: { x: initialX, y: initialY },
        size: { width, height },
        isMinimized: false,
        isMaximized: false,
        zIndex: nextZIndex,
        status: 'opening',
      };

      setWindows((prev) => [...prev, newWindow]);
      setActiveWindowId(newWindow.id);
      setNextZIndex((prev) => prev + 1);
    },
    [windows, nextZIndex, captureDockAnchor, handleFocusWindow, triggerDockBounce]
  );

  // Start trapezoid Genie close animation directly into the app's Dock icon
  const handleCloseWindow = useCallback(
    (id: string) => {
      const target = windows.find((w) => w.id === id);
      if (target) {
        captureDockAnchor(target.appId);
      }
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, status: 'closing' } : w))
      );
      if (activeWindowId === id) {
        setActiveWindowId(null);
      }
    },
    [windows, activeWindowId, captureDockAnchor]
  );

  // Remove window after close animation finishes
  const handleCloseComplete = useCallback((id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
  }, []);

  // Start minimize-to-dock animation
  const handleMinimizeWindow = useCallback(
    (id: string) => {
      const target = windows.find((w) => w.id === id);
      if (target) {
        captureDockAnchor(target.appId);
      }
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, status: 'minimizing' } : w))
      );
      if (activeWindowId === id) {
        setActiveWindowId(null);
      }
    },
    [windows, activeWindowId, captureDockAnchor]
  );

  // Mark window minimized after genie/scale animation completes
  const handleMinimizeComplete = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id && w.status === 'minimizing'
          ? { ...w, isMinimized: true, status: 'minimized' }
          : w
      )
    );
  }, []);

  // Mark window open after opening/restoring animation completes
  const handleAnimationSettled = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id && (w.status === 'opening' || w.status === 'restoring')
          ? { ...w, status: 'open' }
          : w
      )
    );
  }, []);

  // Toggle maximize / restore bounds smoothly
  const handleMaximizeToggle = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        if (w.isMaximized && w.prevBounds) {
          return {
            ...w,
            isMaximized: false,
            position: w.prevBounds.position,
            size: w.prevBounds.size,
            prevBounds: undefined,
          };
        }
        return {
          ...w,
          isMaximized: true,
          prevBounds: { position: w.position, size: w.size },
          position: { x: 12, y: 40 },
          size: {
            width: window.innerWidth - 24,
            height: window.innerHeight - 134,
          },
        };
      })
    );
  }, []);

  const handleUpdatePosition = useCallback((id: string, pos: Position) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, position: pos, isMaximized: false, prevBounds: undefined }
          : w
      )
    );
  }, []);

  const activeWindow = windows.find(
    (w) => w.id === activeWindowId && w.status !== 'closing' && !w.isMinimized
  );
  const menuBarTitle = activeWindow ? activeWindow.title : '访达';
  const openAppIds = windows
    .filter((w) => w.status !== 'closing')
    .map((w) => w.appId);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-cover bg-center"
      style={{
        backgroundColor: '#171c36',
        backgroundImage: `url(${WALLPAPER_URL}), radial-gradient(circle at 75% 20%, #f59e8b 0%, #3b4a8c 45%, #111834 100%)`,
      }}
    >
      {/* Subtle wallpaper vignette */}
      <div className="absolute inset-0 bg-black/5 pointer-events-none" />

      <MenuBar activeAppTitle={menuBarTitle} />

      {/* Desktop Area (Windows Container) */}
      <div
        className="absolute inset-0 pt-8 pb-24"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) {
            setActiveWindowId(null);
          }
        }}
      >
        {windows.map((win) => (
          <Window
            key={win.id}
            window={win}
            isActive={activeWindowId === win.id}
            dockAnchor={dockAnchors[win.appId] ?? null}
            onFocus={handleFocusWindow}
            onClose={handleCloseWindow}
            onCloseComplete={handleCloseComplete}
            onMinimize={handleMinimizeWindow}
            onMinimizeComplete={handleMinimizeComplete}
            onMaximizeToggle={handleMaximizeToggle}
            onAnimationSettled={handleAnimationSettled}
            onUpdatePosition={handleUpdatePosition}
          >
            {getAppComponent(win.appId)}
          </Window>
        ))}
      </div>

      <Dock
        onOpenApp={handleOpenApp}
        openAppIds={openAppIds}
        bouncingAppIds={bouncingAppIds}
        onRegisterIconEl={handleRegisterIconEl}
      />
    </div>
  );
};

export default App;
