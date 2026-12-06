import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Search, Command, Apple } from 'lucide-react';

interface MenuBarProps {
  activeAppTitle: string;
}

const MenuBar: React.FC<MenuBarProps> = ({ activeAppTitle }) => {
  const [date, setDate] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (d: Date) => {
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const month = d.getMonth() + 1;
    const date = d.getDate();
    const hours = d.getHours().toString().padStart(2, '0');
    const mins = d.getMinutes().toString().padStart(2, '0');
    return `${month}月${date}日 ${days[d.getDay()]} ${hours}:${mins}`;
  };

  return (
    <div className="fixed top-0 left-0 w-full h-8 bg-black/20 backdrop-blur-md text-white flex items-center px-4 justify-between z-[10000] text-sm shadow-sm border-b border-white/5">
      <div className="flex items-center space-x-4">
        <button className="hover:bg-white/10 p-1 rounded"><Apple size={16} fill="currentColor" /></button>
        <span className="font-bold tracking-wide cursor-default">{activeAppTitle}</span>
        <div className="hidden md:flex space-x-4 text-white/90 font-light">
          <span className="cursor-default hover:text-white">文件</span>
          <span className="cursor-default hover:text-white">编辑</span>
          <span className="cursor-default hover:text-white">显示</span>
          <span className="cursor-default hover:text-white">前往</span>
          <span className="cursor-default hover:text-white">窗口</span>
          <span className="cursor-default hover:text-white">帮助</span>
        </div>
      </div>

      <div className="flex items-center space-x-3 md:space-x-5">
        <div className="hidden sm:flex items-center space-x-2 opacity-90">
          <Battery size={18} />
        </div>
        <div className="hidden sm:flex items-center space-x-2 opacity-90">
          <Wifi size={16} />
        </div>
        <div className="hidden sm:flex items-center space-x-2 opacity-90">
          <Search size={16} />
        </div>
        <div className="hidden sm:flex items-center space-x-2 opacity-90">
            <Command size={16} />
        </div>
        <div className="cursor-default font-medium hover:bg-white/10 px-2 py-0.5 rounded transition-colors">
          {formatDate(date)}
        </div>
      </div>
    </div>
  );
};

export default MenuBar;
