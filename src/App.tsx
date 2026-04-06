import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Mic, Info, Settings, Languages, FileText, Folder as FolderIcon, MessageSquare, Image as ImageIcon, Bell, User, AlertCircle, HelpCircle, Wallet as WalletIcon, Share2 } from 'lucide-react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, getDoc, collection, query, where, onSnapshot, setDoc } from 'firebase/firestore';
import Home from './pages/Home';
import About from './pages/About';
import Admin from './pages/Admin';
import UserSettings from './pages/UserSettings';
import Complaints from './pages/Complaints';
import Terms from './pages/Terms';
import Translator from './pages/Translator';
import Notes from './pages/Notes';
import FoldersPage from './pages/FoldersPage';
import AIChat from './pages/AIChat';
import AIImageGen from './pages/AIImageGen';
import Quiz from './pages/Quiz';
import Profile from './pages/Profile';
import Wallet from './pages/Wallet';
import Messenger from './pages/Messenger';
import Notifications from './pages/Notifications';
import Maintenance from './pages/Maintenance';
import ErrorBoundary from './components/ErrorBoundary';
import LanguageSelector from './components/LanguageSelector';
import AppLock from './components/AppLock';
import { getSetting, saveSetting, getDB } from './lib/db';

import { translations, Language } from './lib/translations';

