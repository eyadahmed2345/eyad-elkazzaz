import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Sparkles, Loader2, Download, Send, AlertCircle, Image as ImageIcon, Upload, Key, Info, Wand2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function AIImageGen() {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);
  const [baseImage, setBaseImage] = useState<string | null>(null);

  useEffect(() => {
    checkKey();
  }, []);

  const checkKey = async () => {
    try {
      const selected = await window.aistudio.hasSelectedApiKey();
      setHasKey(selected);
    } catch (e) {
      console.error("Error checking API key:", e);
    }
  };

  const handleSelectKey = async () => {
    await window.aistudio.openSelectKey();
    setHasKey(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBaseImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateImage = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY });

      const contents: any = {
        parts: [{ text: prompt }]
      };

      if (baseImage) {
        contents.parts.unshift({
          inlineData: {
            data: baseImage.split(',')[1],
            mimeType: 'image/png'
          }
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents,
        config: {
          imageConfig: {
            aspectRatio: "1:1",
            imageSize: "1K"
          }
        }
      });

      let foundImage = false;
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64 = part.inlineData.data;
          setImage(`data:image/png;base64,${base64}`);
          foundImage = true;
          break;
        }
      }

      if (!foundImage) {
        throw new Error("No image was generated. Please try a more descriptive prompt.");
      }
    } catch (err: any) {
      console.error("AI Generation Error:", err);
      if (err.message?.includes("Requested entity was not found")) {
        setHasKey(false);
        setError("API Key error. Please re-select your key.");
      } else {
        setError(err.message || "Failed to generate image.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!hasKey) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-8 bg-white border border-zinc-200 rounded-3xl shadow-sm">
        <div className="p-6 bg-zinc-100 rounded-full">
          <Key className="w-12 h-12 text-zinc-400" />
        </div>
        <div className="text-center space-y-2 max-w-md px-6">
          <h3 className="text-xl font-black uppercase tracking-tight">API Key Required</h3>
          <p className="text-sm text-zinc-500 font-medium">
            To use the high-quality AI Image generator, you need to select a paid Google Cloud API key.
          </p>
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-xs text-emerald-600 hover:underline font-bold"
          >
            Learn about billing & keys
          </a>
        </div>
        <button
          onClick={handleSelectKey}
          className="px-8 py-4 bg-zinc-900 text-white font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-zinc-800 transition-all shadow-xl active:scale-95"
        >
          Select API Key
        </button>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[1fr_350px] gap-12 items-start">
      <div className="space-y-8">
        {/* Input Area */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              AI Studio Pro
            </div>
            {baseImage && (
              <button 
                onClick={() => setBaseImage(null)}
                className="text-[10px] font-bold text-red-500 uppercase tracking-widest hover:underline"
              >
                Remove Base Image
              </button>
            )}
          </div>

          <div className="flex gap-4">
            <div className="flex-1 space-y-4">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={baseImage ? "Describe the changes you want to make to this image..." : "Describe the image you want to create in detail..."}
                className="w-full min-h-[120px] p-4 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/5 focus:border-zinc-900 transition-all resize-none"
              />
              
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 rounded-xl cursor-pointer transition-colors text-xs font-bold text-zinc-600">
                  <Upload className="w-4 h-4" />
                  {baseImage ? 'Change Image' : 'Upload for Editing'}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>

                <button
                  onClick={generateImage}
                  disabled={loading || !prompt.trim()}
                  className="flex items-center gap-2 px-8 py-4 bg-zinc-900 hover:bg-zinc-800 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl active:scale-95 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  {loading ? 'Processing...' : baseImage ? 'Edit Image' : 'Generate'}
                </button>
              </div>
            </div>

            {baseImage && (
              <div className="w-32 aspect-square rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-50 flex-shrink-0">
                <img src={baseImage} alt="Base" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-bold flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Result Area */}
        <AnimatePresence mode="wait">
          {image ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative aspect-square max-w-2xl mx-auto bg-white rounded-[40px] overflow-hidden shadow-2xl border border-zinc-200 group"
            >
              <img src={image} alt="Generated" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = image;
                    link.download = `ai-snap-${Date.now()}.png`;
                    link.click();
                  }}
                  className="p-5 bg-white text-zinc-900 rounded-full hover:scale-110 transition-transform shadow-2xl"
                >
                  <Download className="w-6 h-6" />
                </button>
              </div>
            </motion.div>
          ) : !loading && (
            <div className="aspect-square max-w-2xl mx-auto border-4 border-dashed border-zinc-100 rounded-[40px] flex flex-col items-center justify-center text-zinc-300 space-y-4">
              <ImageIcon className="w-16 h-16" />
              <p className="font-black uppercase tracking-widest text-xs">Your masterpiece will appear here</p>
            </div>
          )}
        </AnimatePresence>
      </div>

      <aside className="space-y-6">
        <div className="bg-zinc-900 text-white rounded-3xl p-8 space-y-6 shadow-xl">
          <h3 className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2">
            <Info className="w-4 h-4 text-emerald-400" />
            AI Capabilities
          </h3>
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">High Accuracy</p>
              <p className="text-xs text-zinc-400 leading-relaxed">Powered by the latest Gemini 3.1 model for photorealistic and precise rendering.</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Image Editing</p>
              <p className="text-xs text-zinc-400 leading-relaxed">Upload an existing image and describe the modifications you want to apply.</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl p-8 space-y-4 shadow-sm">
          <h3 className="text-[10px] font-black text-zinc-900 uppercase tracking-widest">Pro Tip</h3>
          <p className="text-xs text-zinc-500 leading-relaxed font-medium">
            For best results, describe the style (e.g., "cinematic", "minimalist", "3D render") and lighting in your prompt.
          </p>
        </div>
      </aside>
    </div>
  );
}
