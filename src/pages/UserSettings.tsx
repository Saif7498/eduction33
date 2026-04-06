import React, { useState, useEffect } from 'react';
import { getSetting, saveSetting } from '../lib/db';
import { Palette, Moon, Sun, CheckCircle2, Settings, MessageSquare } from 'lucide-react';
import { auth } from '../lib/firebase';
import { useNavigate } from 'react-router-dom';

export default function UserSettings() {
  const navigate = useNavigate();
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [isEnabled, setIsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const colors = [
    { name: 'Red', value: '#ef4444' },
    { name: 'Blue', value: '#3b82f6' },
    { name: 'Green', value: '#22c55e' },
    { name: 'Purple', value: '#a855f7' },
    { name: 'Orange', value: '#f97316' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Teal', value: '#14b8a6' },
    { name: 'Indigo', value: '#6366f1' },
    { name: 'White', value: '#ffffff' },
    { name: 'Black', value: '#000000' },
  ];

  useEffect(() => {
    const loadSettings = async () => {
      const mode = await getSetting('userThemeMode');
      const color = await getSetting('userThemeColor');
      const adminColor = await getSetting('themeColor');
      const userCustom = await getSetting('enableUserCustomization');
      
      if (userCustom !== undefined) setIsEnabled(userCustom);
      if (mode) setThemeMode(mode);
      if (color) {
        setThemeColor(color);
      } else if (adminColor) {
        setThemeColor(adminColor);
      }

      const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
      const storedAdminMobile = await getSetting('adminMobile') || '8379975036';
      const userProfileStr = localStorage.getItem('user_profile');
      
      let isMaster = auth.currentUser?.email?.toLowerCase() === 'saifali847108@gmail.com' || 
                     auth.currentUser?.email?.toLowerCase() === storedAdminEmail.toLowerCase();
      
      if (userProfileStr) {
        const profile = JSON.parse(userProfileStr);
        if ((profile.email && profile.email.trim() !== '' && (profile.email.toLowerCase() === 'saifali847108@gmail.com' || profile.email.toLowerCase() === storedAdminEmail.toLowerCase())) ||
            (profile.mobile && profile.mobile.trim() !== '' && (profile.mobile.replace('+91', '') === '8379975036' || profile.mobile.replace('+91', '') === storedAdminMobile.replace('+91', ''))) ||
            profile.role === 'admin') {
          isMaster = true;
        }
      }
      setIsAdmin(isMaster);

      setLoading(false);
    };
    loadSettings();
  }, []);

  const handleModeChange = async (mode: 'dark' | 'light') => {
    setThemeMode(mode);
    await saveSetting('userThemeMode', mode);
    if (mode === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  };

  const handleColorChange = async (color: string) => {
    setThemeColor(color);
    await saveSetting('userThemeColor', color);
    // We also need to trigger a re-render or reload to apply the color globally
    window.location.reload();
  };

  if (loading) return null;

  if (!isEnabled) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <Palette className="w-16 h-16 text-zinc-800 mx-auto" />
          <h1 className="text-2xl font-bold text-zinc-900">Customization Disabled</h1>
          <p className="text-zinc-500">The administrator has disabled user theme customization.</p>
          <button 
            onClick={() => window.history.back()}
            className="px-6 py-2 bg-white border border-zinc-200 rounded-xl text-zinc-900 hover:bg-zinc-100 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto border border-zinc-200">
            <Palette className="w-8 h-8 text-zinc-500" />
          </div>
          <h1 className="text-3xl font-bold">App Theme & Appearance</h1>
          <p className="text-zinc-500">Customize the look and feel of the application.</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl p-6 space-y-8">
          
          {isAdmin && (
            <div className="pb-6 border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-zinc-100 rounded-2xl flex items-center justify-center">
                  <Settings className="w-6 h-6 text-zinc-500" />
                </div>
                <div>
                  <h3 className="font-bold text-zinc-900">Admin Panel</h3>
                  <p className="text-xs text-zinc-500">Manage app settings & users</p>
                </div>
              </div>
              <button 
                onClick={() => navigate('/admin')}
                className="px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-bold rounded-xl hover:bg-zinc-200 transition-colors"
              >
                Open
              </button>
            </div>
          )}

          <div className="pb-6 border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-zinc-100 rounded-2xl flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-zinc-500" />
              </div>
              <div>
                <h3 className="font-bold text-zinc-900">Complaints</h3>
                <p className="text-xs text-zinc-500">Submit an issue or feedback</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/complaints')}
              className="px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-bold rounded-xl hover:bg-zinc-200 transition-colors"
            >
              Open
            </button>
          </div>

          {/* Light / Dark Mode */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
              <Moon className="w-5 h-5 text-zinc-500" />
              <span>Theme Mode</span>
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleModeChange('dark')}
                className={`flex items-center justify-center space-x-2 p-4 rounded-2xl border transition-all ${
                  themeMode === 'dark' 
                    ? 'bg-zinc-100 border-zinc-600 shadow-lg' 
                    : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <Moon className="w-5 h-5" />
                <span className="font-medium">Dark Mode</span>
              </button>
              <button
                onClick={() => handleModeChange('light')}
                className={`flex items-center justify-center space-x-2 p-4 rounded-2xl border transition-all ${
                  themeMode === 'light' 
                    ? 'bg-zinc-100 border-zinc-600 shadow-lg' 
                    : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <Sun className="w-5 h-5" />
                <span className="font-medium">Light Mode</span>
              </button>
            </div>
          </div>

          {/* Primary Color */}
          <div className="pt-6 border-t border-zinc-200 space-y-4">
            <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
              <Palette className="w-5 h-5 text-zinc-500" />
              <span>Primary Color</span>
            </h3>
            <div className="grid grid-cols-5 gap-4">
              {colors.map((c) => (
                <button
                  key={c.value}
                  onClick={() => handleColorChange(c.value)}
                  className="relative w-full aspect-square rounded-2xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95 shadow-lg"
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                >
                  {themeColor === c.value && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-2xl">
                      <CheckCircle2 className="w-6 h-6 text-zinc-900 drop-shadow-md" />
                    </div>
                  )}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-500 text-center mt-4">
              Changing the primary color will refresh the app to apply changes everywhere.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
