import React from 'react';
import { FolderOpen, Calculator, Cpu, Settings } from 'lucide-react';

export const WALLPAPER_URL = "/src/assets/images/macos_desktop_wallpaper_1796555594357.jpg";

export const APPS_CONFIG = {
  FINDER: {
    id: 'finder',
    title: '访达',
    icon: (
      <div className="w-full h-full bg-gradient-to-b from-sky-400 via-blue-500 to-blue-600 rounded-[22%] flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.32),inset_0_1px_1px_rgba(255,255,255,0.45)] border border-white/20">
        <FolderOpen className="w-[56%] h-[56%] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]" strokeWidth={1.9} />
      </div>
    ),
    defaultWidth: 640,
    defaultHeight: 420
  },
  GEMINI: {
    id: 'gemini',
    title: 'Gemini 助手',
    icon: (
      <div className="w-full h-full bg-gradient-to-tr from-indigo-600 via-violet-500 to-rose-400 rounded-[22%] flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.32),inset_0_1px_1px_rgba(255,255,255,0.45)] border border-white/20">
        <Cpu className="w-[56%] h-[56%] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]" strokeWidth={1.9} />
      </div>
    ),
    defaultWidth: 420,
    defaultHeight: 580
  },
  CALCULATOR: {
    id: 'calculator',
    title: '计算器',
    icon: (
      <div className="w-full h-full bg-gradient-to-b from-zinc-700 to-zinc-900 rounded-[22%] flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.36),inset_0_1px_1px_rgba(255,255,255,0.25)] border border-white/15">
        <Calculator className="w-[56%] h-[56%] text-amber-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]" strokeWidth={1.9} />
      </div>
    ),
    defaultWidth: 280,
    defaultHeight: 400
  },
  SETTINGS: {
    id: 'settings',
    title: '系统设置',
    icon: (
      <div className="w-full h-full bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 rounded-[22%] flex items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.32),inset_0_1px_1px_rgba(255,255,255,0.75)] border border-white/40">
        <Settings className="w-[56%] h-[56%] text-slate-700 drop-shadow-[0_1px_2px_rgba(255,255,255,0.6)]" strokeWidth={1.9} />
      </div>
    ),
    defaultWidth: 600,
    defaultHeight: 450
  }
};
