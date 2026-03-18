import React, { useState, useRef } from 'react';
import QRCode from 'react-qr-code';
import { toPng } from 'html-to-image';
import { Download, Share2, Palette, Type, Link as LinkIcon, Info, Settings2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function QRGenerator() {
  const [value, setValue] = useState('https://google.com');
  const [fgColor, setFgColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [size, setSize] = useState(256);
  const [level, setLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const qrRef = useRef<HTMLDivElement>(null);

  const downloadQR = async () => {
    if (qrRef.current === null) return;
    
    try {
      const dataUrl = await toPng(qrRef.current, { 
        cacheBust: true, 
        pixelRatio: 3,
        backgroundColor: bgColor 
      });
      const link = document.createElement('a');
      link.download = `qr-code-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate QR image', err);
    }
  };

  return (
    <div className="grid lg:grid-cols-[1fr_350px] gap-12 items-start">
      {/* Preview Area */}
      <div className="flex flex-col items-center justify-center space-y-8">
        <motion.div 
          layout
          className="p-8 rounded-3xl shadow-2xl bg-white border border-zinc-200 relative group"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <div ref={qrRef} className="p-4 bg-white rounded-xl">
            <QRCode
              value={value || ' '}
              size={size}
              fgColor={fgColor}
              bgColor={bgColor}
              level={level}
              style={{ height: "auto", maxWidth: "100%", width: "100%" }}
            />
          </div>
          
          <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-zinc-900 text-white text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-widest shadow-xl">
              Live Preview
            </div>
          </div>
        </motion.div>

        <div className="flex gap-4">
          <button
            onClick={downloadQR}
            disabled={!value}
            className="flex items-center gap-2 px-8 py-4 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded-2xl transition-all shadow-xl active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-5 h-5" />
            Download PNG
          </button>
        </div>
      </div>

      {/* Controls Area */}
      <aside className="bg-white border border-zinc-200 rounded-3xl p-8 space-y-8 shadow-sm">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <Type className="w-4 h-4" />
            Content
          </div>
          <div className="space-y-3">
            <label className="block space-y-2">
              <span className="text-xs font-semibold text-zinc-600">Text or URL</span>
              <textarea 
                value={value}
                onChange={e => setValue(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/5 focus:border-zinc-900 transition-all min-h-[100px] resize-none"
                placeholder="Enter text or paste a link..."
              />
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <Palette className="w-4 h-4" />
            Appearance
          </div>
          <div className="grid grid-cols-2 gap-4">
            <label className="space-y-2">
              <span className="text-[10px] font-bold text-zinc-500 uppercase">Foreground</span>
              <div className="flex items-center gap-2 p-2 bg-zinc-50 rounded-xl border border-zinc-200">
                <input 
                  type="color" 
                  value={fgColor}
                  onChange={e => setFgColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent"
                />
                <span className="text-xs font-mono text-zinc-600 uppercase">{fgColor}</span>
              </div>
            </label>
            <label className="space-y-2">
              <span className="text-[10px] font-bold text-zinc-500 uppercase">Background</span>
              <div className="flex items-center gap-2 p-2 bg-zinc-50 rounded-xl border border-zinc-200">
                <input 
                  type="color" 
                  value={bgColor}
                  onChange={e => setBgColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent"
                />
                <span className="text-xs font-mono text-zinc-600 uppercase">{bgColor}</span>
              </div>
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <Settings2 className="w-4 h-4" />
            Configuration
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-zinc-600">Error Correction</span>
                <span className="text-zinc-400 uppercase">{level}</span>
              </div>
              <div className="flex bg-zinc-100 p-1 rounded-xl gap-1">
                {(['L', 'M', 'Q', 'H'] as const).map(l => (
                  <button
                    key={l}
                    onClick={() => setLevel(l)}
                    className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${level === l ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-400 hover:text-zinc-600'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-zinc-600">Resolution</span>
                <span className="text-zinc-400">{size}px</span>
              </div>
              <input 
                type="range" 
                min="128" 
                max="512" 
                step="32"
                value={size}
                onChange={e => setSize(parseInt(e.target.value))}
                className="w-full accent-zinc-900"
              />
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
