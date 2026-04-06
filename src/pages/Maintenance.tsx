import React, { useEffect, useState } from 'react';
import { Hammer, Lock, Loader2 } from 'lucide-react';
import { getSetting } from '../lib/db';

export default function Maintenance() {
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [appName, setAppName] = useState('Saif AI Education');

  useEffect(() => {
    getSetting('themeColor').then(color => {
      if (color) setThemeColor(color);
    });
    getSetting('appName').then(name => {
      if (name) setAppName(name);
    });
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-xl mb-8 animate-bounce" style={{ backgroundColor: themeColor }}>
        <Hammer className="w-12 h-12 text-white" />
      </div>
      
      <div className="max-w-md space-y-4">
        <h1 className="text-4xl font-black text-zinc-900 tracking-tight">
          Under Maintenance
        </h1>
        <p className="text-zinc-500 text-lg leading-relaxed">
          We are currently performing scheduled maintenance to improve your experience. {appName} will be back online shortly.
        </p>
      </div>

      <div className="mt-12 flex flex-col items-center space-y-4">
        <div className="flex items-center space-x-2 text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="font-medium">Updating systems...</span>
        </div>
        
        <div className="p-4 bg-white rounded-2xl border border-zinc-200 shadow-sm flex items-center space-x-3">
          <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center">
            <Lock className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="text-sm text-zinc-500 font-medium">
            Admin access is still available.
          </p>
        </div>
      </div>

      <div className="fixed bottom-8 text-zinc-300 text-xs font-bold uppercase tracking-widest">
        &copy; {new Date().getFullYear()} {appName}
      </div>
    </div>
  );
}
