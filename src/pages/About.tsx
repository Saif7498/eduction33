import React, { useState, useEffect } from 'react';
import { Info, Shield, Mic, Languages, Share2, Download, Wand2, Globe2, Zap, Folder as FolderIcon, FileText } from 'lucide-react';
import { getSetting } from '../lib/db';

export default function About() {
  const [appName, setAppName] = useState('Saif AI Education');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [appLogo, setAppLogo] = useState('');
  const [enableTranslation, setEnableTranslation] = useState(true);
  const [enableSharing, setEnableSharing] = useState(true);
  const [enableAIEdit, setEnableAIEdit] = useState(true);
  const [enableGlobalTranslate, setEnableGlobalTranslate] = useState(true);
  const [enableInstantTranslator, setEnableInstantTranslator] = useState(true);
  const [enableFolders, setEnableFolders] = useState(true);
  const [enableNotes, setEnableNotes] = useState(true);
  const [enablePrivacyShield, setEnablePrivacyShield] = useState(true);
  const [aboutSections, setAboutSections] = useState<any[]>([
    { id: '1', title: 'Our Mission', content: 'To provide a high-quality, free platform for Islamic education and self-learning through modern AI tools.' },
    { id: '2', title: 'Privacy Policy', content: 'We value your privacy. Your data is encrypted and only accessible by you. We do not share your information with third parties.' },
    { id: '3', title: 'Community Support', content: 'This app is built for the community. If you have any suggestions or find any bugs, please contact us.' }
  ]);

  useEffect(() => {
    const loadSettings = async () => {
      const name = await getSetting('appName');
      const color = await getSetting('themeColor');
      const logo = await getSetting('appLogo');
      const trans = await getSetting('enableTranslation');
      const share = await getSetting('enableSharing');
      const aiEdit = await getSetting('enableAIEdit');
      const globalTrans = await getSetting('enableGlobalTranslate');
      const instantTrans = await getSetting('enableInstantTranslator');
      const folders = await getSetting('enableFolders');
      const notes = await getSetting('enableNotes');
      const privacy = await getSetting('enablePrivacyShield');
      const customSections = await getSetting('aboutSections');
      
      if (name) setAppName(name);
      if (color) setThemeColor(color);
      if (logo) setAppLogo(logo);
      if (trans !== undefined) setEnableTranslation(trans);
      if (share !== undefined) setEnableSharing(share);
      if (aiEdit !== undefined) setEnableAIEdit(aiEdit);
      if (globalTrans !== undefined) setEnableGlobalTranslate(globalTrans);
      if (instantTrans !== undefined) setEnableInstantTranslator(instantTrans);
      if (folders !== undefined) setEnableFolders(folders);
      if (notes !== undefined) setEnableNotes(notes);
      if (privacy !== undefined) setEnablePrivacyShield(privacy);
      if (customSections) setAboutSections(customSections);
    };
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    return () => window.removeEventListener('settings_updated', loadSettings);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-16">
        {/* Hero Section */}
        <div className="text-center space-y-6 flex flex-col items-center">
          {appLogo && (
            <img src={appLogo} alt="App Logo" className="w-28 h-28 object-contain rounded-3xl shadow-2xl mb-4 p-2 bg-white border border-zinc-200" referrerPolicy="no-referrer" />
          )}
          <h1 className="text-5xl font-black tracking-tighter text-zinc-900 sm:text-6xl">
            About <span style={{ color: themeColor }}>{appName}</span>
          </h1>
          <p className="text-xl text-zinc-500 max-w-2xl mx-auto leading-relaxed">
            The ultimate all-in-one tool for recording, translating, and editing your voice notes with the power of Artificial Intelligence, specifically designed for students and educators.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
            <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Globe2 className="w-7 h-7 text-emerald-500" />
            </div>
            <h3 className="text-2xl font-bold mb-3">Islami Education</h3>
            <p className="text-zinc-500 leading-relaxed">A platform dedicated to self-education and Islamic history. Learn and record your progress with ease.</p>
          </div>

          <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
            <div className="w-14 h-14 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Mic className="w-7 h-7 text-red-500" />
            </div>
            <h3 className="text-2xl font-bold mb-3">Offline Recording</h3>
            <p className="text-zinc-500 leading-relaxed">Record your voice notes even without an internet connection. Your data is saved locally on your device and automatically synced to the cloud when you're back online.</p>
          </div>

          {enableFolders && (
            <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
              <div className="w-14 h-14 bg-orange-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <FolderIcon className="w-7 h-7 text-orange-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Folder Organization</h3>
              <p className="text-zinc-500 leading-relaxed">Organize your recordings into custom folders for better management and quick access to your important notes.</p>
            </div>
          )}

          {enableGlobalTranslate && (
            <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
              <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Globe2 className="w-7 h-7 text-blue-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Global Translation</h3>
              <p className="text-zinc-500 leading-relaxed">Switch the entire app interface to any language in the world instantly using our built-in language selector.</p>
            </div>
          )}

          {enableTranslation && (
            <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group relative overflow-hidden">
              <div className="absolute top-4 right-4 px-2 py-1 bg-blue-500/10 border border-blue-500/30 rounded-lg text-[10px] font-bold text-blue-400 uppercase tracking-wider">Cloud Powered</div>
              <div className="w-14 h-14 bg-green-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Languages className="w-7 h-7 text-green-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">AI Voice Translation</h3>
              <p className="text-zinc-500 leading-relaxed">Transcribe and translate your voice recordings into Urdu, Hindi, Arabic, and 100+ other languages with high accuracy.</p>
            </div>
          )}

          {enableAIEdit && (
            <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group relative overflow-hidden">
              <div className="absolute top-4 right-4 px-2 py-1 bg-blue-500/10 border border-blue-500/30 rounded-lg text-[10px] font-bold text-blue-400 uppercase tracking-wider">Cloud Powered</div>
              <div className="w-14 h-14 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Wand2 className="w-7 h-7 text-purple-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">AI Magic Edit</h3>
              <p className="text-zinc-500 leading-relaxed">Use AI to fix your transcriptions. Remove filler words, summarize text, or change the tone with just a simple command.</p>
            </div>
          )}

          {enableInstantTranslator && (
            <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
              <div className="w-14 h-14 bg-yellow-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Zap className="w-7 h-7 text-yellow-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Instant Translator</h3>
              <p className="text-zinc-500 leading-relaxed">A dedicated text translation tool that works like Google Translate. Type and get results automatically in real-time.</p>
            </div>
          )}

          {enableNotes && (
            <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
              <div className="w-14 h-14 bg-pink-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <FileText className="w-7 h-7 text-pink-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Rich Text Notes</h3>
              <p className="text-zinc-500 leading-relaxed">Create and design notes like Canva or Microsoft Word. Add formatting, colors, and download your notes as text files.</p>
            </div>
          )}

          {enablePrivacyShield && (
            <div className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
              <div className="w-14 h-14 bg-zinc-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Shield className="w-7 h-7 text-zinc-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Privacy First</h3>
              <p className="text-zinc-500 leading-relaxed">Your recordings stay on your device. We use industry-standard encryption and local storage to keep your data safe.</p>
            </div>
          )}

          {aboutSections.map((section) => (
            <div key={section.id} className="bg-white/50 p-8 rounded-3xl border border-zinc-200 hover:border-zinc-300 transition-all group">
              <div className="w-14 h-14 bg-zinc-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Info className="w-7 h-7 text-zinc-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">{section.title}</h3>
              <p className="text-zinc-500 leading-relaxed">{section.content}</p>
            </div>
          ))}
        </div>

        {/* Footer Info */}
        <div className="text-center text-zinc-500 text-sm pb-8">
          <p>© 2026 {appName}. All rights reserved.</p>
          <p className="mt-2">Version 2.5.0 - The AI Update</p>
        </div>
      </div>
    </div>
  );
}
