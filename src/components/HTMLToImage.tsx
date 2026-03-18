import React, { useState, useRef, useEffect } from 'react';
import Editor from 'react-simple-code-editor';
import Prism from 'prismjs';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/themes/prism-tomorrow.css';
import { toPng } from 'html-to-image';
import { Download, Code2, Eye, Layout, Monitor, Smartphone, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function HTMLToImage() {
  const [html, setHtml] = useState(`<div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 60px; border-radius: 30px; color: white; font-family: sans-serif; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.3);">
  <h1 style="font-size: 48px; margin-bottom: 20px; font-weight: 900;">HELLO WORLD</h1>
  <p style="font-size: 20px; opacity: 0.9;">Render your HTML code directly into high-quality images.</p>
  <div style="margin-top: 40px; display: inline-block; background: white; color: #764ba2; padding: 12px 30px; border-radius: 50px; font-weight: bold; font-size: 14px; text-transform: uppercase; letter-spacing: 2px;">
    Get Started
  </div>
</div>`);
  const [width, setWidth] = useState(600);
  const [padding, setPadding] = useState(40);
  const [bg, setBg] = useState('#ffffff');
  const previewRef = useRef<HTMLDivElement>(null);

  const downloadImage = async () => {
    if (previewRef.current === null) return;
    
    try {
      const dataUrl = await toPng(previewRef.current, { 
        cacheBust: true, 
        pixelRatio: 3,
        backgroundColor: bg
      });
      const link = document.createElement('a');
      link.download = `rendered-html-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to render HTML to image', err);
    }
  };

  return (
    <div className="grid lg:grid-cols-[1fr_350px] gap-12 items-start">
      {/* Editor & Preview Area */}
      <div className="space-y-8">
        {/* Code Editor */}
        <div className="bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800 shadow-2xl">
          <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
            <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
              <Code2 className="w-4 h-4 text-emerald-500" />
              HTML / CSS Editor
            </div>
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-800" />
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-800" />
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-800" />
            </div>
          </div>
          <div className="max-h-[400px] overflow-y-auto font-mono text-sm custom-scrollbar">
            <Editor
              value={html}
              onValueChange={code => setHtml(code)}
              highlight={code => Prism.highlight(code, Prism.languages.markup, 'markup')}
              padding={24}
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 13,
                minHeight: '200px',
                backgroundColor: 'transparent',
                color: '#e4e4e7',
              }}
            />
          </div>
        </div>

        {/* Preview Container */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
              <Eye className="w-4 h-4 text-emerald-500" />
              Live Render Preview
            </div>
            <div className="flex gap-2">
              <button onClick={() => setWidth(400)} className={`p-1.5 rounded-lg transition-colors ${width === 400 ? 'bg-zinc-900 text-white' : 'text-zinc-400 hover:bg-zinc-100'}`}><Smartphone className="w-4 h-4" /></button>
              <button onClick={() => setWidth(600)} className={`p-1.5 rounded-lg transition-colors ${width === 600 ? 'bg-zinc-900 text-white' : 'text-zinc-400 hover:bg-zinc-100'}`}><Monitor className="w-4 h-4" /></button>
              <button onClick={() => setWidth(800)} className={`p-1.5 rounded-lg transition-colors ${width === 800 ? 'bg-zinc-900 text-white' : 'text-zinc-400 hover:bg-zinc-100'}`}><Maximize2 className="w-4 h-4" /></button>
            </div>
          </div>

          <div className="flex justify-center bg-zinc-100 rounded-3xl p-12 border border-zinc-200 overflow-hidden">
            <div 
              ref={previewRef}
              className="shadow-2xl transition-all duration-300 overflow-hidden"
              style={{ 
                width: `${width}px`,
                padding: `${padding}px`,
                backgroundColor: bg
              }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </div>
        </div>

        <div className="flex justify-center">
          <button
            onClick={downloadImage}
            className="flex items-center gap-2 px-10 py-5 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-2xl transition-all shadow-2xl active:scale-95 uppercase tracking-widest text-xs"
          >
            <Download className="w-5 h-5" />
            Export as Image
          </button>
        </div>
      </div>

      {/* Controls Area */}
      <aside className="bg-white border border-zinc-200 rounded-3xl p-8 space-y-8 shadow-sm">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
            <Layout className="w-4 h-4" />
            Canvas Settings
          </div>
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-zinc-600 uppercase">Width</span>
                <span className="text-zinc-400">{width}px</span>
              </div>
              <input 
                type="range" 
                min="300" 
                max="1000" 
                step="50"
                value={width}
                onChange={e => setWidth(parseInt(e.target.value))}
                className="w-full accent-zinc-900"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-zinc-600 uppercase">Padding</span>
                <span className="text-zinc-400">{padding}px</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                step="10"
                value={padding}
                onChange={e => setPadding(parseInt(e.target.value))}
                className="w-full accent-zinc-900"
              />
            </div>

            <label className="block space-y-2">
              <span className="text-[10px] font-bold text-zinc-500 uppercase">Canvas Background</span>
              <div className="flex items-center gap-3 p-3 bg-zinc-50 rounded-xl border border-zinc-200">
                <input 
                  type="color" 
                  value={bg}
                  onChange={e => setBg(e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer border-none bg-transparent"
                />
                <span className="text-xs font-mono text-zinc-600 uppercase font-bold">{bg}</span>
              </div>
            </label>
          </div>
        </div>

        <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-2xl space-y-3">
          <h4 className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Pro Tip</h4>
          <p className="text-[11px] text-emerald-600 leading-relaxed font-medium">
            You can use inline CSS styles to design your elements. All standard HTML tags and CSS properties are supported for rendering.
          </p>
        </div>
      </aside>
    </div>
  );
}
