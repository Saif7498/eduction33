import React, { useEffect, useState } from 'react';
import { Globe2, MoreVertical, X } from 'lucide-react';

declare global {
  interface Window {
    google: any;
    googleTranslateElementInit: () => void;
  }
}

export default function LanguageSelector() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (document.getElementById('google-translate-script')) return;

    window.googleTranslateElementInit = () => {
      new window.google.translate.TranslateElement(
        { 
          pageLanguage: 'en',
          layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE 
        },
        'google_translate_element'
      );
    };

    const script = document.createElement('script');
    script.id = 'google-translate-script';
    script.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  return (
    <div className="fixed top-4 right-4 z-[100]">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-white/90 backdrop-blur-md p-2 rounded-full border border-zinc-200 shadow-xl text-zinc-500 hover:text-zinc-900 transition-all active:scale-95"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MoreVertical className="w-6 h-6" />}
      </button>

      {isOpen && (
        <div className="absolute top-12 right-0 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-zinc-200 shadow-2xl min-w-[200px] animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center space-x-2 mb-3 pb-2 border-b border-zinc-200">
            <Globe2 className="w-4 h-4 text-zinc-500" />
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Select Language</span>
          </div>
          <div id="google_translate_element" className="translate-widget-container overflow-hidden"></div>
        </div>
      )}
    </div>
  );
}