function Navigation() {
  const location = useLocation();
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [lang, setLang] = useState<Language>('en');
  const [enableInstantTranslator, setEnableInstantTranslator] = useState(true);
  const [enableNotes, setEnableNotes] = useState(true);
  const [enableQuiz, setEnableQuiz] = useState(true);
  const [enableAboutPage, setEnableAboutPage] = useState(true);
  const [enableFoldersPage, setEnableFoldersPage] = useState(true);
  const [enableAIChat, setEnableAIChat] = useState(true);
  const [enableAIImage, setEnableAIImage] = useState(true);
  const [enableMaintenanceMode, setEnableMaintenanceMode] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);

  // Custom Labels
  const [labelRecord, setLabelRecord] = useState('Record');
  const [labelTranslate, setLabelTranslate] = useState('Translate');
  const [labelFolders, setLabelFolders] = useState('Folders');
  const [labelNotes, setLabelNotes] = useState('Notes');
  const [labelAIChat, setLabelAIChat] = useState('AI Chat');
  const [labelAIImage, setLabelAIImage] = useState('AI Image');
  const [labelQuiz, setLabelQuiz] = useState('Quiz');
  const [labelAbout, setLabelAbout] = useState('About');
  const [labelAdmin, setLabelAdmin] = useState('Admin');

  const t = translations[lang];

  useEffect(() => {
    const loadSettings = async () => {
      const userColor = await getSetting('userThemeColor');
      const adminColor = await getSetting('themeColor');
      setThemeColor(userColor || adminColor || '#ef4444');
      
      const instantTrans = await getSetting('enableInstantTranslator');
      const notes = await getSetting('enableNotes');
      const quiz = await getSetting('enableQuiz');
      const about = await getSetting('enableAboutPage');
      const foldersPage = await getSetting('enableFoldersPage');
      const aiChat = await getSetting('enableAIChat');
      const aiImage = await getSetting('enableAIImage');
      const maintenance = await getSetting('enableMaintenanceMode');
      
      const lRecord = await getSetting('labelRecord');
      const lTranslate = await getSetting('labelTranslate');
      const lFolders = await getSetting('labelFolders');
      const lNotes = await getSetting('labelNotes');
      const lAIChat = await getSetting('labelAIChat');
      const lAIImage = await getSetting('labelAIImage');
      const lQuiz = await getSetting('labelQuiz');
      const lAbout = await getSetting('labelAbout');
      const lAdmin = await getSetting('labelAdmin');

      if (instantTrans !== undefined) setEnableInstantTranslator(instantTrans);
      if (notes !== undefined) setEnableNotes(notes);
      if (quiz !== undefined) setEnableQuiz(quiz);
      if (about !== undefined) setEnableAboutPage(about);
      if (foldersPage !== undefined) setEnableFoldersPage(foldersPage);
      if (aiChat !== undefined) setEnableAIChat(aiChat);
      if (aiImage !== undefined) setEnableAIImage(aiImage);
      if (maintenance !== undefined) setEnableMaintenanceMode(maintenance);
      
      if (lRecord) setLabelRecord(lRecord);
      if (lTranslate) setLabelTranslate(lTranslate);
      if (lFolders) setLabelFolders(lFolders);
      if (lNotes) setLabelNotes(lNotes);
      if (lAIChat) setLabelAIChat(lAIChat);
      if (lAIImage) setLabelAIImage(lAIImage);
      if (lQuiz) setLabelQuiz(lQuiz);
      if (lAbout) setLabelAbout(lAbout);
      if (lAdmin) setLabelAdmin(lAdmin);
    };
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    return () => window.removeEventListener('settings_updated', loadSettings);
  }, []);

  useEffect(() => {
    const loadLang = () => {
      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);
    };
    loadLang();
    window.addEventListener('lang_updated', loadLang);
    return () => window.removeEventListener('lang_updated', loadLang);
  }, []);

  useEffect(() => {
    const checkAdmin = async () => {
      const adminAuth = localStorage.getItem('admin_authenticated');
      const userProfileStr = localStorage.getItem('user_profile');
      const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
      const storedAdminMobile = await getSetting('adminMobile') || '8379975036';
      let isRealAdmin = false;
      
      // Check current auth state directly as well
      const currentUser = auth.currentUser;
      const isMasterEmail = currentUser?.email && (
        currentUser.email.toLowerCase() === 'saifali847108@gmail.com' || 
        (storedAdminEmail && currentUser.email.toLowerCase() === storedAdminEmail.toLowerCase())
      );
      
      if (isMasterEmail) {
        isRealAdmin = true;
      } else if (userProfileStr) {
        try {
          const profile = JSON.parse(userProfileStr);
          const isProfileAdmin = (profile.email && profile.email.trim() !== '' && (profile.email.toLowerCase() === 'saifali847108@gmail.com' || (storedAdminEmail && profile.email.toLowerCase() === storedAdminEmail.toLowerCase()))) || 
                                 (profile.mobile && profile.mobile.trim() !== '' && (profile.mobile.replace('+91', '') === '8379975036' || (storedAdminMobile && profile.mobile.replace('+91', '') === storedAdminMobile.replace('+91', '')))) ||
                                 profile.role === 'admin';
          if (isProfileAdmin) {
            isRealAdmin = true;
          }
        } catch (e) {
          console.error('Error parsing user profile', e);
        }
      }
      setIsAdminLoggedIn(isRealAdmin || adminAuth === 'true');
    };
    checkAdmin();
    const unsubscribe = onAuthStateChanged(auth, () => {
      checkAdmin();
    });
    window.addEventListener('storage', checkAdmin);
    window.addEventListener('admin_auth_changed', checkAdmin);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', checkAdmin);
      window.removeEventListener('admin_auth_changed', checkAdmin);
    };
  }, [location.pathname]);

  useEffect(() => {
    const loadSettings = async () => {
      const userColor = await getSetting('userThemeColor');
      const adminColor = await getSetting('themeColor');
      const color = userColor || adminColor;
      const instantTrans = await getSetting('enableInstantTranslator');
      const notes = await getSetting('enableNotes');
      const about = await getSetting('enableAboutPage');
      const foldersPage = await getSetting('enableFoldersPage');
      const aiChat = await getSetting('enableAIChat');
      const aiImage = await getSetting('enableAIImage');
      const lRecord = await getSetting('labelRecord');
      const lTranslate = await getSetting('labelTranslate');
      const lFolders = await getSetting('labelFolders');
      const lNotes = await getSetting('labelNotes');
      const lAIChat = await getSetting('labelAIChat');
      const lAIImage = await getSetting('labelAIImage');
      const lAbout = await getSetting('labelAbout');
      const lAdmin = await getSetting('labelAdmin');

      if (color) setThemeColor(color);
      if (instantTrans !== undefined) setEnableInstantTranslator(instantTrans);
      if (notes !== undefined) setEnableNotes(notes);
      if (about !== undefined) setEnableAboutPage(about);
      if (foldersPage !== undefined) setEnableFoldersPage(foldersPage);
      if (aiChat !== undefined) setEnableAIChat(aiChat);
      if (aiImage !== undefined) setEnableAIImage(aiImage);
    };
    loadSettings();
    
    window.addEventListener('settings_updated', loadSettings);
    return () => window.removeEventListener('settings_updated', loadSettings);
  }, [location.pathname]); // Reload on navigation to catch changes

  const globalDocsRef = useRef<any[]>([]);
  const userCountRef = useRef(0);

  const updateFinalCount = () => {
    const readGlobalIds = JSON.parse(localStorage.getItem('read_global_notifications') || '[]');
    const unreadGlobalCount = globalDocsRef.current.filter(doc => !readGlobalIds.includes(doc.id)).length;
    setNotificationCount(userCountRef.current + unreadGlobalCount);
  };

  useEffect(() => {
    window.addEventListener('notifications_updated', updateFinalCount);
    window.addEventListener('storage', updateFinalCount);
    return () => {
      window.removeEventListener('notifications_updated', updateFinalCount);
      window.removeEventListener('storage', updateFinalCount);
    };
  }, []);

  useEffect(() => {
    let unsubscribeUserSnapshot: () => void;
    let unsubscribeAllSnapshot: () => void;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const qUser = query(
          collection(db, 'notifications'),
          where('userId', '==', user.uid)
        );
        unsubscribeUserSnapshot = onSnapshot(qUser, (snapshot) => {
          const unreadCount = snapshot.docs.filter(doc => !doc.data().read).length;
          userCountRef.current = unreadCount;
          updateFinalCount();
        }, (error) => {
          console.error("User notifications snapshot error:", error);
        });

        const qAll = query(
          collection(db, 'notifications'),
          where('userId', '==', 'all')
        );
        unsubscribeAllSnapshot = onSnapshot(qAll, (snapshot) => {
          const unreadDocs = snapshot.docs.filter(doc => !doc.data().read);
          globalDocsRef.current = unreadDocs;
          updateFinalCount();
        }, (error) => {
          console.error("Global notifications snapshot error:", error);
        });
      } else {
        if (unsubscribeUserSnapshot) unsubscribeUserSnapshot();
        if (unsubscribeAllSnapshot) unsubscribeAllSnapshot();
        userCountRef.current = 0;
        globalDocsRef.current = [];
        setNotificationCount(0);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUserSnapshot) unsubscribeUserSnapshot();
      if (unsubscribeAllSnapshot) unsubscribeAllSnapshot();
    };
  }, []);
  
  const navItems = [
    { path: '/', icon: Mic, label: labelRecord },
    ...(enableQuiz ? [{ path: '/quiz', icon: HelpCircle, label: labelQuiz }] : []),
    { path: '/wallet', icon: WalletIcon, label: 'Wallet' },
    { path: '/complaints', icon: AlertCircle, label: 'Complaints' },
    { path: '/messenger', icon: MessageSquare, label: 'Messenger' },
    { path: '/profile', icon: User, label: 'Profile' },
    { path: '/notifications', icon: Bell, label: 'Alerts', badge: notificationCount },
    ...(enableInstantTranslator ? [{ path: '/translate', icon: Languages, label: labelTranslate }] : []),
    ...(enableFoldersPage ? [{ path: '/folders', icon: FolderIcon, label: labelFolders }] : []),
    ...(enableNotes ? [{ path: '/notes', icon: FileText, label: labelNotes }] : []),
    ...(enableAIChat ? [{ path: '/ai-chat', icon: MessageSquare, label: labelAIChat }] : []),
    ...(enableAIImage ? [{ path: '/ai-image', icon: ImageIcon, label: labelAIImage }] : []),
    ...(enableAboutPage ? [{ path: '/about', icon: Info, label: labelAbout }] : []),
    ...(isAdminLoggedIn ? [{ path: '/saif', icon: Settings, label: labelAdmin }] : []),
    { path: 'share', icon: Share2, label: 'Share', action: true },
  ];

  const handleShare = async () => {
    const shareData = {
      title: 'Saif AI Education',
      text: 'Check out this amazing AI Education platform!',
      url: window.location.origin
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.origin);
        alert('App link copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-zinc-200 z-50">
      <div className="max-w-md mx-auto overflow-x-auto no-scrollbar">
        <div className="flex items-center px-4 py-3 space-x-6 min-w-max">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            if (item.action) {
              return (
                <button
                  key={item.path}
                  onClick={handleShare}
                  className="flex flex-col items-center space-y-1 p-2 rounded-xl transition-colors relative shrink-0 text-zinc-500 hover:text-zinc-600"
                >
                  <Icon className="w-6 h-6" />
                  <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
                </button>
              );
            }

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center space-y-1 p-2 rounded-xl transition-colors relative shrink-0 ${
                  isActive ? '' : 'text-zinc-500 hover:text-zinc-600'
                }`}
                style={isActive ? { color: themeColor } : {}}
              >
                <Icon className="w-6 h-6" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute top-1 right-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white">
                    {item.badge}
                  </span>
                )}
                <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

function AuthCheck({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [isReady, setIsReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    let unsubscribeDoc: (() => void) | undefined;
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (authError) {
          setLoading(false);
          setIsReady(true);
          return;
        }
        // Auto-login anonymously if no user is signed in
        try {
          await signInAnonymously(auth);
        } catch (err) {
          console.error('Anonymous auth failed:', err);
          setAuthError(true);
          setLoading(false);
          setIsReady(true);
        }
        return;
      }
      
      setLoading(true);
      setAuthError(false);

      // Real-time block check and profile sync
      if (unsubscribeDoc) unsubscribeDoc();
      unsubscribeDoc = onSnapshot(doc(db, 'users', user.uid), async (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.isBlocked) {
            localStorage.setItem('is_blocked', 'true');
            window.dispatchEvent(new Event('user_blocked'));
            setIsBlocked(true);
            localStorage.removeItem('user_profile');
            localStorage.removeItem('admin_authenticated');
            setIsReady(true);
            setLoading(false);
            return;
          } else {
            setIsBlocked(false);
            localStorage.removeItem('is_blocked');
            window.dispatchEvent(new Event('user_unblocked'));
          }
          localStorage.setItem('user_profile', JSON.stringify(data));
          window.dispatchEvent(new Event('profile_updated'));
          
          // Ensure admin flag is set if admin email is logged in
          const wasAdmin = localStorage.getItem('admin_authenticated') === 'true';
          const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
          const storedAdminMobile = await getSetting('adminMobile') || '8379975036';
          const isAdmin = (user.email && user.email.trim() !== '' && (user.email.toLowerCase() === 'saifali847108@gmail.com' || (storedAdminEmail && user.email.toLowerCase() === storedAdminEmail.toLowerCase()))) ||
                          (data.mobile && data.mobile.trim() !== '' && (data.mobile.replace('+91', '') === '8379975036' || (storedAdminMobile && data.mobile.replace('+91', '') === storedAdminMobile.replace('+91', '')))) ||
                          data.role === 'admin';
          
          if (isAdmin) {
            localStorage.setItem('admin_authenticated', 'true');
          } else if (location.pathname !== '/saif') {
            localStorage.removeItem('admin_authenticated');
          }
          
          if (wasAdmin !== (localStorage.getItem('admin_authenticated') === 'true')) {
            window.dispatchEvent(new Event('admin_auth_changed'));
          }
          
          setIsReady(true);
          setLoading(false);
        } else {
          // Document doesn't exist, create a basic one for the anonymous user
          try {
            const basicProfile = {
              uid: user.uid,
              name: 'Guest User',
              role: 'user',
              isProfileComplete: false,
              isBlocked: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            await setDoc(doc(db, 'users', user.uid), basicProfile);
            localStorage.setItem('user_profile', JSON.stringify(basicProfile));
          } catch (err) {
            console.error('Failed to create basic profile:', err);
          }
          setIsReady(true);
          setLoading(false);
        }
      }, (error) => {
        console.error('Error in user profile snapshot:', error);
        setLoading(false);
        setIsReady(true);
      });
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, [location.pathname, navigate]);

  if (loading || !isReady) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900">Account Blocked</h1>
        <p className="text-zinc-500 max-w-sm">
          Your account has been blocked by the administrator. Please contact support if you believe this is a mistake.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}


function ProfileProtectedRoute({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [isProfileComplete, setIsProfileComplete] = useState(false);

  useEffect(() => {
    const checkProfile = () => {
      const userStr = localStorage.getItem('user_profile');
      if (userStr) {
        try {
          const data = JSON.parse(userStr);
          if (data.isProfileComplete || (data.name && data.email && data.mobile)) {
            setIsProfileComplete(true);
          } else {
            setIsProfileComplete(false);
          }
        } catch (e) {
          setIsProfileComplete(false);
        }
      } else {
        setIsProfileComplete(false);
      }
      setIsReady(true);
    };

    checkProfile();
    window.addEventListener('profile_updated', checkProfile);
    return () => window.removeEventListener('profile_updated', checkProfile);
  }, []);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (!isProfileComplete) {
    return <Navigate to="/profile" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const [enableGlobalTranslate, setEnableGlobalTranslate] = useState(true);
  const [adminNotification, setAdminNotification] = useState('');
  const [enableAdminNotification, setEnableAdminNotification] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [enableScreenPrivacy, setEnableScreenPrivacy] = useState(false);
  const [enableContentProtection, setEnableContentProtection] = useState(false);
  const [isTabActive, setIsTabActive] = useState(true);
  const [enableAboutPage, setEnableAboutPage] = useState(true);
  const [enableQuiz, setEnableQuiz] = useState(true);
  const [enableAIQuizCamera, setEnableAIQuizCamera] = useState(true);
  const [enableMaintenanceMode, setEnableMaintenanceMode] = useState(false);
  const [appName, setAppName] = useState('Saif AI Education');

  useEffect(() => {
    const settingsRef = collection(db, 'settings');
    const unsubscribe = onSnapshot(settingsRef, async (snapshot) => {
      // Process all documents in the snapshot to ensure local DB is perfectly in sync
      const promises = snapshot.docs.map(async (doc) => {
        const key = doc.id;
        const value = doc.data().value;
        
        // Update local DB without triggering another sync to Firebase
        await saveSetting(key, value, false);
        
        // Update local state for critical settings used in App.tsx
        if (key === 'enableGlobalTranslate') setEnableGlobalTranslate(value);
        if (key === 'adminNotification') setAdminNotification(value);
        if (key === 'enableAdminNotification') setEnableAdminNotification(value);
        if (key === 'enableScreenPrivacy') setEnableScreenPrivacy(value);
        if (key === 'enableContentProtection') setEnableContentProtection(value);
        if (key === 'enableAboutPage') setEnableAboutPage(value);
        if (key === 'enableQuiz') setEnableQuiz(value);
        if (key === 'enableAIQuizCamera') setEnableAIQuizCamera(value);
        if (key === 'enableMaintenanceMode') setEnableMaintenanceMode(value);
        if (key === 'themeColor') setThemeColor(value);
        if (key === 'enableAIQuizCamera') setEnableAIQuizCamera(value);
        if (key === 'appName') setAppName(value);
        if (key === 'themeColor') {
          const userColor = await getSetting('userThemeColor');
          if (!userColor) setThemeColor(value);
        }
      });
      
      await Promise.all(promises);
      // Dispatch a single event after all settings are updated
      window.dispatchEvent(new Event('settings_updated'));
    }, (error) => {
      console.error("Settings snapshot error:", error);
    });

    const loadInitialSettings = async () => {
      const globalTrans = await getSetting('enableGlobalTranslate', true);
      if (globalTrans !== undefined) setEnableGlobalTranslate(globalTrans);
      
      const notif = await getSetting('adminNotification', true);
      const enableNotif = await getSetting('enableAdminNotification', true);
      const screenPriv = await getSetting('enableScreenPrivacy', true);
      const contentProt = await getSetting('enableContentProtection', true);
      const about = await getSetting('enableAboutPage', true);
      const quiz = await getSetting('enableQuiz', true);
      const quizCamera = await getSetting('enableAIQuizCamera', true);
      const maintenance = await getSetting('enableMaintenanceMode', true);
      const userColor = await getSetting('userThemeColor');
      const adminColor = await getSetting('themeColor', true);
      const color = userColor || adminColor;
      const name = await getSetting('appName', true);
      
      const userMode = await getSetting('userThemeMode');
      if (userMode === 'light') {
        document.body.classList.add('light-theme');
      } else {
        document.body.classList.remove('light-theme');
      }
      
      if (notif !== undefined) setAdminNotification(notif);
      if (enableNotif !== undefined) setEnableAdminNotification(enableNotif);
      if (screenPriv !== undefined) setEnableScreenPrivacy(screenPriv);
      if (contentProt !== undefined) setEnableContentProtection(contentProt);
      if (about !== undefined) setEnableAboutPage(about);
      if (quiz !== undefined) setEnableQuiz(quiz);
      if (quizCamera !== undefined) setEnableAIQuizCamera(quizCamera);
      if (maintenance !== undefined) setEnableMaintenanceMode(maintenance);
      if (color) setThemeColor(color);
      if (name) setAppName(name);
    };
    loadInitialSettings();
    
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (appName) {
      document.title = appName;
    }
  }, [appName]);

  useEffect(() => {
    if (enableScreenPrivacy) {
      const handleVisibilityChange = () => {
        setIsTabActive(document.visibilityState === 'visible');
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);
      return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    } else {
      setIsTabActive(true);
    }
  }, [enableScreenPrivacy]);

  useEffect(() => {
    if (enableContentProtection) {
      const preventDefault = (e: Event) => e.preventDefault();
      document.addEventListener('contextmenu', preventDefault);
      document.addEventListener('selectstart', preventDefault);
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('contextmenu', preventDefault);
        document.removeEventListener('selectstart', preventDefault);
        document.body.style.userSelect = 'auto';
      };
    }
  }, [enableContentProtection]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppLock>
          {enableMaintenanceMode && !window.location.pathname.includes('/saif') ? (
            <Maintenance />
          ) : (
            <div className={`pb-20 bg-zinc-50 min-h-screen relative transition-all duration-500 ${!isTabActive ? 'blur-2xl scale-105 pointer-events-none' : ''}`}>
            {enableAdminNotification && adminNotification && (
              <div 
                className="sticky top-0 z-50 p-3 flex items-start space-x-3 shadow-lg"
                style={{ backgroundColor: themeColor }}
              >
                <Bell className="w-5 h-5 text-white shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-white leading-relaxed">
                  {adminNotification}
                </p>
              </div>
            )}
            {enableGlobalTranslate && <LanguageSelector />}
            <Routes>
              <Route path="/saif" element={<Admin />} />
              <Route path="/profile" element={<AuthCheck><Profile /></AuthCheck>} />
              <Route path="/wallet" element={<AuthCheck><Wallet /></AuthCheck>} />
              <Route path="/" element={<AuthCheck><Home /></AuthCheck>} />
              <Route path="/translate" element={<AuthCheck><Translator /></AuthCheck>} />
              <Route path="/folders" element={<AuthCheck><FoldersPage /></AuthCheck>} />
              <Route path="/notes" element={<AuthCheck><Notes /></AuthCheck>} />
              <Route path="/ai-chat" element={<AuthCheck><ProfileProtectedRoute><AIChat /></ProfileProtectedRoute></AuthCheck>} />
              <Route path="/ai-image" element={<AuthCheck><ProfileProtectedRoute><AIImageGen /></ProfileProtectedRoute></AuthCheck>} />
              <Route path="/quiz" element={<AuthCheck><ProfileProtectedRoute><Quiz /></ProfileProtectedRoute></AuthCheck>} />
              <Route path="/notifications" element={<AuthCheck><Notifications /></AuthCheck>} />
              {enableAboutPage && <Route path="/about" element={<About />} />}
              <Route path="/settings" element={<AuthCheck><UserSettings /></AuthCheck>} />
              <Route path="/complaints" element={<AuthCheck><Complaints /></AuthCheck>} />
              <Route path="/messenger" element={<AuthCheck><Messenger /></AuthCheck>} />
              <Route path="/terms" element={<Terms />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Navigation />
            </div>
          )}
        </AppLock>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
