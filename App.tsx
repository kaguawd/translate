import React, { useState, useRef } from 'react';
import { UploadIcon, ArrowPathIcon, CheckCircleIcon } from './components/Icons';
import { ResultDisplay } from './components/ResultDisplay';
import { translateAndSegmentSrt } from './services/geminiService';
import { AppState, TranslationResult } from './types';
import { SAMPLE_SRT } from './constants';

export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [progressMessage, setProgressMessage] = useState<string>('');
  const [userApiKey, setUserApiKey] = useState<string>('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // Basic validation
    if (!file.name.endsWith('.srt') && file.type !== 'text/plain') {
      setErrorMessage("Please upload a valid .srt file");
      return;
    }

    const text = await file.text();
    processContent(text);
  };

  const handleUseSample = () => {
    processContent(SAMPLE_SRT);
  };

  const processContent = async (text: string) => {
    setAppState(AppState.PROCESSING);
    setErrorMessage('');
    setProgressMessage('Initializing analysis...');

    try {
      // Pass the userApiKey to the service
      const data = await translateAndSegmentSrt(text, userApiKey, (msg) => {
        setProgressMessage(msg);
      });
      
      setResult(data);
      setAppState(AppState.COMPLETED);
    } catch (err: any) {
      console.error(err);
      setAppState(AppState.ERROR);
      setErrorMessage(err.message || "Failed to process the SRT file. Ensure your API Key is valid and the file is not empty.");
    }
  };

  const resetApp = () => {
    setAppState(AppState.IDLE);
    setResult(null);
    setErrorMessage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center p-4 md:p-8">
      
      {/* Header */}
      <header className="mb-10 text-center space-y-2">
        <div className="inline-block p-3 rounded-full bg-gradient-to-br from-green-500 to-emerald-700 mb-4 shadow-lg shadow-green-500/20">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-600 tracking-tight">
          Gen Z Translator
        </h1>
        <p className="text-slate-400 font-medium max-w-lg mx-auto">
          Turn boring Minecraft SRTs into viral Shorts with 
          <span className="text-green-400"> "xô cứu mạng" </span> energy.
        </p>
      </header>

      {/* Main Interaction Area */}
      <main className="w-full max-w-4xl flex flex-col items-center">
        
        {appState === AppState.IDLE && (
          <div className="w-full max-w-xl animate-fade-in-up">
            
            {/* API Key Input Section */}
            <div className="mb-6 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <label className="block text-sm font-bold text-slate-300 mb-2">
                🔑 API Key (Google AI Studio)
              </label>
              <input 
                type="password" 
                value={userApiKey}
                onChange={(e) => setUserApiKey(e.target.value)}
                placeholder="Paste your Gemini API Key here (starts with AIza...)"
                className="w-full px-4 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-colors"
              />
              <p className="text-xs text-slate-500 mt-2">
                Leave empty to use the system default key (limited quota). <br/>
                Get a free key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-green-400 hover:underline">Google AI Studio</a>.
              </p>
            </div>

            <div 
              className="border-2 border-dashed border-slate-600 rounded-xl p-12 flex flex-col items-center justify-center text-center bg-slate-800/30 hover:bg-slate-800/50 hover:border-green-500/50 transition-all cursor-pointer group"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="p-4 bg-slate-800 rounded-full mb-4 group-hover:scale-110 transition-transform">
                <UploadIcon />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-white">Upload SRT File</h3>
              <p className="text-slate-400 text-sm mb-6">Drag & drop or click to browse</p>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".srt,.txt"
              />
              <button className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-green-900/20">
                Select File
              </button>
            </div>
            
            <div className="mt-6 text-center">
              <button 
                onClick={handleUseSample}
                className="text-sm text-slate-500 hover:text-green-400 underline transition-colors"
              >
                Or try with a sample Minecraft script
              </button>
            </div>
          </div>
        )}

        {appState === AppState.PROCESSING && (
          <div className="flex flex-col items-center justify-center py-20 animate-pulse">
            <div className="relative w-20 h-20">
               <ArrowPathIcon className="w-20 h-20 text-green-500 animate-spin" />
            </div>
            <h3 className="mt-6 text-xl font-bold text-white">Processing AI Magic...</h3>
            <p className="mt-2 text-slate-400">{progressMessage}</p>
          </div>
        )}

        {appState === AppState.COMPLETED && result && (
          <ResultDisplay data={result} onReset={resetApp} />
        )}

        {appState === AppState.ERROR && (
          <div className="max-w-md bg-red-900/20 border border-red-500/50 rounded-lg p-6 text-center animate-shake">
            <h3 className="text-red-400 font-bold text-lg mb-2">Oops! Something went wrong</h3>
            <p className="text-red-200 mb-6 text-sm">{errorMessage}</p>
            <button 
              onClick={resetApp}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium"
            >
              Try Again
            </button>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="mt-20 text-slate-600 text-xs">
        Powered by Gemini 2.5 Flash • Built for Minecraft Creators
      </footer>
    </div>
  );
}