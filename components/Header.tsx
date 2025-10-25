
import React from 'react';
import { AppMode } from '../types';
import { ChatIcon, ImageIcon, VideoIcon } from './icons';

interface HeaderProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

const Header: React.FC<HeaderProps> = ({ currentMode, onModeChange }) => {
  const navItems = [
    { mode: AppMode.Chat, label: 'Chat', icon: <ChatIcon /> },
    { mode: AppMode.Image, label: 'Image Studio', icon: <ImageIcon /> },
    { mode: AppMode.Video, label: 'Video Hangar', icon: <VideoIcon /> },
  ];

  return (
    <header className="bg-navy-800/80 backdrop-blur-sm sticky top-0 z-10 w-full border-b border-navy-700">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 text-sky-500 font-bold text-xl tracking-wider">
              AVIATION AI
            </div>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              {navItems.map((item) => (
                <button
                  key={item.mode}
                  onClick={() => onModeChange(item.mode)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                    currentMode === item.mode
                      ? 'bg-sky-500 text-navy-900'
                      : 'text-slate-300 hover:bg-navy-700 hover:text-white'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </nav>
       {/* Mobile nav */}
      <div className="md:hidden flex justify-around p-2">
         {navItems.map((item) => (
            <button
              key={item.mode}
              onClick={() => onModeChange(item.mode)}
              className={`flex flex-col items-center justify-center p-2 rounded-md text-xs font-medium transition-colors duration-200 w-1/3 ${
                currentMode === item.mode
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400'
              }`}
            >
              {item.icon}
              <span className="mt-1">{item.label}</span>
            </button>
          ))}
      </div>
    </header>
  );
};

export default Header;
