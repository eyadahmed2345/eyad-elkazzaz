import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { Upload, Loader2, BookOpen, CheckCircle2, AlertCircle, Info, FileText, Sparkles, Eye, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

interface VisualAnswer {
  text: string;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax]
  type: 'text' | 'circle';
}

interface SolutionData {
  markdownSolution: string;
  visualAnswers: VisualAnswer[];
}

interface HomeworkItem {
  id: string;
  image: string;
  solution: SolutionData | null;
  loading: boolean;
  verifying: boolean;
  error: string | null;
  imageSize: { width: number, height: number };
}

export default function HomeworkSolver() {
  const [items, setItems] = useState<HomeworkItem[]>([]);
  const [showOverlay, setShowOverlay] = useState(true);
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState('Inter, sans-serif');
  const [activeId, setActiveId] = useState<string | null>(null);
  const imageRefs = useRef<{ [key: string]: HTMLImageElement | null }>({});

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const newItem: HomeworkItem = {
            id: Math.random().toString(36).substr(2, 9),
            image: reader.result as string,
            solution: null,
            loading: false,
            verifying: false,
            error: null,
            imageSize: { width: 0, height: 0 }
          };
          setItems(prev => [...prev, newItem]);
          if (!activeId) setActiveId(newItem.id);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const updateImageSize = (id: string) => {
    const img = imageRefs.current[id];
    if (img) {
      setItems(prev => prev.map(item => 
        item.id === id 
          ? { ...item, imageSize: { width: img.clientWidth, height: img.clientHeight } }
          : item
      ));
    }
  };

  const callWithRetry = async (fn: () => Promise<any>, maxRetries = 5, initialDelay = 1000) => {
    let retries = 0;
    while (retries < maxRetries) {
      try {
        return await fn();
      } catch (err: any) {
        const errStr = JSON.stringify(err);
        const isRateLimit = errStr.includes('429') || errStr.includes('RESOURCE_EXHAUSTED') || 
                           (err.message && (err.message.includes('429') || err.message.includes('RESOURCE_EXHAUSTED')));
        
        if (isRateLimit && retries < maxRetries - 1) {
          // Exponential backoff with jitter
          const delay = initialDelay * Math.pow(2, retries) + Math.random() * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          retries++;
          continue;
        }
        throw err;
      }
    }
  };

  const solveItem = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item || item.solution) return;

    setItems(prev => prev.map(i => i.id === id ? { ...i, loading: true, error: null } : i));

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Step 1: Solve - Using Flash for speed and higher rate limits
      const solveResponse = await callWithRetry(() => ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              {
                inlineData: {
                  data: item.image.split(',')[1],
                  mimeType: 'image/png'
                }
              },
              {
                text: `Analyze this homework page carefully. You MUST identify and solve EVERY SINGLE question shown in the entire image.
                Return a JSON object with exactly these fields:
                1. 'markdownSolution': A detailed step-by-step explanation of ALL solutions in Markdown format.
                2. 'visualAnswers': An array of objects, each containing:
                   - 'text': The short answer text (e.g., "x = 5"). For MCQs where you circle the answer, this can be the option text (e.g., "A").
                   - 'box_2d': [ymin, xmin, ymax, xmax] normalized coordinates (0-1000).
                   - 'type': Either 'text' (for fill-in-the-blanks/True-False) or 'circle' (for multiple-choice questions).
                
                CRITICAL INSTRUCTIONS:
                - MULTIPLE CHOICE (الاختياري): For these questions, do NOT write text. Instead, identify the correct option's location on the page and provide its 'box_2d' coordinates. Set 'type' to 'circle'.
                - FILL-IN-THE-BLANKS (نقط): Provide the answer text and its 'box_2d' coordinates. Set 'type' to 'text'.
                - EVERY DOTTED LINE (نقط) OR EMPTY SPACE MUST BE FILLED.
                - POSITIONING: Place the 'text' ONLY in the EMPTY spaces or ON the dotted lines. 
                - NO OVERLAP: DO NOT overlap the solution text with any printed text, questions, or lines already in the image.
                - BOUNDARIES: Ensure all coordinates in 'box_2d' are strictly between 5 and 995 to avoid edge clipping.
                - BOX WIDTH: For 'text' type, ensure the 'box_2d' width is wide enough to fit the text. For 'circle' type, the box should tightly enclose the correct option.
                - For True/False (صح وخطأ) questions, you MUST use ONLY the symbols '✓' for True and '✗' for False. 
                - NEVER use words like "صواب", "خطأ", "صح", "True", or "False" in the 'visualAnswers' text. ONLY use '✓' or '✗'.
                - Ensure the answers are 100% correct and match the image's layout perfectly.`
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              markdownSolution: { type: Type.STRING },
              visualAnswers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    box_2d: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER }
                    },
                    type: { type: Type.STRING, enum: ["text", "circle"] }
                  },
                  required: ["text", "box_2d", "type"]
                }
              }
            },
            required: ["markdownSolution", "visualAnswers"]
          }
        }
      }));

      const initialData = JSON.parse(solveResponse.text);
      
      // Step 2: Verify
      setItems(prev => prev.map(i => i.id === id ? { ...i, loading: false, verifying: true } : i));
      
      const verifyResponse = await callWithRetry(() => ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              {
                inlineData: {
                  data: item.image.split(',')[1],
                  mimeType: 'image/png'
                }
              },
              {
                text: `You are a strict quality controller. Review the following proposed solutions for this homework image.
                Proposed Solutions: ${JSON.stringify(initialData.visualAnswers)}
                
                Verify and Correct:
                1. Look at the image: Are there any UNFILLED dotted lines (نقط) or empty spaces? If yes, you MUST add a 'visualAnswer' for each one.
                2. Multiple Choice: Ensure all MCQs have a 'circle' type answer around the correct option.
                3. Overlap Check: Ensure NO solution text overlaps with the original question text. If it does, move the coordinates to the empty space.
                4. Edge Check: Ensure no boxes are at the very edge (0 or 1000). Keep them within 5-995.
                5. Are the answers 100% correct?
                6. BOX WIDTH: Ensure the answer boxes are wide enough so the letters are not crowded or stuck together.
                7. Do the coordinates (box_2d) place the text EXACTLY ON the dotted lines?
                8. CRITICAL: For True/False questions, ensure ONLY '✓' and '✗' are used.
                
                Return the final corrected JSON object with 'markdownSolution' and 'visualAnswers'.`
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              markdownSolution: { type: Type.STRING },
              visualAnswers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    box_2d: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER }
                    },
                    type: { type: Type.STRING, enum: ["text", "circle"] }
                  },
                  required: ["text", "box_2d", "type"]
                }
              }
            },
            required: ["markdownSolution", "visualAnswers"]
          }
        }
      }));

      const finalData = JSON.parse(verifyResponse.text);
      setItems(prev => prev.map(i => i.id === id ? { ...i, solution: finalData, verifying: false } : i));
      setTimeout(() => updateImageSize(id), 100);
    } catch (err: any) {
      console.error("Homework Solver Error:", err);
      let errorMessage = "Failed to solve.";
      if (err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED')) {
        errorMessage = "Rate limit exceeded. Please wait a moment and try again.";
      } else if (err.message) {
        errorMessage = err.message;
      }
      setItems(prev => prev.map(i => i.id === id ? { ...i, error: errorMessage, loading: false, verifying: false } : i));
    }
  };

  const solveAll = async () => {
    const unsolved = items.filter(i => !i.solution && !i.loading && !i.verifying);
    // Process in small batches or with a slight stagger to be "faster" but safe
    for (let i = 0; i < unsolved.length; i++) {
      solveItem(unsolved[i].id);
      // Small stagger to avoid immediate burst 429
      if (i < unsolved.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  };

  const handleExport = (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item || !item.solution) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = item.image;
    
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);
      
      item.solution!.visualAnswers.forEach(ans => {
        const [ymin, xmin, ymax, xmax] = ans.box_2d;
        const top = (ymin / 1000) * canvas.height;
        const left = (xmin / 1000) * canvas.width;
        const width = ((xmax - xmin) / 1000) * canvas.width;
        const height = ((ymax - ymin) / 1000) * canvas.height;
        
        if (ans.type === 'text') {
          const displayToNaturalScale = canvas.width / item.imageSize.width;
          const scaledFontSize = fontSize * displayToNaturalScale;

          ctx.font = `bold ${scaledFontSize}px ${fontFamily}`;
          ctx.fillStyle = '#1e3a8a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'white';
          ctx.shadowBlur = 4;
          ctx.fillText(ans.text, left + (width / 2), top + (height / 2));
        } else if (ans.type === 'circle') {
          ctx.beginPath();
          ctx.strokeStyle = '#1e3a8a';
          ctx.lineWidth = 3;
          // Draw ellipse to fit the box
          const centerX = left + (width / 2);
          const centerY = top + (height / 2);
          const radiusX = width / 2 + 5;
          const radiusY = height / 2 + 5;
          ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
      });
      
      const link = document.createElement('a');
      link.download = `solved-homework-${id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
  };

  const updateAllImageSizes = () => {
    setItems(prev => prev.map(item => {
      const img = imageRefs.current[item.id];
      if (img) {
        return { ...item, imageSize: { width: img.clientWidth, height: img.clientHeight } };
      }
      return item;
    }));
  };

  useEffect(() => {
    window.addEventListener('resize', updateAllImageSizes);
    return () => window.removeEventListener('resize', updateAllImageSizes);
  }, []);

  const activeItem = items.find(i => i.id === activeId);

  return (
    <div className="grid lg:grid-cols-[1fr_350px] gap-12 items-start">
      {/* Main Area */}
      <div className="space-y-8">
        {/* Upload Section */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              AI Homework Assistant (Batch Mode)
            </div>
            {items.length > 0 && (
              <button 
                onClick={solveAll}
                disabled={items.every(i => i.solution || i.loading || i.verifying)}
                className="px-4 py-2 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full hover:bg-emerald-600 transition-colors disabled:opacity-50"
              >
                Solve All ({items.filter(i => !i.solution).length})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {items.map((item) => (
              <div 
                key={item.id}
                onClick={() => setActiveId(item.id)}
                className={`relative aspect-square rounded-2xl overflow-hidden border-2 cursor-pointer transition-all ${
                  activeId === item.id ? 'border-emerald-500 ring-4 ring-emerald-500/10' : 'border-zinc-100 hover:border-zinc-300'
                }`}
              >
                <img src={item.image} className="w-full h-full object-cover" />
                {item.loading || item.verifying ? (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                  </div>
                ) : item.solution ? (
                  <div className="absolute top-2 right-2 bg-emerald-500 rounded-full p-1">
                    <CheckCircle2 className="w-3 h-3 text-white" />
                  </div>
                ) : null}
                {item.error && (
                  <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
                    <AlertCircle className="w-6 h-6 text-red-600" />
                  </div>
                )}
              </div>
            ))}
            
            <label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-zinc-200 rounded-2xl cursor-pointer hover:bg-zinc-50 transition-colors group">
              <Upload className="w-6 h-6 text-zinc-400 group-hover:scale-110 transition-transform" />
              <span className="mt-2 text-[8px] font-black uppercase tracking-widest text-zinc-400">Add Image</span>
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          {activeItem && (
            <div className="space-y-6 pt-6 border-t border-zinc-100">
              <div className="relative rounded-3xl overflow-hidden border border-zinc-200 bg-zinc-50 group">
                <img 
                  ref={el => { imageRefs.current[activeItem.id] = el; }}
                  src={activeItem.image} 
                  alt="Homework" 
                  className="w-full h-auto block" 
                  onLoad={() => updateImageSize(activeItem.id)}
                />
                
                {/* Visual Overlay */}
                {activeItem.solution && showOverlay && (
                  <div className="absolute inset-0 pointer-events-none">
                    {activeItem.solution.visualAnswers.map((ans, idx) => {
                      const [ymin, xmin, ymax, xmax] = ans.box_2d;
                      const top = (ymin / 1000) * activeItem.imageSize.height;
                      const left = (xmin / 1000) * activeItem.imageSize.width;
                      const width = ((xmax - xmin) / 1000) * activeItem.imageSize.width;
                      const height = ((ymax - ymin) / 1000) * activeItem.imageSize.height;

                      return (
                        <motion.div
                          key={idx}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: idx * 0.05 }}
                          className={`absolute flex items-center justify-center pointer-events-none ${
                            ans.type === 'circle' ? 'border-2 border-[#1e3a8a] rounded-full' : ''
                          }`}
                          style={{
                            top: `${Math.max(0, Math.min(activeItem.imageSize.height - height, top))}px`,
                            left: `${Math.max(0, Math.min(activeItem.imageSize.width - width, left))}px`,
                            width: `${width}px`,
                            height: `${height}px`,
                            minWidth: ans.type === 'text' ? 'fit-content' : 'unset'
                          }}
                        >
                          {ans.type === 'text' && (
                            <span 
                              className="text-[#1e3a8a] font-bold whitespace-nowrap drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)] px-1.5 py-0.5 bg-white/40 backdrop-blur-[1px] rounded-md border border-white/20"
                              style={{ 
                                fontSize: `${fontSize}px`,
                                fontFamily: fontFamily,
                                letterSpacing: '0.02em'
                              }}
                            >
                              {ans.text}
                            </span>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
                  <div className="flex gap-2">
                    {activeItem.solution && (
                      <button 
                        onClick={() => setShowOverlay(!showOverlay)}
                        className="px-4 py-2 bg-white/90 backdrop-blur-md text-zinc-900 text-[10px] font-bold uppercase tracking-widest rounded-full hover:bg-white transition-all shadow-lg flex items-center gap-2"
                      >
                        <Eye className="w-3 h-3" />
                        {showOverlay ? 'Hide Answers' : 'Show Answers'}
                      </button>
                    )}
                    <button 
                      onClick={() => {
                        const newItems = items.filter(i => i.id !== activeItem.id);
                        setItems(newItems);
                        setActiveId(newItems.length > 0 ? newItems[0].id : null);
                      }}
                      className="px-4 py-2 bg-black/50 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-widest rounded-full hover:bg-black/70 transition-colors shadow-lg"
                    >
                      Remove
                    </button>
                  </div>

                  {/* Font Controls */}
                  {activeItem.solution && showOverlay && (
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-white/90 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-zinc-200 flex flex-col gap-4 min-w-[200px]"
                    >
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Font Size</span>
                          <span className="text-[10px] font-bold text-zinc-900">{fontSize}px</span>
                        </div>
                        <input 
                          type="range" 
                          min="8" 
                          max="32" 
                          value={fontSize} 
                          onChange={(e) => setFontSize(parseInt(e.target.value))}
                          className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                        />
                      </div>

                      <div className="space-y-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Font Style</span>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { name: 'Standard', value: 'Inter, sans-serif' },
                            { name: 'Classic', value: 'Georgia, serif' },
                            { name: 'Modern', value: 'JetBrains Mono, monospace' },
                            { name: 'Hand', value: 'cursive' }
                          ].map((f) => (
                            <button
                              key={f.value}
                              onClick={() => setFontFamily(f.value)}
                              className={`px-2 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                                fontFamily === f.value 
                                  ? 'bg-zinc-900 text-white border-zinc-900' 
                                  : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400'
                              }`}
                              style={{ fontFamily: f.value }}
                            >
                              {f.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>

              <div className="flex justify-center">
                {!activeItem.solution && (
                  <button
                    onClick={() => solveItem(activeItem.id)}
                    disabled={activeItem.loading || activeItem.verifying}
                    className="flex items-center gap-2 px-10 py-5 bg-zinc-900 hover:bg-zinc-800 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-2xl active:scale-95 disabled:opacity-50"
                  >
                    {activeItem.loading ? <Loader2 className="w-5 h-5 animate-spin" /> : activeItem.verifying ? <Sparkles className="w-5 h-5 animate-pulse" /> : <Sparkles className="w-5 h-5" />}
                    {activeItem.loading ? 'Solving...' : activeItem.verifying ? 'Verifying...' : 'Solve This Image'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {activeItem?.error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-bold flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            {activeItem.error}
          </div>
        )}

        {/* Export Button */}
        {activeItem?.solution && !activeItem.verifying && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex justify-center"
          >
            <button
              onClick={() => handleExport(activeItem.id)}
              className="flex items-center gap-3 px-12 py-6 bg-emerald-500 hover:bg-emerald-600 text-white font-black uppercase tracking-[0.2em] text-sm rounded-[30px] transition-all shadow-2xl hover:shadow-emerald-500/20 active:scale-95 group"
            >
              <Download className="w-6 h-6 group-hover:bounce" />
              Export Solved Image
            </button>
          </motion.div>
        )}

        {/* Solution Area */}
        <AnimatePresence mode="wait">
          {activeItem?.solution && (
            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-zinc-200 rounded-[40px] p-10 shadow-xl space-y-8"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-50 rounded-2xl">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight">AI Pro Solution</h3>
                    <p className="text-xs text-zinc-400 font-medium uppercase tracking-widest">Image {items.indexOf(activeItem) + 1} of {items.length}</p>
                  </div>
                </div>
              </div>

              <div className="markdown-body prose prose-zinc max-w-none">
                <Markdown>{activeItem.solution.markdownSolution}</Markdown>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sidebar */}
      <aside className="space-y-6">
        <div className="bg-zinc-900 text-white rounded-3xl p-8 space-y-6 shadow-xl">
          <h3 className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2">
            <Info className="w-4 h-4 text-emerald-400" />
            Capabilities
          </h3>
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Batch Processing</p>
              <p className="text-xs text-zinc-400 leading-relaxed">Upload multiple images at once and solve them all with one click.</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Visual Overlay</p>
              <p className="text-xs text-zinc-400 leading-relaxed">Answers are placed directly on your image in their correct locations.</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Pro Intelligence</p>
              <p className="text-xs text-zinc-400 leading-relaxed">Uses Gemini 3.1 Pro for the highest accuracy and reasoning capabilities.</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Multilingual</p>
              <p className="text-xs text-zinc-400 leading-relaxed">Supports Arabic, English, and many other languages automatically.</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl p-8 space-y-4 shadow-sm">
          <h3 className="text-[10px] font-black text-zinc-900 uppercase tracking-widest flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Instructions
          </h3>
          <ul className="text-xs text-zinc-500 space-y-3 font-medium">
            <li className="flex gap-2">
              <span className="text-zinc-900 font-black">1.</span>
              Take a clear photo of your homework page.
            </li>
            <li className="flex gap-2">
              <span className="text-zinc-900 font-black">2.</span>
              Upload the image using the box on the left.
            </li>
            <li className="flex gap-2">
              <span className="text-zinc-900 font-black">3.</span>
              Click "Solve Homework" and wait for the AI.
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
