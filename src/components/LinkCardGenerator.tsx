import React, { useState } from 'react';
import { Globe, ExternalLink, Copy, Check, Download, Layout, Palette, Type } from 'lucide-react';
import { motion } from 'motion/react';

export default function LinkCardGenerator() {
  const [url, setUrl] = useState('https://example.com');
  const [title, setTitle] = useState('My Awesome Website');
  const [description, setDescription] = useState('A brief description of what this link is about.');
  const [theme, setTheme] = useState('modern');
  const [accent, setAccent] = useState('#18181b');

  const themes = {
    modern: "bg-white border border-zinc-200",
    dark: "bg-zinc-900 text-white border border-zinc-800",
    minimal: "bg-zinc-50 border-l-4 border-zinc-900",
  };

  return (
    <div className="grid lg:grid-cols-[1fr_350px] gap-12 items-start">
      {/* Preview Area */}
      <div className="flex flex-col items-center justify-center space-y-12">
        <motion.div 
          layout
          className={`w-full max-w-lg p-8 rounded-3xl shadow-2xl ${themes[theme as keyof typeof themes]} relative overflow-hidden`}
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-zinc-100 text-zinc-900">
                <Globe className="w-6 h-6" />
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                Link Preview
              </div>
            </div>
            
            <div className="space-y-2">
              <h3 className="text-2xl font-black tracking-tight leading-none uppercase">
                {title || 'Untitled Link'}
              </h3>
              <p className={`text-sm ${theme === 'dark' ? 'text-zinc-400' : 'text-zinc-500'} font-medium`}>
                {description || 'No description provided.'}
              </p>
            </div>

            <div className="pt-4 border-t border-zinc-100/10 flex items-center justify-between">
              <span className="text-xs font-mono opacity-50 truncate max-w-[200px]">
                {url}
              </span>
              <div 
                className="px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest text-white"
                style={{ backgroundColor: accent }}
              >
                Visit Link
              </div>
            </div>
          </div>
        </motion.div>

        <p className="text-zinc-400 text-xs font-medium italic">
          * This is a visual card generator for links.
        </p>
      </div>

      {/* Controls Area */}
      <aside className="bg-white border border-zinc-200 rounded-3xl p-8 space-y-8 shadow-sm">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <Type className="w-4 h-4" />
            Content
          </div>
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-zinc-600">URL</span>
              <input 
                type="text"
                value={url}
                onChange={e => setUrl(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-900 transition-all"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-zinc-600">Title</span>
              <input 
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-900 transition-all"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-zinc-600">Description</span>
              <textarea 
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-900 transition-all min-h-[80px] resize-none"
              />
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <Palette className="w-4 h-4" />
            Style
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {Object.keys(themes).map(t => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`py-2 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-widest ${theme === t ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-400 border-zinc-200 hover:border-zinc-400'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-zinc-600">Accent Color</span>
              <input 
                type="color"
                value={accent}
                onChange={e => setAccent(e.target.value)}
                className="w-full h-10 rounded-xl cursor-pointer border-none bg-zinc-50 p-1"
              />
            </label>
          </div>
        </div>
      </aside>
    </div>
  );
}
