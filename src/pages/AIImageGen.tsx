import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Image as ImageIcon, Send, Loader2, AlertCircle, Download, Trash2, Info, WifiOff, Ban } from 'lucide-react';
import { getSetting } from '../lib/db';
import { db, auth } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function AIImageGen() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [aiImageLogo, setAiImageLogo] = useState('');
  const [safetyPrompt, setSafetyPrompt] = useState("STRICT SAFETY RULES:\n1. DO NOT generate any sexual or inappropriate content.\n2. DO NOT generate any images of women, girls, or females of any age.\n3. DO NOT generate images of men and women together.\n4. DO NOT generate any naked or nude images of men, women, or anyone of any age.\n5. If the prompt asks for a person, try to generate a generic non-human character or an object instead if possible, or refuse if it violates the restrictions.");
  const [restrictedKeywords, setRestrictedKeywords] = useState('woman, girl, lady, female, nude, naked, bikini, sexy, hot, model, actress');

  useEffect(() => {
    const loadSettings = async () => {
    const checkStatus = async () => {
      if (auth.currentUser) {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists() && userDoc.data().isBlocked) {
          setIsBlocked(true);
        }
      }
    };
    checkStatus();

    getSetting('themeColor').then(color => {
      if (color) setThemeColor(color);
    });
    getSetting('enableAIImage').then(enabled => {
      if (enabled !== undefined) setIsEnabled(enabled);
    });
    getSetting('aiImageLogo').then(logo => {
      if (logo) setAiImageLogo(logo);
    });
    getSetting('aiImageSafetyPrompt').then(val => {
      if (val) setSafetyPrompt(val);
    });
    getSetting('aiImageRestrictedKeywords').then(val => {
      if (val) setRestrictedKeywords(val);
    });
  };
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    return () => window.removeEventListener('settings_updated', loadSettings);
}, []);

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    if (!process.env.GEMINI_API_KEY) {
      setError('AI API key is missing. Please configure GEMINI_API_KEY in your deployment environment (e.g., Netlify).');
      return;
    }

    // Safety Filter Check (Client-side basic check)
    const lowerPrompt = prompt.toLowerCase();
    const forbiddenWords = restrictedKeywords.split(',').map(w => w.trim().toLowerCase()).filter(w => w.length > 0);
    
    if (forbiddenWords.some(word => lowerPrompt.includes(word))) {
      setError('Sorry, I cannot generate images of people or inappropriate content as per safety guidelines.');
      return;
    }

    setIsGenerating(true);
    setError('');
    setGeneratedImage(null);

    if (!navigator.onLine) {
      setError('Aap ka internet band hai. AI Image generation ke liye internet zaroori hai. Kripya apna network check karein.');
      setIsGenerating(false);
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Using gemini-2.5-flash-image as per guidelines
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: `Generate an image based on this prompt: ${prompt}. \n${safetyPrompt}`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1"
          }
        }
      });

      let foundImage = false;
      if (response.candidates && response.candidates[0] && response.candidates[0].content && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64Data = part.inlineData.data;
            setGeneratedImage(`data:image/png;base64,${base64Data}`);
            foundImage = true;
            break;
          }
        }
      }

      if (!foundImage) {
        setError('The AI refused to generate this image due to safety restrictions or could not process the prompt.');
      }
    } catch (err) {
      console.error('AI Image Generation Error:', err);
      setError('Failed to generate image. The prompt might have violated safety policies or there was a connection error.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `ai-generated-${Date.now()}.png`;
    link.click();
  };

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-red-500/10 rounded-3xl flex items-center justify-center mb-6 border border-red-500/20">
          <Ban className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Access Restricted</h1>
        <p className="text-zinc-500 max-w-xs">Your account has been blocked by the administrator. You cannot use AI features.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (!isEnabled) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-6 border border-zinc-200">
          <ImageIcon className="w-10 h-10 text-zinc-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">AI Image Generation Disabled</h1>
        <p className="text-zinc-500 max-w-xs">This feature has been disabled by the administrator.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col p-6">
      <div className="max-w-3xl mx-auto w-full space-y-8">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-zinc-200 overflow-hidden">
            {aiImageLogo ? (
              <img src={aiImageLogo} alt="AI Image Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <ImageIcon className="w-6 h-6" style={{ color: themeColor }} />
            )}
          </div>
          <div>
            <h1 className="text-3xl font-bold">AI Image Generator</h1>
            <p className="text-zinc-500">Turn your imagination into reality</p>
          </div>
        </div>

        {!navigator.onLine && (
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center space-x-3 text-red-500 animate-in fade-in slide-in-from-top-4">
            <WifiOff className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm">Aap ka internet band hai. AI Image generation ke liye internet zaroori hai.</p>
          </div>
        )}

        <div className="bg-white/50 border border-zinc-200 p-6 rounded-3xl space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Enter your prompt</label>
            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. A futuristic city with neon lights, digital art style..."
                className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl px-6 py-4 pr-14 text-zinc-900 focus:outline-none focus:border-zinc-300 transition-colors min-h-[120px] resize-none"
              />
              <button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                className="absolute right-3 bottom-3 p-3 rounded-xl transition-all disabled:opacity-50 hover:scale-105 active:scale-95"
                style={{ backgroundColor: themeColor }}
              >
                {isGenerating ? <Loader2 className="w-6 h-6 text-zinc-900 animate-spin" /> : <Send className="w-6 h-6 text-zinc-900" />}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-2xl flex items-center space-x-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        <div className="aspect-square w-full max-w-md mx-auto bg-white rounded-3xl border border-zinc-200 flex items-center justify-center overflow-hidden relative group">
          {isGenerating ? (
            <div className="flex flex-col items-center space-y-4">
              <Loader2 className="w-12 h-12 animate-spin" style={{ color: themeColor }} />
              <p className="text-zinc-500 animate-pulse">Generating your masterpiece...</p>
            </div>
          ) : generatedImage ? (
            <>
              <img 
                src={generatedImage} 
                alt="AI Generated" 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-4">
                <button 
                  onClick={handleDownload}
                  className="p-4 bg-white/10 hover:bg-white/20 rounded-2xl backdrop-blur-md transition-all hover:scale-110"
                  title="Download Image"
                >
                  <Download className="w-6 h-6 text-zinc-900" />
                </button>
                <button 
                  onClick={() => setGeneratedImage(null)}
                  className="p-4 bg-red-500/20 hover:bg-red-500/40 rounded-2xl backdrop-blur-md transition-all hover:scale-110"
                  title="Clear"
                >
                  <Trash2 className="w-6 h-6 text-red-500" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center space-y-2 text-zinc-600">
              <ImageIcon className="w-16 h-16 opacity-20" />
              <p className="text-sm">Your image will appear here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
