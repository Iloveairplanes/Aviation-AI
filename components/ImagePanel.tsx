
import React, { useState, useRef } from 'react';
import { generateImage, fileToBase64 } from '../services/geminiService';
import { ImageIcon, UploadIcon, LoadingSpinnerIcon, SparklesIcon } from './icons';

const ImagePanel: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setGeneratedImage(null);
      const reader = new FileReader();
      reader.onload = (event) => {
        setOriginalImage(event.target?.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };
  
  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt to generate an image.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      let base64Image: string | undefined;
      if (file) {
        base64Image = await fileToBase64(file);
      }
      
      const result = await generateImage(prompt, base64Image, file?.type);
      if (result) {
        setGeneratedImage(result);
      } else {
        setError('Failed to generate image. The model might have refused the request.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-navy-800 rounded-lg shadow-2xl border border-navy-700 overflow-hidden p-4 md:p-8 space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-200">Aviation Image Studio</h2>
        <p className="text-slate-400">Generate or edit aviation-themed images with a text prompt.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-grow min-h-0">
        <div 
          onClick={() => fileInputRef.current?.click()} 
          className="bg-navy-900 border-2 border-dashed border-navy-700 rounded-lg flex flex-col items-center justify-center p-4 cursor-pointer hover:border-sky-500 transition-colors"
        >
          <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
          {originalImage ? (
            <img src={originalImage} alt="Original" className="max-h-full max-w-full object-contain rounded-md" />
          ) : (
            <div className="text-center text-slate-400">
              <UploadIcon className="mx-auto h-12 w-12" />
              <p className="mt-2">Upload an image to edit (optional)</p>
              <p className="text-xs">Or leave blank to generate from scratch</p>
            </div>
          )}
        </div>

        <div className="bg-navy-900 border-2 border-navy-700 rounded-lg flex flex-col items-center justify-center p-4">
          {isLoading ? (
            <div className="text-center text-slate-300">
              <LoadingSpinnerIcon className="h-12 w-12 mx-auto" />
              <p className="mt-2 animate-pulse">Generating your masterpiece...</p>
            </div>
          ) : generatedImage ? (
            <img src={generatedImage} alt="Generated" className="max-h-full max-w-full object-contain rounded-md" />
          ) : (
            <div className="text-center text-slate-400">
              <ImageIcon className="mx-auto h-12 w-12" />
              <p className="mt-2">Your generated image will appear here</p>
            </div>
          )}
        </div>
      </div>

      {error && <p className="text-red-400 text-center">{error}</p>}

      <div className="flex flex-col md:flex-row items-center gap-4">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., A Concorde flying over clouds at sunset, retro style"
          className="w-full bg-navy-700 border border-navy-700 text-slate-200 rounded-md p-3 focus:ring-2 focus:ring-sky-500 focus:outline-none transition"
          disabled={isLoading}
        />
        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt.trim()}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-sky-500 text-navy-900 font-bold rounded-md px-6 py-3 disabled:bg-slate-500 disabled:cursor-not-allowed hover:bg-sky-400 transition-colors"
        >
          {isLoading ? <LoadingSpinnerIcon /> : <SparklesIcon />}
          <span>Generate</span>
        </button>
      </div>
    </div>
  );
};

export default ImagePanel;
