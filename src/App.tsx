/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, Download, Sparkles, RefreshCw, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'enhance' | 'watermark'>('watermark');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setOriginalImage(e.target?.result as string);
      setProcessedImage(null);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleEnhance = async () => {
    if (!originalImage) return;

    setIsProcessing(true);
    setError(null);

    try {
      // Extract base64 data and mime type
      const match = originalImage.match(/^data:(.+);base64,(.+)$/);
      if (!match) throw new Error("Invalid image data");
      
      const mimeType = match[1];
      const base64Data = match[2];

      let prompt = "";
      if (mode === 'watermark') {
        prompt = "Strictly remove all visible watermarks, text overlays, logos, and copyright symbols from this image. Reconstruct the background and details behind the removed elements seamlessly to match the surrounding texture and lighting. Output a clean, high-quality image without any text.";
      } else {
        prompt = "Enhance this image significantly. Improve sharpness, color balance, and resolution. Reduce noise and compression artifacts while keeping the original subject natural and intact.";
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data
              }
            },
            {
              text: prompt
            }
          ]
        }
      });

      let foundImage = false;
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
            const newMimeType = part.inlineData.mimeType || 'image/png';
            setProcessedImage(`data:${newMimeType};base64,${part.inlineData.data}`);
            foundImage = true;
            break;
          }
        }
      }

      if (!foundImage) {
        throw new Error("The model did not return an image. It might have refused the request.");
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to process image. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (processedImage) {
      const link = document.createElement('a');
      link.href = processedImage;
      link.download = `enhanced-${mode}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleReset = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">PixelPure</h1>
          </div>
          {/* Removed version footer as requested */}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 min-h-[600px]">
          
          {/* Left Column: Input */}
          <div className="flex flex-col gap-6 order-1">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-white/70 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                Source Input
              </h2>
              {originalImage && (
                <button 
                  onClick={handleReset}
                  className="text-xs text-red-400 hover:text-red-300 transition-colors flex items-center gap-1 px-2 py-1 rounded-md hover:bg-red-500/10"
                >
                  <X className="w-3 h-3" /> Clear
                </button>
              )}
            </div>

            <div 
              className={`flex-1 border-2 border-dashed rounded-2xl transition-all duration-300 relative group overflow-hidden min-h-[300px] sm:min-h-[400px]
                ${originalImage ? 'border-white/10 bg-black/20' : 'border-white/20 hover:border-indigo-500/50 hover:bg-white/5 cursor-pointer'}
              `}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={handleDrop}
              onClick={() => !originalImage && fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileSelect} 
              />

              {originalImage ? (
                <div className="absolute inset-0 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                  <img 
                    src={originalImage} 
                    alt="Original" 
                    className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" 
                  />
                  <div className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-mono border border-white/10 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-white/50"></span>
                    ORIGINAL
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 text-white/40 group-hover:text-white/60 transition-colors p-6">
                  <div className="w-20 h-20 rounded-2xl bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 border border-white/5 group-hover:border-white/10">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-base sm:text-lg font-medium text-white/80">Click or drag image here</p>
                    <p className="text-xs sm:text-sm opacity-50 max-w-[200px] mx-auto">Supports high-res JPG, PNG, WEBP up to 10MB</p>
                  </div>
                </div>
              )}
            </div>

            {originalImage && !processedImage && !isProcessing && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-4 bg-white/5 p-4 rounded-2xl border border-white/10"
              >
                <div className="grid grid-cols-2 gap-2 p-1 bg-black/40 rounded-xl border border-white/5">
                  <button
                    onClick={() => setMode('watermark')}
                    className={`py-3 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                      mode === 'watermark' 
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span className="hidden sm:inline">Remove</span> Watermark
                  </button>
                  <button
                    onClick={() => setMode('enhance')}
                    className={`py-3 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                      mode === 'enhance' 
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    Enhance <span className="hidden sm:inline">Quality</span>
                  </button>
                </div>

                <button
                  onClick={handleEnhance}
                  className="w-full py-4 bg-white text-black rounded-xl font-bold hover:bg-indigo-50 transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 shadow-xl shadow-white/10"
                >
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  {mode === 'watermark' ? 'Start Watermark Removal' : 'Start Enhancement'}
                </button>
              </motion.div>
            )}
          </div>

          {/* Right Column: Output */}
          <div className="flex flex-col gap-6 order-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-white/70 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Enhanced Output
              </h2>
              {processedImage && (
                <div className="flex gap-2">
                  <button 
                    onClick={handleEnhance}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/60 hover:text-white"
                    title="Regenerate"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 bg-black/20 border border-white/10 rounded-2xl relative overflow-hidden flex items-center justify-center min-h-[300px] sm:min-h-[400px]">
              <AnimatePresence mode="wait">
                {isProcessing ? (
                  <motion.div 
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center gap-6 p-8 text-center"
                  >
                    <div className="relative w-20 h-20">
                      <div className="absolute inset-0 border-4 border-white/10 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-t-indigo-500 rounded-full animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="w-6 h-6 text-indigo-500 animate-pulse" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-lg font-medium text-white">Processing Image</p>
                      <p className="text-sm text-white/40 max-w-xs mx-auto">
                        {mode === 'watermark' 
                          ? 'Analyzing patterns and reconstructing background...' 
                          : 'Upscaling resolution and refining details...'}
                      </p>
                    </div>
                  </motion.div>
                ) : processedImage ? (
                  <motion.div 
                    key="result"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="relative w-full h-full flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
                  >
                    <img 
                      src={processedImage} 
                      alt="Processed" 
                      className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" 
                    />
                    <div className="absolute bottom-4 left-4 bg-indigo-500/90 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-mono border border-white/10 shadow-lg shadow-indigo-500/20 flex items-center gap-2">
                      <Sparkles className="w-3 h-3 text-white" />
                      PIXELPURE ENHANCED
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-white/20 flex flex-col items-center gap-4 p-6 text-center"
                  >
                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                      <ImageIcon className="w-8 h-8 opacity-50" />
                    </div>
                    <p className="text-sm font-medium">Waiting for input...</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {processedImage && (
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={handleDownload}
                className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-500 transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/20"
              >
                <Download className="w-5 h-5" />
                Download Enhanced Image
              </motion.button>
            )}

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3 text-red-400 text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>{error}</p>
              </motion.div>
            )}
          </div>

        </div>

        {/* Info Section */}
        <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { 
              title: "Smart Inpainting", 
              desc: "Intelligently reconstructs background textures behind removed watermarks.",
              icon: <Sparkles className="w-5 h-5 text-indigo-400" />
            },
            { 
              title: "Neural Upscaling", 
              desc: "Enhances resolution up to 4x while preserving sharp edges and details.",
              icon: <ImageIcon className="w-5 h-5 text-purple-400" />
            },
            { 
              title: "Artifact Removal", 
              desc: "Cleans up JPEG compression noise and digital artifacts automatically.",
              icon: <RefreshCw className="w-5 h-5 text-emerald-400" />
            }
          ].map((item, i) => (
            <div key={i} className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all hover:bg-white/[0.07] group">
              <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                {item.icon}
              </div>
              <h3 className="text-base font-medium text-white mb-2">{item.title}</h3>
              <p className="text-sm text-white/50 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

