import React, { useState, useEffect } from 'react';
import { getSetting } from '../lib/db';

interface AdPlaceholderProps {
  id: string;
  className?: string;
  slot?: string;
}

export default function AdPlaceholder({ id, className = '', slot = '' }: AdPlaceholderProps) {
  const [showAds, setShowAds] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');

  useEffect(() => {
    getSetting('enableAds').then(enabled => {
      if (enabled !== undefined) setShowAds(enabled);
    });
    getSetting('themeColor').then(color => {
      if (color) setThemeColor(color);
    });
  }, []);

  if (!showAds) return null;

  return (
    <div 
      id={`ad-${id}`}
      className={`bg-white/30 border border-zinc-200/50 rounded-2xl p-4 flex flex-col items-center justify-center min-h-[100px] relative overflow-hidden group ${className}`}
    >
      <div className="absolute top-2 left-2 text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Advertisement</div>
      
      {/* This is where the real ad code will go later */}
      <div className="text-zinc-500 text-sm font-medium text-center">
        <p>Ad Placement: {slot || id}</p>
        <p className="text-[10px] opacity-50 mt-1">Ad ID: {id}</p>
      </div>

      <div 
        className="absolute bottom-0 left-0 w-full h-0.5 opacity-20"
        style={{ backgroundColor: themeColor }}
      />
    </div>
  );
}
