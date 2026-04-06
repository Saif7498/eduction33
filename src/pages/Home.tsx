import React, { useState, useEffect } from 'react';
import Recorder from '../components/Recorder';
import RecordingList from '../components/RecordingList';
import FolderManager from '../components/FolderManager';
import AdPlaceholder from '../components/AdPlaceholder';
import { getSetting, syncFromFirebase } from '../lib/db';
import { auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useNavigate, Link } from 'react-router-dom';
import { MessageSquare, Sparkles, Palette, RefreshCw, Image as ImageIcon, Info, AlertCircle, User, Settings, HelpCircle, Heart, Brain, Star } from 'lucide-react';
import { translations, Language } from '../lib/translations';

export default function Home() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [lang, setLang] = useState<Language>('en');
  const [appName, setAppName] = useState('Voice Recording App');
  const [appDescription, setAppDescription] = useState('A professional voice recording app with AI features, translation, and secure profile management.');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [appLogo, setAppLogo] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [enableFolders, setEnableFolders] = useState(true);
  const [enableAIChat, setEnableAIChat] = useState(true);
  const [aiChatDescription, setAiChatDescription] = useState('Instant answers');
  const [aiChatLogo, setAiChatLogo] = useState('');
  const [enableAIImage, setEnableAIImage] = useState(true);
  const [aiImageDescription, setAiImageDescription] = useState('Generate images');
  const [aiImageLogo, setAiImageLogo] = useState('');
  const [enableAboutPage, setEnableAboutPage] = useState(true);
  const [enableUserCustomization, setEnableUserCustomization] = useState(true);
  const [enableQuiz, setEnableQuiz] = useState(true);
  const [enableAIQuizCamera, setEnableAIQuizCamera] = useState(true);
  const [labelAIChat, setLabelAIChat] = useState('AI Chat');
  const [isProfileComplete, setIsProfileComplete] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const [profileBannerIcon, setProfileBannerIcon] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setIsSyncing(true);
        await syncFromFirebase();
        setIsSyncing(false);
        setRefreshTrigger(prev => prev + 1);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadSettings = async () => {
      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);

      const name = await getSetting('appName');
      const description = await getSetting('appDescription');
      const color = await getSetting('themeColor');
      const logo = await getSetting('appLogo');
      const chatLogo = await getSetting('aiChatLogo');
      const imageLogo = await getSetting('aiImageLogo');
      const folders = await getSetting('enableFolders');
      const aiChat = await getSetting('enableAIChat');
      const aiChatDesc = await getSetting('aiChatDescription');
      const aiImage = await getSetting('enableAIImage');
      const aiImageDesc = await getSetting('aiImageDescription');
      const about = await getSetting('enableAboutPage');
      const userCustom = await getSetting('enableUserCustomization');
      const quiz = await getSetting('enableQuiz');
      const aiQuizCamera = await getSetting('enableAIQuizCamera');
      const lAIChat = await getSetting('labelAIChat');
      const pBannerIcon = await getSetting('profileBannerIcon');
      
      if (name) setAppName(name);
      if (description) setAppDescription(description);
      if (color) setThemeColor(color);
      if (logo) setAppLogo(logo);
      if (chatLogo) setAiChatLogo(chatLogo);
      if (imageLogo) setAiImageLogo(imageLogo);
      if (pBannerIcon) setProfileBannerIcon(pBannerIcon);
      if (folders !== undefined) setEnableFolders(folders);
      if (aiChat !== undefined) setEnableAIChat(aiChat);
      if (aiChatDesc) setAiChatDescription(aiChatDesc);
      if (aiImage !== undefined) setEnableAIImage(aiImage);
      if (aiImageDesc) setAiImageDescription(aiImageDesc);
      if (about !== undefined) setEnableAboutPage(about);
      if (userCustom !== undefined) setEnableUserCustomization(userCustom);
      if (quiz !== undefined) setEnableQuiz(quiz);
      if (aiQuizCamera !== undefined) setEnableAIQuizCamera(aiQuizCamera);
      if (lAIChat) setLabelAIChat(lAIChat);

      const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
      const storedAdminMobile = await getSetting('adminMobile') || '8379975036';
      const userStr = localStorage.getItem('user_profile');
      
      let isMaster = auth.currentUser?.email && (
        auth.currentUser.email.toLowerCase() === 'saifali847108@gmail.com' || 
        (storedAdminEmail && auth.currentUser.email.toLowerCase() === storedAdminEmail.toLowerCase())
      );
      
      if (userStr) {
        const user = JSON.parse(userStr);
        setIsProfileComplete(user.isProfileComplete === true);
        if ((user.email && user.email.trim() !== '' && (user.email.toLowerCase() === 'saifali847108@gmail.com' || (storedAdminEmail && user.email.toLowerCase() === storedAdminEmail.toLowerCase()))) ||
            (user.mobile && user.mobile.trim() !== '' && (user.mobile.replace('+91', '') === '8379975036' || (storedAdminMobile && user.mobile.replace('+91', '') === storedAdminMobile.replace('+91', '')))) ||
            user.role === 'admin') {
          isMaster = true;
        }
      }
      setIsAdmin(isMaster);
    };
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    window.addEventListener('lang_updated', loadSettings);
    window.addEventListener('profile_updated', loadSettings);
    return () => {
      window.removeEventListener('settings_updated', loadSettings);
      window.removeEventListener('lang_updated', loadSettings);
      window.removeEventListener('profile_updated', loadSettings);
    };
  }, []);

  const handleRecordingComplete = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const t = translations[lang];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8 relative">
      {isAdmin && (
        <button 
          onClick={() => navigate('/saif')}
          className="fixed top-4 right-4 z-50 p-3 bg-white/80 backdrop-blur-md border border-zinc-200 rounded-2xl text-zinc-500 hover:text-zinc-900 transition-colors shadow-lg"
        >
          <Settings className="w-6 h-6" />
        </button>
      )}
      {isSyncing && (
        <div className="fixed top-4 left-4 z-50 flex items-center space-x-2 bg-white/80 backdrop-blur-md border border-zinc-200 px-3 py-1.5 rounded-full shadow-lg animate-pulse">
          <RefreshCw className="w-4 h-4 text-red-500 animate-spin" />
          <span className="text-xs font-medium text-zinc-500">Syncing...</span>
        </div>
      )}

      {/* Language Selector */}
      <div className="flex justify-center space-x-2 mb-8">
        {(['en', 'hi', 'ur', 'ar'] as Language[]).map((l) => (
          <button
            key={l}
            onClick={() => {
              setLang(l);
              localStorage.setItem('app_lang', l);
              window.dispatchEvent(new Event('lang_updated'));
            }}
            className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${
              lang === l ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-500 border border-zinc-200'
            }`}
          >
            {l === 'en' ? 'English' : l === 'hi' ? 'हिंदी' : l === 'ur' ? 'اردو' : 'العربية'}
          </button>
        ))}
      </div>

      {enableUserCustomization && (
        <Link 
          to="/settings" 
          className="absolute top-4 right-4 p-3 bg-white border border-zinc-200 rounded-full hover:bg-zinc-100 transition-colors"
          title="Theme & Settings"
        >
          <Palette className="w-6 h-6 text-zinc-500" />
        </Link>
      )}

      <div className="max-w-3xl mx-auto space-y-12">
        {!isProfileComplete && (
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center overflow-hidden">
                <User className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h4 className="font-bold text-zinc-900">Complete your profile</h4>
              </div>
            </div>
            <Link 
              to="/profile"
              className="px-4 py-2 bg-red-500 text-white text-xs font-bold rounded-lg hover:bg-red-600 transition-colors"
            >
              Go to Profile
            </Link>
          </div>
        )}

        <div className="text-center space-y-4 flex flex-col items-center">
          {appLogo && (
            <img src={appLogo} alt="App Logo" className="w-24 h-24 object-contain rounded-2xl shadow-lg mb-2" referrerPolicy="no-referrer" />
          )}
          <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900 sm:text-5xl">
            {appName.substring(0, appName.length / 2)}
            <span style={{ color: themeColor }}>{appName.substring(appName.length / 2)}</span>
          </h1>
          <p className="text-lg text-zinc-500">
            {appDescription}
          </p>
        </div>

        <AdPlaceholder id="home-top" slot="Home Page Top" />

        <Recorder 
          onRecordingComplete={handleRecordingComplete} 
          folderId={selectedFolderId} 
          onFolderSelect={setSelectedFolderId}
        />

        {/* AI Quiz - Prominent Card */}
        {enableQuiz && (
          <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 rounded-3xl p-6 relative overflow-hidden group mb-8">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Brain className="w-24 h-24 text-yellow-600" />
            </div>
            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="text-center sm:text-left space-y-2">
                <div className="inline-flex items-center space-x-2 px-3 py-1 bg-yellow-500/20 text-yellow-700 rounded-full text-xs font-bold uppercase tracking-wider">
                  <Star className="w-3 h-3 fill-current" />
                  <span>{t.earnRewards || 'Earn Rewards'}</span>
                </div>
                <h2 className="text-2xl font-bold text-zinc-900">{t.quizChallenge || 'AI Quiz Challenge'}</h2>
                <p className="text-zinc-600 max-w-md">{t.rewardInfo || 'Answer objective questions correctly and earn money directly in your wallet! (Limit: ₹2.0 per quiz)'}</p>
              </div>
              <button
                onClick={() => isProfileComplete ? navigate('/quiz') : navigate('/profile')}
                className="w-full sm:w-auto px-8 py-4 bg-yellow-500 hover:bg-yellow-600 text-zinc-900 font-bold rounded-2xl shadow-lg shadow-yellow-500/20 transition-all transform active:scale-95 flex items-center justify-center space-x-2"
              >
                <Brain className="w-5 h-5" />
                <span>{t.startQuiz || 'Start Quiz Now'}</span>
              </button>
            </div>
          </div>
        )}

        {enableAIChat && (
          <div className="pt-8 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link 
              to="/ai-chat"
              className="bg-white border border-zinc-200 p-6 rounded-3xl flex items-center justify-between group hover:border-zinc-300 transition-all"
            >
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform overflow-hidden">
                  {aiChatLogo ? (
                    <img src={aiChatLogo} alt="AI Chat Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <MessageSquare className="w-6 h-6 text-blue-500" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold flex items-center space-x-2">
                    <span>Ask {labelAIChat}</span>
                    {!isProfileComplete && <AlertCircle className="w-4 h-4 text-red-500" />}
                  </h3>
                  <p className="text-xs text-zinc-500">{aiChatDescription}</p>
                </div>
              </div>
            </Link>

            {enableAIImage && (
              <Link 
                to="/ai-image"
                className="bg-white border border-zinc-200 p-6 rounded-3xl flex items-center justify-between group hover:border-zinc-300 transition-all"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-purple-500/10 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform overflow-hidden">
                    {aiImageLogo ? (
                      <img src={aiImageLogo} alt="AI Image Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-purple-500" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold flex items-center space-x-2">
                      <span>{t.aiImage || 'AI Image'}</span>
                      {!isProfileComplete && <AlertCircle className="w-4 h-4 text-red-500" />}
                    </h3>
                    <p className="text-xs text-zinc-500">{aiImageDescription}</p>
                  </div>
                </div>
              </Link>
            )}

            {/* Quiz link removed here as it is now a prominent card above */}
          </div>
        )}
        
        <div className="pt-8 border-t border-zinc-200">
          <RecordingList 
            refreshTrigger={refreshTrigger} 
            folderId={selectedFolderId} 
          />
        </div>

        <div className="pt-12 pb-8 text-center border-t border-zinc-200 flex flex-col items-center space-y-4">
          <div className="flex items-center space-x-6">
            {enableAboutPage && (
              <Link to="/about" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors flex items-center space-x-1">
                <Info className="w-4 h-4" />
                <span>{t.about || 'About Us'}</span>
              </Link>
            )}
            <Link to="/complaints" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors flex items-center space-x-1">
              <AlertCircle className="w-4 h-4" />
              <span>{t.complaints || 'Complaints'}</span>
            </Link>
            <Link to="/terms" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
              {t.terms || 'Terms & Conditions'}
            </Link>
            {isAdmin && (
              <Link to="/saif" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
                {t.admin || 'Admin'}
              </Link>
            )}
          </div>
          <p className="text-xs text-zinc-600">
            {t.allFeaturesFree || 'All features are 100% free to use.'}
          </p>
        </div>
      </div>
    </div>
  );
}
