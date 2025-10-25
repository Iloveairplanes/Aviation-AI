
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Operation } from '@google/genai';
import { generateVideo, checkVideoStatus, fileToBase64, fetchVideo } from '../services/geminiService';
import { AspectRatio } from '../types';
import { UploadIcon, LoadingSpinnerIcon, VideoIcon, PlayIcon, WarningIcon } from './icons';

const loadingMessages = [
  "Pre-flight checks in progress...",
  "Taxiing to the runway...",
  "Cleared for takeoff! Generating your video...",
  "Climbing to cruising altitude...",
  "Soaring through the clouds...",
  "Preparing for final approach...",
];

const VideoPanel: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
  const [error, setError] = useState<string | null>(null);
  const [apiKeySelected, setApiKeySelected] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const checkApiKey = useCallback(async () => {
    if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      setApiKeySelected(hasKey);
      return hasKey;
    }
    // Fallback if aistudio is not available
    setApiKeySelected(true); 
    return true;
  }, []);

  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      let messageIndex = 0;
      interval = window.setInterval(() => {
        messageIndex = (messageIndex + 1) % loadingMessages.length;
        setLoadingMessage(loadingMessages[messageIndex]);
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleSelectKey = async () => {
    if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
      await window.aistudio.openSelectKey();
      // Assume success to avoid race condition
      setApiKeySelected(true);
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setImageFile(selectedFile);
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target?.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleGenerate = async () => {
    if (!(await checkApiKey())) return;

    if (!prompt.trim() && !imageFile) {
      setError('Please enter a prompt or upload an image.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setVideoUrl(null);
    setLoadingMessage(loadingMessages[0]);

    try {
      const base64Image = imageFile ? await fileToBase64(imageFile) : undefined;
      let operation: Operation = await generateVideo(prompt, aspectRatio, base64Image, imageFile?.type);

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await checkVideoStatus(operation);
      }

      if (operation.error) {
          throw new Error(operation.error.message || 'Video generation failed.');
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const videoBlob = await fetchVideo(downloadLink);
        setVideoUrl(URL.createObjectURL(videoBlob));
      } else {
        throw new Error('Video URI not found in response.');
      }
    } catch (err: any) {
      const errorMessage = err.message || 'An unexpected error occurred.';
      setError(errorMessage);
       if (errorMessage.includes("Requested entity was not found")) {
        setApiKeySelected(false);
        setError("Your API key is invalid. Please select a valid key. You can check billing information at ai.google.dev/gemini-api/docs/billing");
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  if (!apiKeySelected) {
    return (
        <div className="flex flex-col items-center justify-center h-full bg-navy-800 rounded-lg p-8 text-center border border-navy-700">
            <WarningIcon className="w-16 h-16 text-yellow-400 mb-4" />
            <h2 className="text-2xl font-bold text-slate-200 mb-2">API Key Required for Video Generation</h2>
            <p className="text-slate-400 mb-6 max-w-md">To generate videos with Veo, you need to select a project with billing enabled.</p>
            <button
                onClick={handleSelectKey}
                className="bg-sky-500 text-navy-900 font-bold rounded-md px-6 py-3 hover:bg-sky-400 transition-colors"
            >
                Select API Key
            </button>
             <p className="text-xs text-slate-500 mt-4">For more information, visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline hover:text-sky-400">Gemini API billing documentation</a>.</p>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-navy-800 rounded-lg shadow-2xl border border-navy-700 overflow-hidden p-4 md:p-8 space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-200">Aviation Video Hangar</h2>
        <p className="text-slate-400">Create stunning aviation videos from text or an image.</p>
      </div>
      
      <div className="flex-grow flex items-center justify-center bg-navy-900 border-2 border-navy-700 rounded-lg p-4 min-h-[300px]">
        {isLoading ? (
          <div className="text-center text-slate-300">
            <LoadingSpinnerIcon className="h-12 w-12 mx-auto" />
            <p className="mt-4 text-lg animate-pulse">{loadingMessage}</p>
          </div>
        ) : videoUrl ? (
          <video src={videoUrl} controls autoPlay loop className="max-h-full max-w-full rounded-md" />
        ) : (
          <div className="text-center text-slate-400">
            <VideoIcon className="mx-auto h-12 w-12" />
            <p className="mt-2">Your generated video will appear here</p>
          </div>
        )}
      </div>

      {error && <p className="text-red-400 text-center">{error}</p>}
      
      <div className="space-y-4">
        <div 
          onClick={() => fileInputRef.current?.click()} 
          className="border-2 border-dashed border-navy-700 rounded-lg p-4 text-center cursor-pointer hover:border-sky-500 transition-colors"
        >
          <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
          {imagePreview ? (
            <div className="flex items-center gap-4">
              <img src={imagePreview} alt="Preview" className="w-16 h-16 object-cover rounded-md" />
              <span className="text-slate-300">{imageFile?.name}</span>
            </div>
          ) : (
            <div className="text-slate-400">
              <UploadIcon className="mx-auto h-8 w-8 mb-1" />
              <p>Upload an initial image (optional)</p>
            </div>
          )}
        </div>
        
        <div className="flex flex-col md:flex-row items-center gap-4">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., A fighter jet breaking the sound barrier"
            className="w-full bg-navy-700 border border-navy-700 text-slate-200 rounded-md p-3 focus:ring-2 focus:ring-sky-500 focus:outline-none transition"
            disabled={isLoading}
          />
          <div className="flex gap-2">
            <button onClick={() => setAspectRatio('16:9')} disabled={isLoading} className={`px-4 py-3 rounded-md font-mono ${aspectRatio === '16:9' ? 'bg-sky-500 text-navy-900' : 'bg-navy-700 text-slate-300'}`}>16:9</button>
            <button onClick={() => setAspectRatio('9:16')} disabled={isLoading} className={`px-4 py-3 rounded-md font-mono ${aspectRatio === '9:16' ? 'bg-sky-500 text-navy-900' : 'bg-navy-700 text-slate-300'}`}>9:16</button>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={isLoading || (!prompt.trim() && !imageFile)}
          className="w-full flex items-center justify-center gap-2 bg-sky-500 text-navy-900 font-bold rounded-md px-6 py-3 disabled:bg-slate-500 disabled:cursor-not-allowed hover:bg-sky-400 transition-colors"
        >
          {isLoading ? <LoadingSpinnerIcon /> : <PlayIcon />}
          <span>Generate Video</span>
        </button>
      </div>
    </div>
  );
};

export default VideoPanel;
