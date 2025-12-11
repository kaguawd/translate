import React, { useState, useMemo } from 'react';
import { TranslationResult } from '../types';
import { DownloadIcon, PlayIcon, DocumentTextIcon } from './Icons';
import { splitSubtitlesIntoChunks, generateSrtFileContent, formatTimeRange, CHUNK_DURATION_MS } from '../utils/srtUtils';

interface ResultDisplayProps {
  data: TranslationResult;
  onReset: () => void;
}

export const ResultDisplay: React.FC<ResultDisplayProps> = ({ data, onReset }) => {
  const [activeTab, setActiveTab] = useState<'parts' | 'full'>('parts');

  // Re-calculate chunks based on the actual returned data to ensure download buttons work
  const splitChunks = useMemo(() => {
    return splitSubtitlesIntoChunks(data.translatedSubtitles);
  }, [data.translatedSubtitles]);

  const handleDownloadFull = () => {
    const element = document.createElement("a");
    const file = new Blob([generateSrtFileContent(data.translatedSubtitles)], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = "minecraft_genz_full.srt";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleDownloadPart = (index: number, title: string) => {
    const chunk = splitChunks[index];
    if (!chunk || chunk.length === 0) return;

    // Sanitize title for filename
    const safeTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    
    const element = document.createElement("a");
    const file = new Blob([generateSrtFileContent(chunk)], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `part_${index + 1}_${safeTitle}.srt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="w-full max-w-5xl bg-slate-800 rounded-xl shadow-2xl overflow-hidden border border-slate-700 animate-fade-in">
      {/* Header / Tabs */}
      <div className="flex border-b border-slate-700">
        <button
          onClick={() => setActiveTab('parts')}
          className={`flex-1 py-4 text-center font-semibold transition-colors flex items-center justify-center gap-2 ${
            activeTab === 'parts' 
              ? 'bg-slate-700 text-green-400 border-b-2 border-green-400' 
              : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <PlayIcon /> Video Parts (4-5 mins)
        </button>
        <button
          onClick={() => setActiveTab('full')}
          className={`flex-1 py-4 text-center font-semibold transition-colors flex items-center justify-center gap-2 ${
            activeTab === 'full' 
              ? 'bg-slate-700 text-green-400 border-b-2 border-green-400' 
              : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <DocumentTextIcon /> Full Subtitles
        </button>
      </div>

      {/* Content Area */}
      <div className="p-6 h-[600px] overflow-y-auto bg-slate-900/50">
        {activeTab === 'parts' ? (
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-2">
              <div>
                <h3 className="text-xl font-bold text-white">Split Episodes</h3>
                <p className="text-slate-400 text-sm">Automatically split into ~4:30 min chunks for Shorts/Parts.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              {data.segments.map((seg, idx) => (
                <div key={seg.id} className="bg-slate-800 p-5 rounded-lg border border-slate-700 hover:border-green-500/50 transition-all group relative">
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                     <button
                        onClick={() => handleDownloadPart(idx, seg.title)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-bold shadow-lg"
                      >
                        <DownloadIcon /> Download SRT
                      </button>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <span className="bg-green-500/10 text-green-400 text-xs font-bold px-2 py-1 rounded uppercase tracking-wide border border-green-500/20">
                      Part {seg.id}
                    </span>
                    <span className="text-slate-500 text-xs font-mono bg-slate-900 px-2 py-1 rounded">
                      {seg.startTime} ➔ {seg.endTime}
                    </span>
                  </div>

                  <h4 className="text-lg font-bold text-white mb-2 pr-24">{seg.title}</h4>
                  
                  <div className="bg-slate-900/50 p-3 rounded border border-slate-700/50">
                    <p className="text-slate-300 text-sm italic">
                      "{seg.hook}"
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
             <div className="flex justify-between items-center mb-4 sticky top-0 bg-slate-900/95 backdrop-blur p-2 z-10 border-b border-slate-700">
              <h3 className="text-xl font-bold text-white">Full Preview</h3>
              <button 
                onClick={handleDownloadFull}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <DownloadIcon /> Download All
              </button>
            </div>

            <div className="font-mono text-sm space-y-4 pb-10">
              {data.translatedSubtitles.slice(0, 100).map((sub) => (
                <div key={sub.index} className="grid grid-cols-[50px_1fr] gap-4 p-2 rounded hover:bg-slate-800/50 border-b border-slate-800/50">
                  <div className="text-slate-500 text-right opacity-50">{sub.index}</div>
                  <div>
                    <div className="text-slate-500 text-xs mb-1 opacity-50">{sub.timestamp}</div>
                    <div className="text-green-300 font-medium whitespace-pre-wrap leading-relaxed">{sub.content}</div>
                  </div>
                </div>
              ))}
              {data.translatedSubtitles.length > 100 && (
                <div className="text-center text-slate-500 py-8 italic border-t border-slate-700 mt-4">
                  ... {data.translatedSubtitles.length - 100} more lines hidden for performance ...
                  <br/>
                  <span className="text-xs">Download the file to view everything.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-800 border-t border-slate-700 flex justify-end">
        <button
          onClick={onReset}
          className="text-slate-400 hover:text-white text-sm font-medium underline decoration-slate-500 hover:decoration-white underline-offset-4"
        >
          Translate New File
        </button>
      </div>
    </div>
  );
};