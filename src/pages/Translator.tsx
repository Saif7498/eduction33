import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Languages, Copy, Check, AlertCircle, ArrowRightLeft, WifiOff, Ban } from 'lucide-react';
import { getSetting } from '../lib/db';
import { db, auth } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { translations, Language } from '../lib/translations';

import { LANGUAGES } from '../constants';

export default function Translator() {
  const [lang, setLang] = useState<Language>('en');
  const t = translations[lang];
  const [inputText, setInputText] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('Auto Detect');
  const [targetLanguage, setTargetLanguage] = useState('Hindi');
  const [outputText, setOutputText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [isOnline, setIsOnline] = useState(true); // Default to true, only set to false if fetch fails
  const [isEnabled, setIsEnabled] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);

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

      getSetting('enableInstantTranslator').then(enabled => {
        if (enabled !== undefined) setIsEnabled(enabled);
      });
    };

    loadSettings();
    window.addEventListener('settings_updated', loadSettings);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Initial check
    setIsOnline(navigator.onLine);
    
    return () => {
      window.removeEventListener('settings_updated', loadSettings);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Automatic translation when typing (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputText.trim() && isOnline) {
        handleTranslate();
      } else if (!inputText.trim()) {
        setOutputText('');
      }
    }, 1000); // Wait 1 second after typing stops before translating

    return () => clearTimeout(timer);
  }, [inputText, sourceLanguage, targetLanguage, isOnline]);

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    if (!navigator.onLine) {
      setErrorMsg(t.internetOff || 'Aap ka internet band hai. Translation ke liye internet zaroori hai. Kripya apna network check karein.');
      setIsOnline(false);
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      setErrorMsg(t.apiKeyMissing || 'AI API key is missing. Please configure GEMINI_API_KEY in your deployment environment (e.g., Netlify).');
      return;
    }

    setIsTranslating(true);
    setErrorMsg('');
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("API Key is missing. Please configure GEMINI_API_KEY in Netlify environment variables.");
      }
      const ai = new GoogleGenAI({ apiKey });
      const prompt = sourceLanguage === 'Auto Detect' 
        ? `Translate the following text to ${targetLanguage}. Return ONLY the translated text without any extra comments.\n\nText:\n"${inputText}"`
        : `Translate the following text from ${sourceLanguage} to ${targetLanguage}. Return ONLY the translated text without any extra comments.\n\nText:\n"${inputText}"`;
        
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      setOutputText(response.text || '');
      setIsOnline(true);
    } catch (error: any) {
      console.error('Translation error:', error);
      if (error.message?.includes('fetch') || error.message?.includes('network')) {
        setIsOnline(false);
        setErrorMsg('Network error. Please check your internet connection.');
      } else {
        setErrorMsg('Failed to translate text. Please try again.');
      }
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSwap = () => {
    if (sourceLanguage !== 'Auto Detect') {
      setSourceLanguage(targetLanguage);
      setTargetLanguage(sourceLanguage);
      setInputText(outputText);
      setOutputText(inputText);
    }
  };

  const copyToClipboard = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
          <Languages className="w-10 h-10 text-zinc-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">{t.translatorDisabled || 'Translator Disabled'}</h1>
        <p className="text-zinc-500 max-w-xs">{t.featureDisabledByAdmin || 'This feature has been disabled by the administrator. Please contact support if you believe this is an error.'}</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl transition-colors"
        >
          {t.goBack || 'Go Back'}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center space-x-3 mb-8">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg border border-zinc-200">
            <Languages className="w-5 h-5" style={{ color: themeColor }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{t.translator || 'Text Translator'}</h1>
        </div>

        {!isOnline && (
          <div className="bg-yellow-500/10 border border-yellow-500/50 text-yellow-500 p-4 rounded-xl flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm">{t.offlineInfo || 'You are currently offline. Translation requires an internet connection to reach the AI servers.'}</p>
          </div>
        )}

        {errorMsg && isOnline && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-xl flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm">{errorMsg}</p>
          </div>
        )}

        {!isOnline && (
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center space-x-3 text-red-500 mb-6 animate-in fade-in slide-in-from-top-4">
            <WifiOff className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm">Aap ka internet band hai. Translation ke liye internet zaroori hai.</p>
          </div>
        )}

        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xl">
          {/* Language Selectors Header */}
          <div className="flex flex-col sm:flex-row items-center justify-between bg-zinc-100/50 border-b border-zinc-200 p-2">
            <div className="flex-1 w-full sm:w-auto flex justify-center sm:justify-start">
              <select 
                value={sourceLanguage}
                onChange={(e) => setSourceLanguage(e.target.value)}
                className="bg-transparent text-zinc-600 font-medium text-sm p-2 focus:outline-none cursor-pointer hover:text-zinc-900 transition-colors text-center sm:text-left w-full sm:w-auto"
              >
                <option value="Auto Detect" className="bg-white text-zinc-900">{t.autoDetect || 'Detect Language'}</option>
                {LANGUAGES.map(lang => (
                  <option key={lang} value={lang} className="bg-white text-zinc-900">{lang}</option>
                ))}
              </select>
            </div>
            
            <button 
              onClick={handleSwap}
              disabled={sourceLanguage === 'Auto Detect'}
              className="p-2 text-zinc-500 hover:text-zinc-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors my-2 sm:my-0"
              title={t.swapLanguages || 'Swap Languages'}
            >
              <ArrowRightLeft className="w-5 h-5" />
            </button>

            <div className="flex-1 w-full sm:w-auto flex justify-center sm:justify-end">
              <select 
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="bg-transparent font-medium text-sm p-2 focus:outline-none cursor-pointer hover:text-zinc-900 transition-colors text-center sm:text-right w-full sm:w-auto"
                style={{ color: themeColor }}
              >
                {LANGUAGES.map(lang => (
                  <option key={lang} value={lang} className="bg-white text-zinc-900">{lang}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Text Areas */}
          <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-zinc-800">
            {/* Source Text */}
            <div className="flex-1 flex flex-col relative">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={t.typeToTranslate || 'Type here to translate automatically...'}
                className="w-full bg-transparent p-6 text-xl text-zinc-200 resize-none focus:outline-none min-h-[250px] placeholder:text-zinc-600"
              />
              <div className="absolute bottom-4 right-4">
                <button
                  onClick={handleTranslate}
                  disabled={isTranslating || !inputText.trim() || !isOnline}
                  className="px-6 py-2 rounded-full font-medium text-zinc-900 transition-opacity disabled:opacity-50 flex items-center space-x-2 shadow-lg"
                  style={{ backgroundColor: themeColor }}
                >
                  <span>{isTranslating ? (t.submitting || 'Translating...') : (t.translate || 'Translate')}</span>
                </button>
              </div>
            </div>

            {/* Target Text */}
            <div className="flex-1 flex flex-col bg-white/30 relative">
              <div className="w-full p-6 text-xl text-zinc-200 min-h-[250px] whitespace-pre-wrap">
                {outputText ? (
                  outputText
                ) : (
                  <span className="text-zinc-600">{t.translationAppearHere || 'Translation will appear here...'}</span>
                )}
              </div>
              {outputText && (
                <div className="absolute bottom-4 right-4 flex space-x-2">
                  <button
                    onClick={copyToClipboard}
                    className="p-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 rounded-full transition-colors shadow-lg"
                    title="Copy translation"
                  >
                    {copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
