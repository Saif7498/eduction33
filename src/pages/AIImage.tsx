import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { ImageIcon, Send, Download, Trash2, AlertCircle, Loader2, Ban, Sparkles, Share2, Lock } from 'lucide-react';
import { getSetting } from '../lib/db';
import { db, auth } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import AdPlaceholder from '../components/AdPlaceholder';

export default function AIImage() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [error, setError] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isPremiumLocked, setIsPremiumLocked] = useState(false);
  const [safetyPrompt, setSafetyPrompt] = useState("Generate an educational and safe image. Do not generate inappropriate, sexual, or harmful content. Specifically, do not generate images of females or inappropriate human figures.");
  const [restrictedKeywords, setRestrictedKeywords] = useState("female, woman, girl, nude, sexy, violence, blood");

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
    getSetting('appMode').then(async mode => {
      setIsPremiumLocked(false);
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

    const lowerPrompt = prompt.toLowerCase();
    const keywords = restrictedKeywords.split(',').map(k => k.trim().toLowerCase());
    const foundRestricted = keywords.find(k => k && lowerPrompt.includes(k));
    
    if (foundRestricted) {
      setError(`Your prompt contains a restricted keyword: "${foundRestricted}". Please rephrase your prompt to be safe and educational.`);
      return;
    }

    setIsGenerating(true);
    setError('');
    setGeneratedImage(null);

    if (!navigator.onLine) {
      setError('Aap ka internet band hai. AI Image ke liye internet zaroori hai.');
      setIsGenerating(false);
      return;
    }

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("API Key is missing. Please configure GEMINI_API_KEY in Netlify environment variables.");
      }
      const ai = new GoogleGenAI({ apiKey });
      const fullPrompt = `${safetyPrompt}\n\nUser Prompt: ${prompt}`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: fullPrompt }] }],
      });

      let imageUrl = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (imageUrl) {
        setGeneratedImage(imageUrl);
      } else {
        setError('Failed to generate image. The AI might have blocked the prompt due to safety guidelines.');
      }
    } catch (err) {
      console.error('AI Image Error:', err);
      setError('Failed to generate image. Please try again with a different prompt.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `ai-image-${Date.now()}.png`;
    link.click();
  };

  const shareImage = async () => {
    if (!generatedImage) return;
    try {
      const blob = await (await fetch(generatedImage)).blob();
      const file = new File([blob], 'ai-image.png', { type: 'image/png' });
      if (navigator.share) {
        await navigator.share({
          files: [file],
          title: 'AI Generated Image',
          text: 'Check out this image I generated with AI!',
        });
      } else {
        setError('Sharing is not supported on this browser.');
      }
    } catch (err) {
      console.error('Share error:', err);
    }
  };

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mb-6 border border-red-100">
          <Ban className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Access Restricted</h1>
        <p className="text-zinc-500 max-w-xs">Your account has been blocked by the administrator. You cannot use AI features.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-white hover:bg-black text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (isPremiumLocked) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mb-6 border border-amber-100">
          <Lock className="w-10 h-10 text-amber-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Premium Feature</h1>
        <p className="text-zinc-500 max-w-xs">This feature is currently available for premium users only. Please contact the administrator.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-white hover:bg-black text-zinc-900 rounded-xl transition-colors"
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
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">AI Image Disabled</h1>
        <p className="text-zinc-500 max-w-xs">This feature has been disabled by the administrator.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-white hover:bg-black text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center space-x-3 mb-8">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm border border-zinc-200">
            <ImageIcon className="w-5 h-5" style={{ color: themeColor }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">AI Image Generator</h1>
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl p-6 space-y-6 shadow-sm">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-500">Describe the image you want to create</label>
            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., A beautiful Islamic library with ancient scrolls and golden sunlight..."
                className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl px-6 py-4 pr-14 text-zinc-900 focus:outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200 transition-all min-h-[120px] resize-none"
              />
              <button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                className="absolute right-3 bottom-3 p-3 rounded-xl transition-all disabled:opacity-50 shadow-sm"
                style={{ backgroundColor: themeColor }}
              >
                {isGenerating ? <Loader2 className="w-5 h-5 text-zinc-900 animate-spin" /> : <Send className="w-5 h-5 text-zinc-900" />}
              </button>
            </div>
            <p className="text-[10px] text-zinc-500 italic">Note: Strict safety filters are active. Avoid restricted content.</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl flex items-center space-x-3 animate-in fade-in slide-in-from-top-2 shadow-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <div className="aspect-square w-full bg-zinc-50 rounded-2xl border border-zinc-200 flex items-center justify-center relative overflow-hidden group shadow-inner">
            {isGenerating ? (
              <div className="flex flex-col items-center space-y-4">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-zinc-200 border-t-red-500 rounded-full animate-spin" style={{ borderTopColor: themeColor }}></div>
                  <Sparkles className="w-6 h-6 text-yellow-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                <p className="text-zinc-500 font-medium animate-pulse">Creating your masterpiece...</p>
              </div>
            ) : generatedImage ? (
              <>
                <img src={generatedImage} alt="AI Generated" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-4">
                  <button 
                    onClick={downloadImage}
                    className="p-4 bg-white/90 backdrop-blur-md rounded-2xl hover:bg-white transition-all text-zinc-900 shadow-lg"
                    title="Download"
                  >
                    <Download className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={shareImage}
                    className="p-4 bg-white/90 backdrop-blur-md rounded-2xl hover:bg-white transition-all text-zinc-900 shadow-lg"
                    title="Share"
                  >
                    <Share2 className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={() => setGeneratedImage(null)}
                    className="p-4 bg-red-500/90 backdrop-blur-md rounded-2xl hover:bg-red-500 transition-all text-zinc-900 shadow-lg"
                    title="Delete"
                  >
                    <Trash2 className="w-6 h-6" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center space-y-4 text-zinc-500">
                <ImageIcon className="w-16 h-16 opacity-50" />
                <p className="text-sm">Your image will appear here</p>
              </div>
            )}
          </div>
        </div>

        <AdPlaceholder id="image-bottom" slot="Image Page Bottom" />
      </div>
    </div>
  );
}
