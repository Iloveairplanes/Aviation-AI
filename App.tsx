
import React, { useState } from 'react';
import Header from './components/Header';
import ChatPanel from './components/ChatPanel';
import ImagePanel from './components/ImagePanel';
import VideoPanel from './components/VideoPanel';
import { AppMode } from './types';

export default function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.Chat);

  const renderPanel = () => {
    switch (mode) {
      case AppMode.Chat:
        return <ChatPanel />;
      case AppMode.Image:
        return <ImagePanel />;
      case AppMode.Video:
        return <VideoPanel />;
      default:
        return <ChatPanel />;
    }
  };

  return (
    <div className="bg-navy-900 min-h-screen font-sans text-slate-300 flex flex-col">
      <Header currentMode={mode} onModeChange={setMode} />
      <main className="flex-grow flex flex-col items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-4xl h-full flex flex-col">
          {renderPanel()}
        </div>
      </main>
      <footer className="text-center p-4 text-slate-400 text-sm">
        <p>Powered by Gemini. For aviation enthusiasts.</p>
      </footer>
    </div>
  );
}
