import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChatMessage } from '../types';
import { generateText, generateSpeech } from '../services/geminiService';
import { SendIcon, LoadingSpinnerIcon, UserIcon, BotIcon, SpeakerIcon } from './icons';

const ChatPanel: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'bot',
      text: `Welcome aboard the Aviation AI Assistant. I'm cleared for the following operations:
- Answering any aviation question: From aerodynamics to history.
- Providing critical info: I'll automatically add known issues for specific aircraft and procedures.
- Real-time flight tracking: Just ask, e.g., 'What's the status of flight UA456?'
- ATC Simulations: Describe a scenario, and I'll simulate the ATC chatter.
- Image & Video Generation: Create stunning aviation visuals in the other tabs.

How can I assist you on your flight plan today?`
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const playAudio = useCallback((audioBuffer: AudioBuffer) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    source.start();
  }, []);

  const speakText = useCallback(async (text: string) => {
    try {
      const audioBuffer = await generateSpeech(text);
      if (audioBuffer) {
        playAudio(audioBuffer);
      }
    } catch (error) {
      console.error("Error generating or playing speech:", error);
    }
  }, [playAudio]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const botResponseText = await generateText(input);
      const botMessage: ChatMessage = { sender: 'bot', text: botResponseText };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage: ChatMessage = { sender: 'bot', text: "Sorry, I'm having trouble connecting to my systems. Please try again later." };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-navy-800 rounded-lg shadow-2xl border border-navy-700 overflow-hidden">
      <div className="flex-grow p-4 md:p-6 space-y-4 overflow-y-auto">
        {messages.map((msg, index) => (
          <div key={index} className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.sender === 'bot' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-navy-700 flex items-center justify-center text-sky-500">
                <BotIcon />
              </div>
            )}
            <div className={`max-w-md md:max-w-lg p-3 rounded-lg ${msg.sender === 'user' ? 'bg-sky-500 text-navy-900' : 'bg-navy-700 text-slate-200'}`}>
              <p className="whitespace-pre-wrap">{msg.text}</p>
              {msg.sender === 'bot' && (
                <button onClick={() => speakText(msg.text)} className="mt-2 text-sky-300 hover:text-sky-500 transition-colors">
                  <SpeakerIcon />
                </button>
              )}
            </div>
            {msg.sender === 'user' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-400 flex items-center justify-center text-navy-900">
                <UserIcon />
              </div>
            )}
          </div>
        ))}
         {isLoading && (
          <div className="flex items-start gap-3 justify-start">
             <div className="flex-shrink-0 w-8 h-8 rounded-full bg-navy-700 flex items-center justify-center text-sky-500">
                <BotIcon />
              </div>
             <div className="max-w-lg p-3 rounded-lg bg-navy-700 flex items-center space-x-2">
                <LoadingSpinnerIcon />
                <span className="text-slate-300 animate-pulse">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSubmit} className="p-4 bg-navy-900 border-t border-navy-700 flex items-center gap-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about anything aviation..."
          className="flex-grow bg-navy-700 border border-navy-700 text-slate-200 rounded-md p-3 focus:ring-2 focus:ring-sky-500 focus:outline-none transition"
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !input.trim()} className="bg-sky-500 text-navy-900 rounded-md p-3 disabled:bg-slate-500 disabled:cursor-not-allowed hover:bg-sky-400 transition-colors">
          <SendIcon />
        </button>
      </form>
    </div>
  );
};

export default ChatPanel;