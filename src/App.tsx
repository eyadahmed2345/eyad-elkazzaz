import React, { useState } from 'react';
import QRGenerator from './components/QRGenerator';
import HTMLToImage from './components/HTMLToImage';
import LinkCardGenerator from './components/LinkCardGenerator';
import AIImageGen from './components/AIImageGen';
import HomeworkSolver from './components/HomeworkSolver';
import { QrCode, Sparkles, Zap, Globe, Layout, Layers, Image as ImageIcon, Wand2, GraduationCap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Tool = 'qr' | 'url' | 'html' | 'ai' | 'homework';

export default function App() {
  const [activeTool, setActiveTool] = useState<Tool>('qr');

  const tools = [
    { id: 'qr', label: 'QR Code', icon: QrCode, description: 'Text to QR Image' },
    { id: 'url', label: 'URL Card', icon: Globe, description: 'Link to Visual Card' },
    { id: 'html', label: 'HTML Render', icon: Layout, description: 'HTML Code to Image' },
    { id: 'ai', label: 'AI Image', icon: Wand2, description: 'High-Quality AI Generation' },
    { id: 'homework', label: 'Homework', icon: GraduationCap, description: 'AI Homework Solver' },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-zinc-900 font-sans selection:bg-zinc-900 selection:text-white">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-zinc-900 rounded-xl">
              <Layers className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-black tracking-tight text-zinc-900 uppercase">
              VisualStudio
            </h1>
          </div>
          
          {/* Desktop Nav */}
          <nav className="hidden xl:flex items-center bg-zinc-100 p-1 rounded-2xl border border-zinc-200">
            {tools.map((tool) => (
              <button
                key={tool.id}
                onClick={() => setActiveTool(tool.id as Tool)}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTool === tool.id ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-400 hover:text-zinc-600'}`}
              >
                <tool.icon className={`w-4 h-4 ${activeTool === tool.id ? 'text-zinc-900' : 'text-zinc-400'}`} />
                {tool.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-4 py-1.5 bg-zinc-100 rounded-full border border-zinc-200 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              <Zap className="w-3 h-3 text-zinc-900 fill-zinc-900" />
              Ultimate Suite
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Nav */}
      <div className="xl:hidden border-b border-zinc-200 bg-white px-6 py-4 overflow-x-auto flex gap-2 no-scrollbar">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id as Tool)}
            className={`flex-shrink-0 flex items-center gap-2 px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTool === tool.id ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-400'}`}
          >
            <tool.icon className="w-4 h-4" />
            {tool.label}
          </button>
        ))}
      </div>

      <main className="max-w-7xl mx-auto px-6 py-16 space-y-16">
        {/* Hero Section */}
        <div className="max-w-3xl space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTool}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <h2 className="text-5xl sm:text-7xl font-black tracking-tight text-zinc-900 leading-[0.9] uppercase">
                {tools.find(t => t.id === activeTool)?.label.split(' ')[0]} <br />
                <span className="text-zinc-300">{tools.find(t => t.id === activeTool)?.label.split(' ')[1] || 'Generator'}.</span>
              </h2>
              <p className="text-zinc-500 text-lg max-w-xl font-medium">
                {tools.find(t => t.id === activeTool)?.description}. Customize your output and export high-quality visuals instantly.
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Tool Content */}
        <div className="min-h-[600px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTool}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {activeTool === 'qr' && <QRGenerator />}
              {activeTool === 'url' && <LinkCardGenerator />}
              {activeTool === 'html' && <HTMLToImage />}
              {activeTool === 'ai' && <AIImageGen />}
              {activeTool === 'homework' && <HomeworkSolver />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-6">
        <p className="text-zinc-400 text-[10px] tracking-[0.2em] uppercase font-black">
          © 2026 VisualStudio Suite / All Rights Reserved
        </p>
        <div className="flex gap-8">
          <a href="#" className="text-zinc-400 hover:text-zinc-900 text-[10px] uppercase tracking-widest font-black transition-colors">Documentation</a>
          <a href="#" className="text-zinc-400 hover:text-zinc-900 text-[10px] uppercase tracking-widest font-black transition-colors">Privacy</a>
        </div>
      </footer>
    </div>
  );
}
