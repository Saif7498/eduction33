import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSetting, saveSetting, getComplaints, updateComplaintStatus, deleteComplaint, updateComplaintReply } from '../lib/db';
import { Settings, Save, CheckCircle2, Image as ImageIcon, ToggleLeft, Lock, X, Trash2, Info, Mic, Shield, MessageSquare, Eye, EyeOff, Users as UsersIcon, User, Bell, Ban, UserCheck, Send, Loader2, RefreshCw, Globe, AlertCircle, HelpCircle, Clock, Languages, FolderIcon, FileText, Wallet, History, Plus, Minus, ArrowRightLeft, Sparkles } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, doc, updateDoc, addDoc, serverTimestamp, deleteDoc, getDoc, query, onSnapshot, where, setDoc, orderBy } from 'firebase/firestore';

export default function Admin() {
  const [activeTab, setActiveTab] = useState<'settings' | 'users' | 'complaints' | 'quizzes' | 'submissions' | 'messages' | 'withdrawals' | 'transactions'>('settings');
  const [registeredUsers, setRegisteredUsers] = useState<any[]>([]);
  const [userMessages, setUserMessages] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [quizSubmissions, setQuizSubmissions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [minPayout, setMinPayout] = useState(2);
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizDescription, setNewQuizDescription] = useState('');
  const [newQuizType, setNewQuizType] = useState<'admin' | 'ai'>('admin');
  const [newQuizState, setNewQuizState] = useState('');
  const [newQuizBoard, setNewQuizBoard] = useState('');
  const [newQuizClass, setNewQuizClass] = useState('');
  const [newQuizSubject, setNewQuizSubject] = useState('');
  const [newQuizChapter, setNewQuizChapter] = useState('');
  const [newQuizQuestions, setNewQuizQuestions] = useState<any[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState({
    question: '',
    options: ['', '', '', ''],
    correctOption: 0,
    timer: 30
  });
  const [isAddingQuiz, setIsAddingQuiz] = useState(false);
  const [labelQuiz, setLabelQuiz] = useState('Quiz');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingComplaints, setLoadingComplaints] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyingToMsg, setReplyingToMsg] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [msgReplyText, setMsgReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('saifali847108@gmail.com');
  const [adminMobile, setAdminMobile] = useState('8379975036');
  const [adminCountryCode, setAdminCountryCode] = useState('+91');
  const [newPassword, setNewPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [saving, setSaving] = useState(false);

  const [appName, setAppName] = useState('Saif AI Education');
  const [appDescription, setAppDescription] = useState('Record, pause, translate, and share your voice notes.');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [appLogo, setAppLogo] = useState('');
  const [aiChatLogo, setAiChatLogo] = useState('');
  const [aiImageLogo, setAiImageLogo] = useState('');
  const [profileBannerIcon, setProfileBannerIcon] = useState('');
  const [enableTranslation, setEnableTranslation] = useState(true);
  const [enableSharing, setEnableSharing] = useState(true);
  const [enableCutting, setEnableCutting] = useState(true);
  const [enableSpeedControl, setEnableSpeedControl] = useState(true);
  const [enableRename, setEnableRename] = useState(true);
  const [enableAIEdit, setEnableAIEdit] = useState(true);
  const [enableGlobalTranslate, setEnableGlobalTranslate] = useState(true);
  const [enableInstantTranslator, setEnableInstantTranslator] = useState(true);
  const [enableFolders, setEnableFolders] = useState(true);
  const [enableFoldersPage, setEnableFoldersPage] = useState(true);
  const [enableAINotes, setEnableAINotes] = useState(true);
  const [enableNotes, setEnableNotes] = useState(true);
  const [enableAIChat, setEnableAIChat] = useState(true);
  const [aiChatDescription, setAiChatDescription] = useState('Instant answers');
  const [enableAboutPage, setEnableAboutPage] = useState(true);
  const [enableAIImage, setEnableAIImage] = useState(true);
  const [enableAutoLanguage, setEnableAutoLanguage] = useState(true);
  const [aiImageDescription, setAiImageDescription] = useState('Generate images');
  const [enablePrivacyShield, setEnablePrivacyShield] = useState(true);
  const [enableScreenPrivacy, setEnableScreenPrivacy] = useState(false);
  const [enableContentProtection, setEnableContentProtection] = useState(false);
  const [enableUserCustomization, setEnableUserCustomization] = useState(true);
  const [enableQuiz, setEnableQuiz] = useState(true);
  const [enableAIQuizCamera, setEnableAIQuizCamera] = useState(true);
  const [enableMaintenanceMode, setEnableMaintenanceMode] = useState(false);
  const [labelRecord, setLabelRecord] = useState('Record');
  const [labelTranslate, setLabelTranslate] = useState('Translate');
  const [labelFolders, setLabelFolders] = useState('Folders');
  const [labelNotes, setLabelNotes] = useState('Notes');
  const [labelAIChat, setLabelAIChat] = useState('AI Chat');
  const [labelAbout, setLabelAbout] = useState('About');
  const [labelAdmin, setLabelAdmin] = useState('Admin');
  const [labelAIImage, setLabelAIImage] = useState('AI Image');
  
  const [aiChatGreeting, setAiChatGreeting] = useState('Assalamualaikum mai ai education platform aapka mai kaise madad ka sakta hu');
  const [aiChatSystemPrompt, setAiChatSystemPrompt] = useState("You are an AI education platform. You must always greet the user with 'Assalamualaikum mai ai education platform aapka mai kaise madad ka sakta hu' when starting a conversation or when asked who you are. You are strictly limited to discussing 'self-education', 'Islamic history', and the conversation history. If the user asks about anything else, politely decline and steer the conversation back to self-education or Islamic history.");
  const [aiImageSafetyPrompt, setAiImageSafetyPrompt] = useState("STRICT SAFETY RULES:\n1. DO NOT generate any sexual or inappropriate content.\n2. DO NOT generate any images of women, girls, or females of any age.\n3. DO NOT generate images of men and women together.\n4. DO NOT generate any naked or nude images of men, women, or anyone of any age.\n5. If the prompt asks for a person, try to generate a generic non-human character or an object instead if possible, or refuse if it violates the restrictions.");
  const [aiImageRestrictedKeywords, setAiImageRestrictedKeywords] = useState('woman, girl, lady, female, nude, naked, bikini, sexy, hot, model, actress');
  
  const [adminNotification, setAdminNotification] = useState('');
  const [enableAdminNotification, setEnableAdminNotification] = useState(false);
  const [enableAds, setEnableAds] = useState(false);
  const [appMode, setAppMode] = useState<'free' | 'premium'>('free');
  
  const [labelTapToRecord, setLabelTapToRecord] = useState('Tap to record');
  const [labelRecording, setLabelRecording] = useState('Recording...');
  const [labelPaused, setLabelPaused] = useState('Paused');

  const [aboutSections, setAboutSections] = useState<any[]>([
    { id: '1', title: 'Our Mission', content: 'To provide a high-quality, free platform for Islamic education and self-learning through modern AI tools.' },
    { id: '2', title: 'Privacy Policy', content: 'We value your privacy. Your data is encrypted and only accessible by you. We do not share your information with third parties.' },
    { id: '3', title: 'Community Support', content: 'This app is built for the community. If you have any suggestions or find any bugs, please contact us.' }
  ]);
  const [termsContent, setTermsContent] = useState('We want to make it absolutely clear that all options and features within this application are completely free of charge. You will not be asked to pay for recording, translating, using AI chat, generating AI images, or any other functionality provided here. This app is built for the benefit of the community.');
  const [newAboutTitle, setNewAboutTitle] = useState('');
  const [newAboutContent, setNewAboutContent] = useState('');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [selectedUserForNotification, setSelectedUserForNotification] = useState<any>(null);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [notificationTitle, setNotificationTitle] = useState('');
  const [notificationMessage, setNotificationMessage] = useState('');
  const [isSendingNotification, setIsSendingNotification] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [selectedUserForWallet, setSelectedUserForWallet] = useState<any>(null);
  const [walletAmount, setWalletAmount] = useState('');
  const [walletDescription, setWalletDescription] = useState('');
  const [walletType, setWalletType] = useState<'credit' | 'debit'>('credit');
  const [isUpdatingWallet, setIsUpdatingWallet] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const authStatus = localStorage.getItem('admin_authenticated');
      const userProfile = localStorage.getItem('user_profile');
      const user = auth.currentUser;
      const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
      const isSaifEmail = user?.email && (user.email.toLowerCase() === 'saifali847108@gmail.com' || (storedAdminEmail && user.email.toLowerCase() === storedAdminEmail.toLowerCase()));
      let isAdminRole = false;
      
      if (userProfile) {
        try {
          const profile = JSON.parse(userProfile);
          isAdminRole = profile.role === 'admin';
        } catch (e) {}
      }
      
      if (authStatus === 'true' || isSaifEmail || isAdminRole) {
        setIsAuthenticated(true);
        if (isSaifEmail || isAdminRole) {
          localStorage.setItem('admin_authenticated', 'true');
          if (user) {
            saveSetting('adminUid', user.uid);
          }
        }
      }
      setIsCheckingAuth(false);
    };

    checkAuth();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
      const isSaifEmail = user?.email && (user.email.toLowerCase() === 'saifali847108@gmail.com' || (storedAdminEmail && user.email.toLowerCase() === storedAdminEmail.toLowerCase()));
      const userProfile = localStorage.getItem('user_profile');
      let isAdminRole = false;
      if (userProfile) {
        try {
          const profile = JSON.parse(userProfile);
          isAdminRole = profile.role === 'admin';
        } catch (e) {}
      }

      if (isSaifEmail || isAdminRole) {
        setIsAuthenticated(true);
        localStorage.setItem('admin_authenticated', 'true');
        if (user) {
          saveSetting('adminUid', user.uid);
        }
      }
      setIsCheckingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleAuthChange = () => {
      const storedAuth = localStorage.getItem('admin_authenticated');
      setIsAuthenticated(storedAuth === 'true');
    };
    window.addEventListener('admin_auth_changed', handleAuthChange);
    return () => window.removeEventListener('admin_auth_changed', handleAuthChange);
  }, []);

  const navigate = useNavigate();

  const fetchSubmissions = async () => {
    const q = query(collection(db, 'quiz_submissions'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const submissionsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setQuizSubmissions(submissionsList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)));
    });
    return unsubscribe;
  };

  const fetchQuizzes = async () => {
    const q = query(collection(db, 'quizzes'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const quizList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setQuizzes(quizList);
    });
    return unsubscribe;
  };

  const fetchUsers = async () => {
    if (!auth.currentUser) {
      console.warn('Cannot fetch users: Not authenticated with Firebase');
      return;
    }
    setLoadingUsers(true);
    
    // Fetch all bank accounts first
    const bankSnap = await getDocs(collection(db, 'bank_accounts'));
    const allBanks = bankSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersList = snapshot.docs
        .map(doc => {
          const userData = doc.data();
          const userBanks = allBanks.filter((b: any) => b.userId === doc.id);
          return {
            id: doc.id,
            ...userData,
            bankAccounts: userBanks
          };
        })
        .filter((u: any) => u.name && u.name !== 'Guest User');
      setRegisteredUsers(usersList);
      setLoadingUsers(false);
    }, (err) => {
      console.error('Error fetching users:', err);
      setLoadingUsers(false);
    });
    return unsubscribe;
  };

  const fetchMessages = async () => {
    const q = query(collection(db, 'messages'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data({ serverTimestamps: 'estimate' })
      } as any));
      setUserMessages(msgs);
    });
    return unsubscribe;
  };

  const handleSendMsgReply = async (userId: string, userName: string) => {
    if (!msgReplyText.trim() || isSubmittingReply) return;
    
    const text = msgReplyText;
    setMsgReplyText('');
    setReplyingToMsg(null);
    
    try {
      await addDoc(collection(db, 'messages'), {
        userId,
        userName,
        text,
        sender: 'admin',
        timestamp: serverTimestamp(),
        read: false
      });
    } catch (err) {
      console.error('Error sending message reply:', err);
      setMsgReplyText(text); // Restore text
      alert('Failed to send message. Please try again.');
    }
  };

  const [allTransactions, setAllTransactions] = useState<any[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);

  const fetchTransactions = async () => {
    setLoadingTransactions(true);
    try {
      const q = query(collection(db, 'wallet_transactions'), orderBy('timestamp', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
        setAllTransactions(list);
        setLoadingTransactions(false);
      });
      return unsubscribe;
    } catch (error) {
      console.error("Error fetching transactions:", error);
      setLoadingTransactions(false);
    }
  };

  const fetchWithdrawals = async () => {
    const q = query(collection(db, 'withdrawals'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setWithdrawals(list);
    });
    return unsubscribe;
  };



  const handleApproveWithdrawal = async (withdrawal: any) => {
    if (withdrawal.status !== 'pending') return;
    if (!confirm(`Approve withdrawal of ₹${withdrawal.amount} for ${withdrawal.userName}?`)) return;

    try {
      // Update withdrawal status
      await updateDoc(doc(db, 'withdrawals', withdrawal.id), {
        status: 'approved',
        processedAt: Date.now()
      });

      // Add notification to user
      await addDoc(collection(db, 'notifications'), {
        userId: withdrawal.userId,
        title: 'Withdrawal Approved',
        message: `Your withdrawal request for ₹${withdrawal.amount} has been approved and processed.`,
        type: 'success',
        read: false,
        timestamp: Date.now()
      });

      alert('Withdrawal approved successfully');
    } catch (err) {
      console.error('Error approving withdrawal:', err);
      alert('Failed to approve withdrawal');
    }
  };

  const handleRejectWithdrawal = async (withdrawal: any) => {
    if (withdrawal.status !== 'pending') return;
    const reason = prompt("Enter reason for rejection:");
    if (reason === null) return;

    try {
      await updateDoc(doc(db, 'withdrawals', withdrawal.id), {
        status: 'rejected',
        processedAt: Date.now(),
        rejectionReason: reason
      });

      // Refund the wallet
      const userRef = doc(db, 'users', withdrawal.userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const currentBalance = userSnap.data().walletBalance || 0;
        await updateDoc(userRef, { walletBalance: currentBalance + withdrawal.amount });
        
        // Add refund transaction
        await addDoc(collection(db, 'wallet_transactions'), {
          userId: withdrawal.userId,
          amount: withdrawal.amount,
          type: 'credit',
          description: `Refund: Withdrawal Rejected (${reason})`,
          timestamp: Date.now()
        });

        // Add notification to user
        await addDoc(collection(db, 'notifications'), {
          userId: withdrawal.userId,
          title: 'Withdrawal Rejected',
          message: `Your withdrawal request for ₹${withdrawal.amount} was rejected. Reason: ${reason}. Amount has been refunded to your wallet.`,
          type: 'error',
          read: false,
          timestamp: Date.now()
        });
      }

      alert('Withdrawal rejected and refunded');
    } catch (err) {
      console.error('Error rejecting withdrawal:', err);
      alert('Failed to reject withdrawal');
    }
  };

  const handleAddQuestionToQuiz = () => {
    if (!currentQuestion.question.trim() || currentQuestion.options.some(opt => !opt.trim())) {
      alert('Please fill question and all options');
      return;
    }
    setNewQuizQuestions([...newQuizQuestions, { ...currentQuestion, id: Math.random().toString(36).substr(2, 9) }]);
    setCurrentQuestion({
      question: '',
      options: ['', '', '', ''],
      correctOption: 0,
      timer: 30
    });
  };

  const handleSaveQuiz = async () => {
    if (!newQuizTitle.trim() || newQuizQuestions.length === 0) {
      alert('Please provide title and at least one question');
      return;
    }
    setIsAddingQuiz(true);
    try {
      const quizData = {
        title: newQuizTitle,
        description: newQuizDescription,
        type: newQuizType,
        state: newQuizState,
        board: newQuizBoard,
        class: newQuizClass,
        subject: newQuizSubject,
        chapter: newQuizChapter,
        questions: newQuizQuestions,
        createdAt: Date.now(),
        createdBy: auth.currentUser?.uid || 'admin'
      };
      await addDoc(collection(db, 'quizzes'), quizData);
      setNewQuizTitle('');
      setNewQuizDescription('');
      setNewQuizQuestions([]);
      setNewQuizState('');
      setNewQuizBoard('');
      setNewQuizClass('');
      setNewQuizSubject('');
      setNewQuizChapter('');
      alert('Quiz saved successfully');
    } catch (err) {
      console.error('Error saving quiz:', err);
      alert('Failed to save quiz');
    } finally {
      setIsAddingQuiz(false);
    }
  };

  useEffect(() => {
    let unsubUsers: any;
    let unsubQuizzes: any;
    let unsubSubmissions: any;
    let unsubMessages: any;
    let unsubWithdrawals: any;

    if (isAuthenticated) {
      loadSettings().then(() => {
        fetchUsers().then(unsub => unsubUsers = unsub);
        fetchQuizzes().then(unsub => unsubQuizzes = unsub);
        fetchSubmissions().then(unsub => unsubSubmissions = unsub);
        fetchMessages().then(unsub => unsubMessages = unsub);
        fetchWithdrawals().then(unsub => unsubWithdrawals = unsub);
      });
    }

    return () => {
      if (unsubUsers) unsubUsers();
      if (unsubQuizzes) unsubQuizzes();
      if (unsubSubmissions) unsubSubmissions();
      if (unsubMessages) unsubMessages();
      if (unsubWithdrawals) unsubWithdrawals();
    };
  }, [isAuthenticated]);

  const loadSettings = async () => {
    const name = await getSetting('appName', true) || 'Voice Recording App';
    const description = await getSetting('appDescription', true) || 'A professional voice recording app with AI features, translation, and secure profile management.';
    const color = await getSetting('themeColor', true);
    const logo = await getSetting('appLogo', true);
    const aiChatLogoVal = await getSetting('aiChatLogo', true);
    const aiImageLogoVal = await getSetting('aiImageLogo', true);
    const pBannerIcon = await getSetting('profileBannerIcon', true);
    const trans = await getSetting('enableTranslation', true);
    const share = await getSetting('enableSharing', true);
    const cut = await getSetting('enableCutting', true);
    const speed = await getSetting('enableSpeedControl', true);
    const rename = await getSetting('enableRename', true);
    const aiEdit = await getSetting('enableAIEdit', true);
    const globalTrans = await getSetting('enableGlobalTranslate', true);
    const instantTrans = await getSetting('enableInstantTranslator', true);
    const folders = await getSetting('enableFolders', true);
    const foldersPage = await getSetting('enableFoldersPage', true);
    const aiNotes = await getSetting('enableAINotes', true);
    const notes = await getSetting('enableNotes', true);
    const aiChat = await getSetting('enableAIChat', true);
    const aiChatDesc = await getSetting('aiChatDescription', true);
    const about = await getSetting('enableAboutPage', true);
    const aiImage = await getSetting('enableAIImage', true);
    const autoLang = await getSetting('enableAutoLanguage', true);
    const aiImageDesc = await getSetting('aiImageDescription', true);
    const privacy = await getSetting('enablePrivacyShield', true);
    const screenPrivacy = await getSetting('enableScreenPrivacy', true);
    const contentProtection = await getSetting('enableContentProtection', true);
    const userCustom = await getSetting('enableUserCustomization', true);
    const quiz = await getSetting('enableQuiz', true);
    const quizCamera = await getSetting('enableAIQuizCamera', true);
    const maintenance = await getSetting('enableMaintenanceMode', true);
    const minPay = await getSetting('minPayout', true);
    const lRecord = await getSetting('labelRecord', true);
    const lTranslate = await getSetting('labelTranslate', true);
    const lFolders = await getSetting('labelFolders', true);
    const lNotes = await getSetting('labelNotes', true);
    const lAIChat = await getSetting('labelAIChat', true);
    const lAbout = await getSetting('labelAbout', true);
    const lAdmin = await getSetting('labelAdmin', true);
    const lAIImage = await getSetting('labelAIImage', true);
    const lQuiz = await getSetting('labelQuiz', true);
    
    const chatGreeting = await getSetting('aiChatGreeting', true);
    const chatPrompt = await getSetting('aiChatSystemPrompt', true);
    const imagePrompt = await getSetting('aiImageSafetyPrompt', true);
    const imageRestricted = await getSetting('aiImageRestrictedKeywords', true);
    const notif = await getSetting('adminNotification', true);
    const enableNotif = await getSetting('enableAdminNotification', true);
    const ads = await getSetting('enableAds', true);
    const mode = await getSetting('appMode');
    
    const lTap = await getSetting('labelTapToRecord', true);
    const lRec = await getSetting('labelRecording', true);
    const lPau = await getSetting('labelPaused', true);

    const storedPassword = await getSetting('adminPassword', true);
    const storedAdminEmail = await getSetting('adminEmail', true);
    const storedAdminMobile = await getSetting('adminMobile', true);
    const storedAdminCountryCode = await getSetting('adminCountryCode', true);
    const storedAboutSections = await getSetting('aboutSections', true);
    const storedTermsContent = await getSetting('termsContent', true);
    
    if (name) setAppName(name);
    if (description) setAppDescription(description);
    if (color) setThemeColor(color);
    if (logo !== undefined) setAppLogo(logo);
    if (aiChatLogoVal !== undefined) setAiChatLogo(aiChatLogoVal);
    if (aiImageLogoVal !== undefined) setAiImageLogo(aiImageLogoVal);
    if (pBannerIcon !== undefined) setProfileBannerIcon(pBannerIcon);
    if (trans !== undefined) setEnableTranslation(trans);
    if (share !== undefined) setEnableSharing(share);
    if (cut !== undefined) setEnableCutting(cut);
    if (speed !== undefined) setEnableSpeedControl(speed);
    if (rename !== undefined) setEnableRename(rename);
    if (aiEdit !== undefined) setEnableAIEdit(aiEdit);
    if (globalTrans !== undefined) setEnableGlobalTranslate(globalTrans);
    if (instantTrans !== undefined) setEnableInstantTranslator(instantTrans);
    if (folders !== undefined) setEnableFolders(folders);
    if (foldersPage !== undefined) setEnableFoldersPage(foldersPage);
    if (aiNotes !== undefined) setEnableAINotes(aiNotes);
    if (notes !== undefined) setEnableNotes(notes);
    if (aiChat !== undefined) setEnableAIChat(aiChat);
    if (aiChatDesc) setAiChatDescription(aiChatDesc);
    if (about !== undefined) setEnableAboutPage(about);
    if (aiImage !== undefined) setEnableAIImage(aiImage);
    if (autoLang !== undefined) setEnableAutoLanguage(autoLang);
    if (aiImageDesc) setAiImageDescription(aiImageDesc);
    if (privacy !== undefined) setEnablePrivacyShield(privacy);
    if (screenPrivacy !== undefined) setEnableScreenPrivacy(screenPrivacy);
    if (contentProtection !== undefined) setEnableContentProtection(contentProtection);
    if (userCustom !== undefined) setEnableUserCustomization(userCustom);
    if (quiz !== undefined) setEnableQuiz(quiz);
    if (quizCamera !== undefined) setEnableAIQuizCamera(quizCamera);
    if (maintenance !== undefined) setEnableMaintenanceMode(maintenance);
    if (minPay !== undefined) setMinPayout(Number(minPay));
    if (lRecord) setLabelRecord(lRecord);
    if (lTranslate) setLabelTranslate(lTranslate);
    if (lFolders) setLabelFolders(lFolders);
    if (lNotes) setLabelNotes(lNotes);
    if (lAIChat) setLabelAIChat(lAIChat);
    if (lAbout) setLabelAbout(lAbout);
    if (lAdmin) setLabelAdmin(lAdmin);
    if (lAIImage) setLabelAIImage(lAIImage);
    if (lQuiz) setLabelQuiz(lQuiz);
    
    if (chatGreeting) setAiChatGreeting(chatGreeting);
    if (chatPrompt) setAiChatSystemPrompt(chatPrompt);
    if (imagePrompt) setAiImageSafetyPrompt(imagePrompt);
    if (imageRestricted) setAiImageRestrictedKeywords(imageRestricted);
    if (notif !== undefined) setAdminNotification(notif);
    if (enableNotif !== undefined) setEnableAdminNotification(enableNotif);
    if (ads !== undefined) setEnableAds(ads);
    if (mode !== undefined) setAppMode(mode);
    
    if (lTap) setLabelTapToRecord(lTap);
    if (lRec) setLabelRecording(lRec);
    if (lPau) setLabelPaused(lPau);

    if (storedPassword) setAdminPassword(storedPassword);
    if (storedAdminEmail) setAdminEmail(storedAdminEmail);
    if (storedAdminMobile) setAdminMobile(storedAdminMobile);
    if (storedAdminCountryCode) setAdminCountryCode(storedAdminCountryCode);
    if (storedAboutSections) setAboutSections(storedAboutSections);
    if (storedTermsContent) setTermsContent(storedTermsContent);
  };

  const handleMarkAsPaid = async (submissionId: string) => {
    try {
      await updateDoc(doc(db, 'quiz_submissions', submissionId), {
        status: 'paid',
        paidAt: serverTimestamp()
      });
    } catch (err) {
      console.error('Error marking as paid:', err);
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'quizzes', id));
    } catch (err) {
      console.error('Error deleting quiz:', err);
    }
  };

  useEffect(() => {
    // Set up real-time listener for complaints
    let unsubscribe: () => void;
    if (isAuthenticated && auth.currentUser) {
      setLoadingComplaints(true);
      const q = query(collection(db, 'complaints'));
      unsubscribe = onSnapshot(q, (snapshot) => {
        const complaintsList = snapshot.docs
          .map(doc => doc.data() as any)
          .sort((a, b) => b.timestamp - a.timestamp);
        setComplaints(complaintsList);
        setLoadingComplaints(false);
      }, (err) => {
        console.error('Error in complaints snapshot:', err);
        setLoadingComplaints(false);
      });
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isAuthenticated]);

  const fetchComplaints = async () => {
    setLoadingComplaints(true);
    try {
      const complaintsList = await getComplaints();
      setComplaints(complaintsList);
    } catch (err) {
      console.error('Error fetching complaints:', err);
    } finally {
      setLoadingComplaints(false);
    }
  };

  const handleBlockUser = async (userId: string, isBlocked: boolean) => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { isBlocked: !isBlocked });
      setRegisteredUsers(prev => prev.map(u => u.id === userId ? { ...u, isBlocked: !isBlocked } : u));
    } catch (err) {
      console.error('Error updating user block status:', err);
    }
  };

  const handleToggleAdmin = async (userId: string, currentRole: string) => {
    try {
      const newRole = currentRole === 'admin' ? 'user' : 'admin';
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { role: newRole });
      setRegisteredUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error('Error updating user role:', err);
    }
  };

  const handleUpdateWallet = async () => {
    if (!selectedUserForWallet || !walletAmount || isNaN(parseFloat(walletAmount))) return;
    
    setIsUpdatingWallet(true);
    try {
      const amount = parseFloat(walletAmount);
      const userRef = doc(db, 'users', selectedUserForWallet.id);
      const currentBalance = selectedUserForWallet.walletBalance || 0;
      const newBalance = walletType === 'credit' ? currentBalance + amount : currentBalance - amount;
      
      // Create transaction record
      await addDoc(collection(db, 'wallet_transactions'), {
        id: Math.random().toString(36).substr(2, 9),
        userId: selectedUserForWallet.id,
        amount: walletType === 'credit' ? amount : -amount,
        type: walletType,
        description: walletDescription || (walletType === 'credit' ? 'Money added by Admin' : 'Money deducted by Admin'),
        timestamp: Date.now(),
        adminId: auth.currentUser?.uid
      });
      
      // Update user balance
      await updateDoc(userRef, { walletBalance: newBalance });

      // Add notification to user
      await addDoc(collection(db, 'notifications'), {
        userId: selectedUserForWallet.id,
        title: walletType === 'credit' ? 'Wallet Credited' : 'Wallet Debited',
        message: `Your wallet has been ${walletType === 'credit' ? 'credited' : 'debited'} with ₹${amount}. Reason: ${walletDescription || 'Admin Adjustment'}`,
        type: walletType === 'credit' ? 'success' : 'info',
        read: false,
        timestamp: Date.now()
      });
      
      setShowWalletModal(false);
      setWalletAmount('');
      setWalletDescription('');
      fetchUsers();
      alert('Wallet updated successfully');
    } catch (err) {
      console.error('Error updating wallet:', err);
      alert('Failed to update wallet');
    } finally {
      setIsUpdatingWallet(false);
    }
  };

  const handleManualPayout = async (user: any) => {
    if (!user.walletBalance || user.walletBalance <= 0) return;
    
    if (!confirm(`Are you sure you want to process payout for ${user.name}? This will reset their wallet balance to 0.`)) return;

    try {
      const userRef = doc(db, 'users', user.id);
      const amount = user.walletBalance;

      // Create transaction record
      await addDoc(collection(db, 'wallet_transactions'), {
        id: Math.random().toString(36).substr(2, 9),
        userId: user.id,
        amount: amount,
        type: 'debit',
        description: 'Manual Payout processed by Admin',
        timestamp: Date.now(),
        adminId: auth.currentUser?.uid
      });
      
      // Update user balance to 0
      await updateDoc(userRef, { walletBalance: 0 });
      
      fetchUsers();
      alert(`Payout of ₹${amount.toFixed(2)} processed successfully.`);
    } catch (err) {
      console.error('Error processing payout:', err);
      alert('Failed to process payout');
    }
  };

  const handleSendNotification = async () => {
    if (!notificationTitle.trim() || !notificationMessage.trim()) return;
    setIsSendingNotification(true);
    try {
      const notificationData = {
        userId: selectedUserForNotification ? selectedUserForNotification.id : 'all',
        title: notificationTitle,
        message: notificationMessage,
        timestamp: Date.now(),
        read: false
      };
      await addDoc(collection(db, 'notifications'), notificationData);
      setShowNotificationModal(false);
      setNotificationTitle('');
      setNotificationMessage('');
      setSelectedUserForNotification(null);
    } catch (err) {
      console.error('Error sending notification:', err);
    } finally {
      setIsSendingNotification(false);
    }
  };

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginMobile, setLoginMobile] = useState('');
  const [loginCountryCode, setLoginCountryCode] = useState('+91');



  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const storedAdminPassword = await getSetting('adminPassword') || 'Saif@786';
    const storedAdminMobile = await getSetting('adminMobile') || '8379975036';
    const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';

    const input = loginEmail.trim().toLowerCase();
    const pass = loginPassword.trim(); // Trim password too

    // Try Firebase Auth first if it's an email
    if (input.includes('@')) {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, input, pass);
        const user = userCredential.user;
        
        const isOwner = user.email?.toLowerCase() === 'saifali847108@gmail.com';
        const isConfiguredAdmin = user.email && storedAdminEmail && user.email.toLowerCase() === storedAdminEmail.toLowerCase();

        if (isOwner || isConfiguredAdmin) {
          setIsAuthenticated(true);
          localStorage.setItem('admin_authenticated', 'true');
          saveSetting('adminUid', user.uid);
          window.dispatchEvent(new Event('admin_auth_changed'));
          return;
        } else {
          // Check Firestore for role
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists() && userDoc.data().role === 'admin') {
            setIsAuthenticated(true);
            localStorage.setItem('admin_authenticated', 'true');
            saveSetting('adminUid', user.uid);
            window.dispatchEvent(new Event('admin_auth_changed'));
            return;
          }
        }
      } catch (err: any) {
        console.log('Firebase Auth failed, checking if we should auto-create...', err.code);
        
        // If user not found but credentials match local owner, auto-create in Firebase Auth
        if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
          const isOwnerCreds = (input === 'saifali847108@gmail.com' && (pass === storedAdminPassword || pass === 'Saif@786')) || (storedAdminEmail && input === storedAdminEmail.toLowerCase() && pass === storedAdminPassword);
          if (isOwnerCreds) {
            try {
              const userCredential = await createUserWithEmailAndPassword(auth, input, pass);
              const user = userCredential.user;
              setIsAuthenticated(true);
              localStorage.setItem('admin_authenticated', 'true');
              try {
                await setDoc(doc(db, 'users', user.uid), {
                  uid: user.uid,
                  email: user.email,
                  role: 'admin',
                  name: 'Admin',
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  isProfileComplete: true,
                  isBlocked: false
                }, { merge: true });
              } catch (err) {
                console.error('Failed to update admin role in Firestore:', err);
              }
              saveSetting('adminUid', user.uid);
              window.dispatchEvent(new Event('admin_auth_changed'));
              return;
            } catch (createErr: any) {
              if (createErr.code === 'auth/email-already-in-use') {
                // User exists but password was wrong in Firebase Auth. 
                // We'll let the local check handle it if it's a master password.
                console.log('User exists in Firebase Auth, but password was wrong. Proceeding to local check.');
              } else {
                console.error('Failed to auto-create admin user:', createErr);
              }
            }
          }
        }
      }
    }

    // Local credential check (Fallback or for mobile)
    let isValid = false;
    let targetEmail = storedAdminEmail ? storedAdminEmail.toLowerCase() : 'saifali847108@gmail.com';

    if (storedAdminEmail && input === storedAdminEmail.toLowerCase() && pass === storedAdminPassword) {
      isValid = true;
    } else if ((input === storedAdminMobile || input === storedAdminMobile.replace('+91', '') || '+91' + input === storedAdminMobile) && pass === storedAdminPassword) {
      isValid = true;
    } else if (input === 'saifali847108@gmail.com' && (pass === storedAdminPassword || pass === 'Saif@786')) {
      isValid = true;
      targetEmail = 'saifali847108@gmail.com';
    } else if ((input === '8379975036' || input === '+918379975036') && (pass === storedAdminPassword || pass === 'Saif@786')) {
      isValid = true;
      targetEmail = 'saifali847108@gmail.com';
    }

    if (isValid) {
      // If valid locally, try to sign in to Firebase Auth with the target email
      try {
        const userCredential = await signInWithEmailAndPassword(auth, targetEmail, pass);
        const user = userCredential.user;
        try {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: user.email,
            role: 'admin',
            name: 'Admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isProfileComplete: true,
            isBlocked: false
          }, { merge: true });
        } catch (err) {
          console.error('Failed to update admin role in Firestore:', err);
        }
        saveSetting('adminUid', user.uid);
      } catch (authErr: any) {
        console.log('Local login valid, but Firebase Auth failed. Trying auto-create...', authErr.code);
        
        if (authErr.code === 'auth/admin-restricted-operation' || authErr.code === 'auth/operation-not-allowed') {
          console.warn('Email/Password auth disabled:', authErr.message);
          // We still allow local login even if Firebase Auth is disabled
        } else if (authErr.code === 'auth/user-not-found' || authErr.code === 'auth/invalid-credential' || authErr.code === 'auth/wrong-password') {
          try {
            const userCredential = await createUserWithEmailAndPassword(auth, targetEmail, pass);
            const user = userCredential.user;
            try {
              await setDoc(doc(db, 'users', user.uid), {
                uid: user.uid,
                email: user.email,
                role: 'admin',
                name: 'Admin',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                isProfileComplete: true,
                isBlocked: false
              }, { merge: true });
            } catch (err) {
              console.error('Failed to update admin role in Firestore:', err);
            }
            saveSetting('adminUid', user.uid);
          } catch (createErr: any) {
            console.error('Failed to auto-create admin user during local login:', createErr);
          }
        }
      }

      setIsAuthenticated(true);
      localStorage.setItem('admin_authenticated', 'true');
      window.dispatchEvent(new Event('admin_auth_changed'));
      setLoginError('');
      
      fetchUsers();
      
      if (auth.currentUser) {
        try {
          await setDoc(doc(db, 'users', auth.currentUser.uid), {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email,
            role: 'admin',
            name: 'Admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isProfileComplete: true,
            isBlocked: false
          }, { merge: true });
        } catch (err) {
          console.error('Failed to update admin role in Firestore:', err);
        }
        saveSetting('adminUid', auth.currentUser.uid);
      }
    } else {
      setLoginError('Incorrect credentials. Please check your email/mobile and password.');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAppLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAiChatLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAiChatLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAiImageLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAiImageLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileBannerIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileBannerIcon(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSetting('appName', appName);
      await saveSetting('appDescription', appDescription);
      await saveSetting('themeColor', themeColor);
      await saveSetting('appLogo', appLogo);
      await saveSetting('aiChatLogo', aiChatLogo);
      await saveSetting('aiImageLogo', aiImageLogo);
      await saveSetting('profileBannerIcon', profileBannerIcon);
      await saveSetting('enableTranslation', enableTranslation);
      await saveSetting('enableSharing', enableSharing);
      await saveSetting('enableCutting', enableCutting);
      await saveSetting('enableSpeedControl', enableSpeedControl);
      await saveSetting('enableRename', enableRename);
      await saveSetting('enableAIEdit', enableAIEdit);
      await saveSetting('enableGlobalTranslate', enableGlobalTranslate);
      await saveSetting('enableInstantTranslator', enableInstantTranslator);
      await saveSetting('enableFolders', enableFolders);
      await saveSetting('enableFoldersPage', enableFoldersPage);
      await saveSetting('enableAINotes', enableAINotes);
      await saveSetting('enableNotes', enableNotes);
      await saveSetting('enableAIChat', enableAIChat);
      await saveSetting('aiChatDescription', aiChatDescription);
      await saveSetting('enableAboutPage', enableAboutPage);
      await saveSetting('enableAIImage', enableAIImage);
      await saveSetting('enableAutoLanguage', enableAutoLanguage);
      await saveSetting('aiImageDescription', aiImageDescription);
      await saveSetting('aiImageRestrictedKeywords', aiImageRestrictedKeywords);
      await saveSetting('enablePrivacyShield', enablePrivacyShield);
      await saveSetting('enableScreenPrivacy', enableScreenPrivacy);
      await saveSetting('enableContentProtection', enableContentProtection);
      await saveSetting('enableUserCustomization', enableUserCustomization);
      await saveSetting('enableQuiz', enableQuiz);
      await saveSetting('enableAIQuizCamera', enableAIQuizCamera);
      await saveSetting('enableMaintenanceMode', enableMaintenanceMode);
      await saveSetting('minPayout', minPayout);
      await saveSetting('labelRecord', labelRecord);
      await saveSetting('labelTranslate', labelTranslate);
      await saveSetting('labelFolders', labelFolders);
      await saveSetting('labelNotes', labelNotes);
      await saveSetting('labelAIChat', labelAIChat);
      await saveSetting('labelAbout', labelAbout);
      await saveSetting('labelAdmin', labelAdmin);
      await saveSetting('labelAIImage', labelAIImage);
      await saveSetting('labelQuiz', labelQuiz);
      
      await saveSetting('aiChatGreeting', aiChatGreeting);
      await saveSetting('aiChatSystemPrompt', aiChatSystemPrompt);
      await saveSetting('aiImageSafetyPrompt', aiImageSafetyPrompt);
      await saveSetting('adminNotification', adminNotification);
      await saveSetting('enableAdminNotification', enableAdminNotification);
      await saveSetting('enableAds', enableAds);
      await saveSetting('appMode', appMode);
      
      await saveSetting('labelTapToRecord', labelTapToRecord);
      await saveSetting('labelRecording', labelRecording);
      await saveSetting('labelPaused', labelPaused);

      await saveSetting('adminMobile', adminMobile);
      await saveSetting('adminCountryCode', adminCountryCode);
      await saveSetting('adminEmail', adminEmail);
      await saveSetting('aboutSections', aboutSections);
      await saveSetting('termsContent', termsContent);
      
      if (newPassword.trim()) {
        await saveSetting('adminPassword', newPassword.trim());
        setAdminPassword(newPassword.trim());
        setNewPassword('');
      }
      
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      alert('Settings saved successfully!');
    } catch (err: any) {
      console.error('Error saving settings:', err);
      setSaveError('Error saving settings: ' + err.message);
      setTimeout(() => setSaveError(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) return;
    
    try {
      await deleteDoc(doc(db, 'users', userId));
      alert('User deleted successfully');
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('Failed to delete user');
    }
  };

  const handleAddAboutSection = async () => {
    if (!newAboutTitle.trim() || !newAboutContent.trim()) return;
    const newSection = {
      id: crypto.randomUUID(),
      title: newAboutTitle.trim(),
      content: newAboutContent.trim(),
    };
    const updatedSections = [...aboutSections, newSection];
    setAboutSections(updatedSections);
    await saveSetting('aboutSections', updatedSections);
    setNewAboutTitle('');
    setNewAboutContent('');
  };

  const handleDeleteAboutSection = async (id: string) => {
    const updatedSections = aboutSections.filter(s => s.id !== id);
    setAboutSections(updatedSections);
    await saveSetting('aboutSections', updatedSections);
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="bg-white border border-zinc-200 p-8 rounded-2xl w-full max-w-md shadow-2xl">
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 bg-zinc-100 rounded-full flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-zinc-400" />
            </div>
            <h2 className="text-2xl font-bold text-zinc-900">Admin Login</h2>
          </div>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Admin Email or Mobile"
                  className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
                />
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Admin Password"
                  className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-300"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {loginError && <p className="text-red-500 text-sm text-center">{loginError}</p>}
            
            <button
              type="submit"
              className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-4 rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98]"
              style={{ backgroundColor: themeColor }}
            >
              Login to Admin Panel
            </button>



            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold py-4 rounded-2xl transition-all"
            >
              Back to Home
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-8">
        {isAuthenticated && !auth.currentUser && (
          <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl flex items-center space-x-3">
            <AlertCircle className="w-6 h-6 text-yellow-500 shrink-0" />
            <div>
              <p className="text-sm text-yellow-500 font-bold">Firebase Auth Missing</p>
              <p className="text-xs text-yellow-400">You are logged in locally, but your Firebase session is missing. Some features like user management and complaints may not work. Please try logging out and logging in again.</p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center">
              <Settings className="w-6 h-6 text-zinc-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Admin Panel</h1>
              <p className="text-zinc-400">Manage application settings</p>
            </div>
          </div>
          <button 
            onClick={() => {
              localStorage.removeItem('admin_authenticated');
              setIsAuthenticated(false);
              window.dispatchEvent(new Event('admin_auth_changed'));
              navigate('/');
            }}
            className="text-sm text-zinc-400 hover:text-zinc-900 transition-colors"
          >
            Logout
          </button>
        </div>



        <div className="flex space-x-2 mb-8 bg-white p-1 rounded-2xl border border-zinc-200 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'settings' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="font-medium">Settings</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('users');
              fetchUsers();
            }}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'users' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <UsersIcon className="w-5 h-5" />
            <span className="font-medium">Users</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('complaints');
            }}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'complaints' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span className="font-medium">Complaints</span>
          </button>
          <button
            onClick={() => setActiveTab('quizzes')}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'quizzes' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <HelpCircle className="w-5 h-5" />
            <span className="font-medium">Quiz</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('submissions');
              fetchSubmissions();
            }}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'submissions' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="font-medium">Quiz History</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('transactions');
              fetchTransactions();
            }}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'transactions' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <ArrowRightLeft className="w-5 h-5" />
            <span className="font-medium">Transactions</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('messages');
              fetchMessages();
            }}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'messages' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span className="font-medium">Messages</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('withdrawals');
              fetchWithdrawals();
            }}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'withdrawals' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="font-medium">Withdrawals</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('quizzes');
              fetchQuizzes();
            }}
            className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'quizzes' ? 'bg-zinc-100 text-zinc-900 shadow-lg' : 'text-zinc-400 hover:text-zinc-300'
            }`}
          >
            <HelpCircle className="w-5 h-5" />
            <span className="font-medium">Quizzes</span>
          </button>
        </div>

        {activeTab === 'quizzes' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-zinc-200 space-y-6">
              <h2 className="text-xl font-bold text-zinc-900 flex items-center space-x-2">
                <Plus className="w-6 h-6 text-zinc-400" />
                <span>Create New Quiz</span>
              </h2>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400 uppercase">Quiz Title</label>
                    <input
                      type="text"
                      value={newQuizTitle}
                      onChange={(e) => setNewQuizTitle(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                      placeholder="e.g. Science Chapter 1"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400 uppercase">Quiz Type</label>
                    <select
                      value={newQuizType}
                      onChange={(e) => setNewQuizType(e.target.value as 'admin' | 'ai')}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                    >
                      <option value="admin">Admin Quiz (₹0.1/correct)</option>
                      <option value="ai">AI Style Quiz (₹0.3/correct)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400 uppercase">State</label>
                    <input
                      type="text"
                      value={newQuizState}
                      onChange={(e) => setNewQuizState(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                      placeholder="e.g. Maharashtra"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400 uppercase">Board</label>
                    <input
                      type="text"
                      value={newQuizBoard}
                      onChange={(e) => setNewQuizBoard(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                      placeholder="e.g. SSC"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400 uppercase">Class</label>
                    <input
                      type="text"
                      value={newQuizClass}
                      onChange={(e) => setNewQuizClass(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                      placeholder="e.g. 10th"
                    />
                  </div>
                </div>

                <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200 space-y-4">
                  <h3 className="font-bold text-sm text-zinc-900">Add Question</h3>
                  <div className="space-y-3">
                    <textarea
                      value={currentQuestion.question}
                      onChange={(e) => setCurrentQuestion({...currentQuestion, question: e.target.value})}
                      className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                      placeholder="Question text"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {currentQuestion.options.map((opt, idx) => (
                        <div key={idx} className="flex items-center space-x-2">
                          <input
                            type="radio"
                            name="correct"
                            checked={currentQuestion.correctOption === idx}
                            onChange={() => setCurrentQuestion({...currentQuestion, correctOption: idx})}
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const opts = [...currentQuestion.options];
                              opts[idx] = e.target.value;
                              setCurrentQuestion({...currentQuestion, options: opts});
                            }}
                            className="flex-1 bg-white border border-zinc-200 rounded-lg px-2 py-1 text-xs"
                            placeholder={`Option ${idx + 1}`}
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={handleAddQuestionToQuiz}
                      className="w-full py-2 bg-zinc-900 text-white text-xs font-bold rounded-lg hover:bg-zinc-800"
                    >
                      Add Question to List ({newQuizQuestions.length} added)
                    </button>
                  </div>
                </div>

                {newQuizQuestions.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-bold text-sm text-zinc-900">Questions List</h3>
                    <div className="max-h-40 overflow-y-auto space-y-2">
                      {newQuizQuestions.map((q, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-zinc-50 rounded-lg text-xs">
                          <span className="truncate flex-1">{idx + 1}. {q.question}</span>
                          <button onClick={() => setNewQuizQuestions(newQuizQuestions.filter((_, i) => i !== idx))} className="text-red-500 ml-2">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={handleSaveQuiz}
                  disabled={isAddingQuiz || !newQuizTitle.trim() || newQuizQuestions.length === 0}
                  className="w-full py-3 rounded-xl text-white font-bold shadow-lg hover:opacity-90 transition-all disabled:opacity-50"
                  style={{ backgroundColor: themeColor }}
                >
                  {isAddingQuiz ? 'Saving...' : 'Save Complete Quiz'}
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-zinc-200 space-y-6">
              <h2 className="text-xl font-bold text-zinc-900 flex items-center space-x-2">
                <History className="w-6 h-6 text-zinc-400" />
                <span>Existing Quizzes</span>
              </h2>
              <div className="space-y-4">
                {quizzes.map((quiz) => (
                  <div key={quiz.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-zinc-900">{quiz.title}</h3>
                        <p className="text-xs text-zinc-500">{quiz.type === 'ai' ? 'AI Style' : 'Admin'} • {quiz.questions.length} Questions</p>
                        <p className="text-[10px] text-zinc-400">{quiz.state} | {quiz.board} | {quiz.class}</p>
                      </div>
                      <button onClick={() => handleDeleteQuiz(quiz.id)} className="text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'withdrawals' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-zinc-200 space-y-6">
              <h2 className="text-xl font-bold text-zinc-900 flex items-center space-x-2">
                <Wallet className="w-6 h-6 text-zinc-400" />
                <span>Withdrawal Requests</span>
              </h2>
              
              <div className="space-y-4">
                {withdrawals.length === 0 ? (
                  <p className="text-center py-8 text-zinc-400">No withdrawal requests found.</p>
                ) : (
                  withdrawals.map((w) => (
                    <div key={w.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-zinc-900">{w.userName}</p>
                          <p className="text-xs text-zinc-500">{w.userEmail}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-red-500">₹{w.amount}</p>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            w.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                            w.status === 'approved' ? 'bg-green-100 text-green-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {w.status}
                          </span>
                        </div>
                      </div>
                      
                      <div className="bg-white p-3 rounded-lg border border-zinc-200 text-xs space-y-1">
                        <p><span className="text-zinc-400">Bank:</span> {w.bankDetails.bankName}</p>
                        <p><span className="text-zinc-400">A/C:</span> {w.bankDetails.accountNumber}</p>
                        <p><span className="text-zinc-400">IFSC:</span> {w.bankDetails.ifscCode}</p>
                        <p><span className="text-zinc-400">Holder:</span> {w.bankDetails.holderName}</p>
                      </div>

                      {w.status === 'pending' && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleApproveWithdrawal(w)}
                            className="flex-1 py-2 bg-green-500 text-white text-xs font-bold rounded-lg hover:bg-green-600"
                          >
                            Approve & Pay
                          </button>
                          <button
                            onClick={() => handleRejectWithdrawal(w)}
                            className="flex-1 py-2 bg-red-500 text-white text-xs font-bold rounded-lg hover:bg-red-600"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' ? (
          <div className="bg-white rounded-2xl p-6 border border-zinc-200 space-y-6">
          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-300">
              Application Name
            </label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
              placeholder="Enter app name"
            />
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-300">
              Minimum Payout (₹)
            </label>
            <input
              type="number"
              value={minPayout}
              onChange={(e) => setMinPayout(Number(e.target.value))}
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
              placeholder="Enter minimum payout amount"
            />
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-300">
              App Description
            </label>
            <textarea
              value={appDescription}
              onChange={(e) => setAppDescription(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors min-h-[80px]"
              placeholder="Enter app description"
            />
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-300">
              Theme Color (Hex)
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="color"
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                className="w-12 h-12 rounded-lg cursor-pointer bg-zinc-50 border border-zinc-300"
              />
              <input
                type="text"
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors uppercase font-mono"
              />
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-300 flex items-center space-x-2">
              <ImageIcon className="w-4 h-4" />
              <span>App Logo</span>
            </label>
            <div className="flex flex-col space-y-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
                id="logo-upload"
              />
              <label
                htmlFor="logo-upload"
                className="w-full bg-zinc-50 border border-zinc-300 border-dashed rounded-xl px-4 py-8 text-zinc-400 hover:text-zinc-900 hover:border-red-500 transition-all cursor-pointer flex flex-col items-center justify-center space-y-2"
              >
                <ImageIcon className="w-8 h-8" />
                <span>Click to upload logo from gallery</span>
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="text"
                  value={appLogo}
                  onChange={(e) => setAppLogo(e.target.value)}
                  className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors text-sm"
                  placeholder="Or enter logo URL"
                />
                {appLogo && (
                  <button 
                    onClick={() => setAppLogo('')}
                    className="text-xs text-red-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            {appLogo && (
              <div className="mt-2 p-2 bg-zinc-50 rounded-lg inline-block border border-zinc-200">
                <img src={appLogo} alt="Logo Preview" className="h-12 object-contain" referrerPolicy="no-referrer" />
              </div>
            )}
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-300 flex items-center space-x-2">
              <MessageSquare className="w-4 h-4" />
              <span>AI Chat Logo</span>
            </label>
            <div className="flex flex-col space-y-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleAiChatLogoUpload}
                className="hidden"
                id="ai-chat-logo-upload"
              />
              <label
                htmlFor="ai-chat-logo-upload"
                className="w-full bg-zinc-50 border border-zinc-300 border-dashed rounded-xl px-4 py-8 text-zinc-400 hover:text-zinc-900 hover:border-red-500 transition-all cursor-pointer flex flex-col items-center justify-center space-y-2"
              >
                <ImageIcon className="w-8 h-8" />
                <span>Click to upload AI Chat logo from gallery</span>
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="text"
                  value={aiChatLogo}
                  onChange={(e) => setAiChatLogo(e.target.value)}
                  className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors text-sm"
                  placeholder="Or enter AI Chat logo URL"
                />
                {aiChatLogo && (
                  <button 
                    onClick={() => setAiChatLogo('')}
                    className="text-xs text-red-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            {aiChatLogo && (
              <div className="mt-2 p-2 bg-zinc-50 rounded-lg inline-block border border-zinc-200">
                <img src={aiChatLogo} alt="AI Chat Logo Preview" className="h-12 object-contain" referrerPolicy="no-referrer" />
              </div>
            )}
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-zinc-300 flex items-center space-x-2">
              <ImageIcon className="w-4 h-4" />
              <span>AI Image Logo</span>
            </label>
            <div className="flex flex-col space-y-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleAiImageLogoUpload}
                className="hidden"
                id="ai-image-logo-upload"
              />
              <label
                htmlFor="ai-image-logo-upload"
                className="w-full bg-zinc-50 border border-zinc-300 border-dashed rounded-xl px-4 py-8 text-zinc-400 hover:text-zinc-900 hover:border-red-500 transition-all cursor-pointer flex flex-col items-center justify-center space-y-2"
              >
                <ImageIcon className="w-8 h-8" />
                <span>Click to upload AI Image logo from gallery</span>
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="text"
                  value={aiImageLogo}
                  onChange={(e) => setAiImageLogo(e.target.value)}
                  className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors text-sm"
                  placeholder="Or enter AI Image logo URL"
                />
                {aiImageLogo && (
                  <button 
                    onClick={() => setAiImageLogo('')}
                    className="text-xs text-red-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            {aiImageLogo && (
              <div className="mt-2 p-2 bg-zinc-50 rounded-lg inline-block border border-zinc-200">
                <img src={aiImageLogo} alt="AI Image Logo Preview" className="h-12 object-contain" referrerPolicy="no-referrer" />
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-zinc-200 space-y-4">
            <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
              <ImageIcon className="w-5 h-5 text-zinc-400" />
              <span>Profile Banner Icon</span>
            </h3>
            
            <div className="space-y-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleProfileBannerIconUpload}
                className="hidden"
                id="profile-banner-icon-upload"
              />
              <label
                htmlFor="profile-banner-icon-upload"
                className="w-full bg-zinc-50 border border-zinc-300 border-dashed rounded-xl px-4 py-8 text-zinc-400 hover:text-zinc-900 hover:border-red-500 transition-all cursor-pointer flex flex-col items-center justify-center space-y-2"
              >
                <ImageIcon className="w-8 h-8" />
                <span>Click to upload profile banner icon from gallery</span>
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="text"
                  value={profileBannerIcon}
                  onChange={(e) => setProfileBannerIcon(e.target.value)}
                  className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors text-sm"
                  placeholder="Or enter profile banner icon URL"
                />
                {profileBannerIcon && (
                  <button 
                    onClick={() => setProfileBannerIcon('')}
                    className="text-xs text-red-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            {profileBannerIcon && (
              <div className="mt-2 p-2 bg-zinc-50 rounded-lg inline-block border border-zinc-200">
                <img src={profileBannerIcon} alt="Profile Banner Icon Preview" className="h-12 object-contain" referrerPolicy="no-referrer" />
              </div>
            )}
          </div>

          <div className="pt-6 border-t border-zinc-200 space-y-4">
            <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
              <Lock className="w-5 h-5 text-zinc-400" />
              <span>Admin Credentials</span>
            </h3>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 uppercase">Admin Email</label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
                  placeholder="admin@example.com"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Admin Country Code</label>
                  <input
                    type="text"
                    value={adminCountryCode}
                    onChange={(e) => setAdminCountryCode(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
                    placeholder="+91"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Admin Mobile Number</label>
                  <input
                    type="tel"
                    value={adminMobile}
                    onChange={(e) => setAdminMobile(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
                    placeholder="Admin Mobile"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-400 uppercase">New Admin Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-300"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-zinc-400">Leave blank to keep current password.</p>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-200 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <ToggleLeft className="w-5 h-5 text-zinc-400" />
                <span>Feature Toggles</span>
              </h3>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">AI Translation</div>
                  <div className="text-sm text-zinc-400">Allow users to translate recordings</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableTranslation} onChange={(e) => setEnableTranslation(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableTranslation ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Auto Language Detection</div>
                  <div className="text-sm text-zinc-400">AI responds in the same language as user input</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableAutoLanguage} onChange={(e) => setEnableAutoLanguage(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAutoLanguage ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Easy Sharing & Download</div>
                  <div className="text-sm text-zinc-400">Allow users to share and download files</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableSharing} onChange={(e) => setEnableSharing(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableSharing ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Audio Cutting / Trimming</div>
                  <div className="text-sm text-zinc-400">Allow users to trim the start/end of audio</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableCutting} onChange={(e) => setEnableCutting(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableCutting ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Speed Control</div>
                  <div className="text-sm text-zinc-400">Allow users to change playback speed (1x, 1.5x, 2x)</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableSpeedControl} onChange={(e) => setEnableSpeedControl(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableSpeedControl ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Rename Recordings</div>
                  <div className="text-sm text-zinc-400">Allow users to edit the name of their recordings</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableRename} onChange={(e) => setEnableRename(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableRename ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>
              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">AI Magic Edit</div>
                  <div className="text-sm text-zinc-400">Allow users to edit transcribed text using AI prompts</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableAIEdit} onChange={(e) => setEnableAIEdit(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAIEdit ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Global Translation Widget</div>
                  <div className="text-sm text-zinc-400">Show Google Translate dropdown at the top right</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableGlobalTranslate} onChange={(e) => setEnableGlobalTranslate(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableGlobalTranslate ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Instant Translator Page</div>
                  <div className="text-sm text-zinc-400">Enable the dedicated Google-style translation page</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableInstantTranslator} onChange={(e) => setEnableInstantTranslator(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableInstantTranslator ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable Folders</div>
                  <div className="text-sm text-zinc-400">Allow users to organize recordings into folders</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableFolders} onChange={(e) => setEnableFolders(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableFolders ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable Folders Page</div>
                  <div className="text-sm text-zinc-400">Show a dedicated page to manage folders and recordings</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableFoldersPage} onChange={(e) => setEnableFoldersPage(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableFoldersPage ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable AI Notes</div>
                  <div className="text-sm text-zinc-400">Allow users to generate notes using AI</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableAINotes} onChange={(e) => setEnableAINotes(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAINotes ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable Notes</div>
                  <div className="text-sm text-zinc-400">Allow users to create and design notes</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableNotes} onChange={(e) => setEnableNotes(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableNotes ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable AI Chat</div>
                  <div className="text-sm text-zinc-400">Allow users to chat with AI and ask questions</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableAIChat} onChange={(e) => setEnableAIChat(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAIChat ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable About Page</div>
                  <div className="text-sm text-zinc-400">Show/Hide the About page in navigation</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableAboutPage} onChange={(e) => setEnableAboutPage(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAboutPage ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Show Privacy Shield</div>
                  <div className="text-sm text-zinc-400">Show/Hide the Privacy First section in About page</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enablePrivacyShield} onChange={(e) => setEnablePrivacyShield(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enablePrivacyShield ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable Quiz</div>
                  <div className="text-sm text-zinc-400">Show/Hide the Quiz feature in navigation</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableQuiz} onChange={(e) => setEnableQuiz(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableQuiz ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Enable Advertisements</div>
                  <div className="text-sm text-zinc-400">Show ad placeholders for monetization</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableAds} onChange={(e) => setEnableAds(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAds ? {backgroundColor: themeColor} : {}}></div>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                <div>
                  <div className="font-medium text-zinc-900">Maintenance Mode</div>
                  <div className="text-sm text-zinc-400 text-red-500 font-bold">Block all users from accessing the app</div>
                </div>
                <div className="relative inline-flex items-center">
                  <input type="checkbox" className="sr-only peer" checked={enableMaintenanceMode} onChange={(e) => setEnableMaintenanceMode(e.target.checked)} />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableMaintenanceMode ? {backgroundColor: '#ef4444'} : {}}></div>
                </div>
              </label>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-6">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-zinc-400" />
                <span>AI Features Control</span>
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div>
                    <div className="font-medium text-zinc-900">AI Image Generation</div>
                    <div className="text-sm text-zinc-400">Allow users to generate images from text prompts</div>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" className="sr-only peer" checked={enableAIImage} onChange={(e) => setEnableAIImage(e.target.checked)} />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAIImage ? {backgroundColor: themeColor} : {}}></div>
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div>
                    <div className="font-medium text-zinc-900">AI Chat Assistant</div>
                    <div className="text-sm text-zinc-400">Enable the AI chatbot for user assistance</div>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" className="sr-only peer" checked={enableAIChat} onChange={(e) => setEnableAIChat(e.target.checked)} />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAIChat ? {backgroundColor: themeColor} : {}}></div>
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div>
                    <div className="font-medium text-zinc-900">AI Quiz from Camera</div>
                    <div className="text-sm text-zinc-400">Allow users to generate quizzes from photos</div>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" className="sr-only peer" checked={enableAIQuizCamera} onChange={(e) => setEnableAIQuizCamera(e.target.checked)} />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAIQuizCamera ? {backgroundColor: themeColor} : {}}></div>
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div>
                    <div className="font-medium text-zinc-900">AI Notes Helper</div>
                    <div className="text-sm text-zinc-400">Enable AI-powered note summarization and editing</div>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" className="sr-only peer" checked={enableAINotes} onChange={(e) => setEnableAINotes(e.target.checked)} />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableAINotes ? {backgroundColor: themeColor} : {}}></div>
                  </div>
                </label>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-6">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <Shield className="w-5 h-5 text-zinc-400" />
                <span>Security & Privacy</span>
              </h3>
              
              <div className="space-y-4">
                <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div>
                    <div className="font-medium text-zinc-900">Screen Privacy</div>
                    <div className="text-sm text-zinc-400">Blur application content when tab is inactive or minimized</div>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" className="sr-only peer" checked={enableScreenPrivacy} onChange={(e) => setEnableScreenPrivacy(e.target.checked)} />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableScreenPrivacy ? {backgroundColor: themeColor} : {}}></div>
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div>
                    <div className="font-medium text-zinc-900">Content Protection</div>
                    <div className="text-sm text-zinc-400">Disable right-click and text selection to protect your data</div>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" className="sr-only peer" checked={enableContentProtection} onChange={(e) => setEnableContentProtection(e.target.checked)} />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableContentProtection ? {backgroundColor: themeColor} : {}}></div>
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer p-4 bg-zinc-50 rounded-xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div>
                    <div className="font-medium text-zinc-900">User Theme Customization</div>
                    <div className="text-sm text-zinc-400">Allow users to change app colors and light/dark mode</div>
                  </div>
                  <div className="relative inline-flex items-center">
                    <input type="checkbox" className="sr-only peer" checked={enableUserCustomization} onChange={(e) => setEnableUserCustomization(e.target.checked)} />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" style={enableUserCustomization ? {backgroundColor: themeColor} : {}}></div>
                  </div>
                </label>

                <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
                  <div className="flex items-center space-x-2 text-zinc-300 font-medium">
                    <Shield className="w-4 h-4 text-green-500" />
                    <span>100% Security Features</span>
                  </div>
                  <ul className="space-y-2 text-xs text-zinc-400 list-disc pl-4">
                    <li><span className="text-zinc-400">Cloud Sync:</span> Your recordings and notes are securely synced to Firebase when you are logged in, allowing you to access them from any device.</li>
                    <li><span className="text-zinc-400">Admin Protection:</span> Settings and features are locked behind a secure password.</li>
                    <li><span className="text-zinc-400">Secure API:</span> AI interactions use server-side environment variables to hide API keys.</li>
                    <li><span className="text-zinc-400">End-to-End Privacy:</span> No tracking, no analytics, no external data sharing.</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-6">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <Settings className="w-5 h-5 text-zinc-400" />
                <span>Custom Navigation Labels</span>
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Record Label</label>
                  <input
                    type="text"
                    value={labelRecord}
                    onChange={(e) => setLabelRecord(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Translate Label</label>
                  <input
                    type="text"
                    value={labelTranslate}
                    onChange={(e) => setLabelTranslate(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Folders Label</label>
                  <input
                    type="text"
                    value={labelFolders}
                    onChange={(e) => setLabelFolders(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Notes Label</label>
                  <input
                    type="text"
                    value={labelNotes}
                    onChange={(e) => setLabelNotes(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">AI Chat Label</label>
                  <input
                    type="text"
                    value={labelAIChat}
                    onChange={(e) => setLabelAIChat(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">About Label</label>
                  <input
                    type="text"
                    value={labelAbout}
                    onChange={(e) => setLabelAbout(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Admin Label</label>
                  <input
                    type="text"
                    value={labelAdmin}
                    onChange={(e) => setLabelAdmin(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">AI Image Label</label>
                  <input
                    type="text"
                    value={labelAIImage}
                    onChange={(e) => setLabelAIImage(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Quiz Label</label>
                  <input
                    type="text"
                    value={labelQuiz}
                    onChange={(e) => setLabelQuiz(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-4">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-zinc-400" />
                <span>AI Chat Settings</span>
              </h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Greeting Message</label>
                  <input
                    type="text"
                    value={aiChatGreeting}
                    onChange={(e) => setAiChatGreeting(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">System Prompt / Persona</label>
                  <textarea
                    value={aiChatSystemPrompt}
                    onChange={(e) => setAiChatSystemPrompt(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500 min-h-[120px]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">AI Chat Home Description</label>
                  <input
                    type="text"
                    value={aiChatDescription}
                    onChange={(e) => setAiChatDescription(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-4">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <ImageIcon className="w-5 h-5 text-zinc-400" />
                <span>AI Image Settings</span>
              </h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">AI Image Home Description</label>
                  <input
                    type="text"
                    value={aiImageDescription}
                    onChange={(e) => setAiImageDescription(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Safety Prompt Filter</label>
                  <textarea
                    value={aiImageSafetyPrompt}
                    onChange={(e) => setAiImageSafetyPrompt(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500 min-h-[120px]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Restricted Keywords (comma separated)</label>
                  <textarea
                    value={aiImageRestrictedKeywords}
                    onChange={(e) => setAiImageRestrictedKeywords(e.target.value)}
                    placeholder="e.g. woman, girl, nude..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500 min-h-[80px]"
                  />
                  <p className="text-[10px] text-zinc-400 italic">These words will be blocked from the user's prompt before sending to AI.</p>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-4">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <Info className="w-5 h-5 text-zinc-400" />
                <span>Global Notification</span>
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-xl border border-zinc-200">
                  <div>
                    <div className="font-medium text-zinc-900">Enable Notification</div>
                    <div className="text-sm text-zinc-400">Show a global notification to all users</div>
                  </div>
                  <button
                    onClick={() => setEnableAdminNotification(!enableAdminNotification)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      enableAdminNotification ? 'bg-red-500' : 'bg-zinc-700'
                    }`}
                    style={enableAdminNotification ? { backgroundColor: themeColor } : {}}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      enableAdminNotification ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Notification Message</label>
                  <textarea
                    value={adminNotification}
                    onChange={(e) => setAdminNotification(e.target.value)}
                    placeholder="Enter notification message here..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500 min-h-[80px]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-4">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <Mic className="w-5 h-5 text-zinc-400" />
                <span>Recorder Labels</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Tap to Record</label>
                  <input
                    type="text"
                    value={labelTapToRecord}
                    onChange={(e) => setLabelTapToRecord(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Recording Status</label>
                  <input
                    type="text"
                    value={labelRecording}
                    onChange={(e) => setLabelRecording(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400 uppercase">Paused Status</label>
                  <input
                    type="text"
                    value={labelPaused}
                    onChange={(e) => setLabelPaused(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                  <Info className="w-5 h-5 text-zinc-400" />
                  <span>Terms & Conditions Content</span>
                </h3>
                <button
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete all terms and conditions content?')) {
                      setTermsContent('');
                    }
                  }}
                  className="text-xs text-red-500 hover:text-red-400 flex items-center space-x-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete Content</span>
                </button>
              </div>
              <div className="space-y-4">
                <textarea
                  value={termsContent}
                  onChange={(e) => setTermsContent(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors min-h-[150px]"
                  placeholder="Enter terms and conditions content..."
                />
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 space-y-4">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <Info className="w-5 h-5 text-zinc-400" />
                <span>Manage About Sections</span>
              </h3>
              
              <div className="space-y-4">
                {aboutSections.map((section) => (
                  <div key={section.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="font-bold text-zinc-900">{section.title}</div>
                      <div className="text-sm text-zinc-400">{section.content}</div>
                    </div>
                    <button 
                      onClick={() => handleDeleteAboutSection(section.id)}
                      className="p-2 text-zinc-600 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-200 space-y-4">
                <div className="text-sm font-medium text-zinc-300">Add New Section</div>
                <input
                  type="text"
                  value={newAboutTitle}
                  onChange={(e) => setNewAboutTitle(e.target.value)}
                  placeholder="Section Title (e.g. Our History)"
                  className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                />
                <textarea
                  value={newAboutContent}
                  onChange={(e) => setNewAboutContent(e.target.value)}
                  placeholder="Section Content..."
                  className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500 min-h-[80px]"
                />
                <button
                  onClick={handleAddAboutSection}
                  disabled={!newAboutTitle.trim() || !newAboutContent.trim()}
                  className="w-full bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-sm font-medium py-2 rounded-lg transition-colors disabled:opacity-50"
                >
                  Add Section
                </button>
              </div>
            </div>
          </div>

            <div className="pt-6 border-t border-zinc-200 flex flex-col items-end space-y-2">
            {saveError && (
              <p className="text-red-500 text-sm font-medium">{saveError}</p>
            )}
            <button
              onClick={handleSave}
              className="flex items-center space-x-2 text-white px-6 py-3 rounded-xl font-medium transition-colors"
              style={{ backgroundColor: themeColor }}
            >
              {saved ? <CheckCircle2 className="w-5 h-5" /> : <Save className="w-5 h-5" />}
              <span>{saved ? 'Saved!' : 'Save Settings'}</span>
            </button>
          </div>
        </div>
        ) : activeTab === 'messages' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-zinc-200">
              <h2 className="text-xl font-bold text-zinc-900 mb-6">User Messages</h2>
              <div className="space-y-4">
                {userMessages.length === 0 ? (
                  <p className="text-center py-8 text-zinc-400">No messages yet.</p>
                ) : (
                  userMessages.filter(m => m.sender === 'user').map((msg) => (
                    <div key={msg.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-zinc-200 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-zinc-500" />
                          </div>
                          <div>
                            <p className="font-bold text-zinc-900">{msg.userName}</p>
                            <p className="text-xs text-zinc-500">{msg.userMobile}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-zinc-400">
                          {msg.timestamp?.toDate().toLocaleString()}
                        </span>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-zinc-100">
                        <p className="text-sm text-zinc-700">{msg.text}</p>
                      </div>
                      
                      {replyingToMsg === msg.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={msgReplyText}
                            onChange={(e) => setMsgReplyText(e.target.value)}
                            placeholder="Type your reply..."
                            className="w-full p-3 bg-white border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-zinc-900 transition-all"
                            rows={3}
                          />
                          <div className="flex justify-end space-x-2">
                            <button
                              onClick={() => setReplyingToMsg(null)}
                              className="px-4 py-2 text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSendMsgReply(msg.userId, msg.userName)}
                              disabled={!msgReplyText.trim() || isSubmittingReply}
                              className="px-4 py-2 bg-zinc-900 text-white text-sm font-bold rounded-xl hover:opacity-90 transition-all disabled:opacity-50"
                            >
                              {isSubmittingReply ? 'Sending...' : 'Send Reply'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setReplyingToMsg(msg.id)}
                          className="flex items-center space-x-2 text-sm font-bold text-zinc-900 hover:text-zinc-600 transition-colors"
                        >
                          <Send className="w-4 h-4" />
                          <span>Reply</span>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : activeTab === 'users' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-zinc-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-zinc-900">Registered Users</h2>
                <button 
                  onClick={fetchUsers}
                  className="p-2 hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  <RefreshCw className={`w-5 h-5 text-zinc-400 ${loadingUsers ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="space-y-4">
                {loadingUsers ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
                  </div>
                ) : registeredUsers.length === 0 ? (
                  <p className="text-center py-8 text-zinc-400">No users registered yet.</p>
                ) : (
                  registeredUsers.map((user) => (
                    <div key={user.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-zinc-200 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-zinc-500" />
                          </div>
                          <div>
                            <p className="font-bold text-zinc-900">{user.name || 'Anonymous'}</p>
                            <div className="flex flex-col text-[10px] text-zinc-500">
                              <span>{user.email}</span>
                              {user.mobile && <span>Mobile: {user.mobile}</span>}
                              {user.whatsapp && <span>WhatsApp: {user.whatsapp}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleBlockUser(user.id, user.isBlocked)}
                            className={`p-2 rounded-lg transition-colors ${user.isBlocked ? 'bg-red-100 text-red-600' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
                            title={user.isBlocked ? 'Unblock User' : 'Block User'}
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleAdmin(user.id, user.role)}
                            className={`p-2 rounded-lg transition-colors ${user.role === 'admin' ? 'bg-blue-100 text-blue-600' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
                            title={user.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                          >
                            <Shield className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedUserForWallet(user);
                              setShowWalletModal(true);
                            }}
                            className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                            title="Manage Wallet"
                          >
                            <Wallet className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id, user.name)}
                            className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-lg border bg-zinc-50 border-zinc-100">
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Bank Accounts</p>
                          <div className="flex flex-wrap gap-2">
                            {user.bankAccounts && user.bankAccounts.length > 0 ? (
                              user.bankAccounts.map((bank: any, idx: number) => (
                                <div key={idx} className="bg-white px-2 py-1 rounded border border-zinc-200 text-[8px] font-medium text-zinc-600">
                                  {bank.bankName} (****{bank.accountNumber.slice(-4)})
                                </div>
                              ))
                            ) : (
                              <span className="text-[8px] text-zinc-400 italic">No bank accounts added</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className={`flex items-center justify-between p-3 rounded-lg border ${user.walletBalance >= 2 ? 'bg-green-50 border-green-200' : 'bg-white border-zinc-100'}`}>
                        <div className="flex items-center space-x-2">
                          <Wallet className={`w-4 h-4 ${user.walletBalance >= 2 ? 'text-green-600' : 'text-green-500'}`} />
                          <span className={`text-sm font-bold ${user.walletBalance >= 2 ? 'text-green-700' : 'text-zinc-900'}`}>₹{(user.walletBalance || 0).toFixed(2)}</span>
                          {user.walletBalance >= 2 && (
                            <span className="text-[8px] font-black bg-green-600 text-white px-1.5 py-0.5 rounded-full animate-pulse uppercase tracking-tighter">Limit Reached</span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {user.walletBalance >= 2 && (
                            <button
                              onClick={() => handleManualPayout(user)}
                              className="px-3 py-1 bg-green-600 text-white text-[10px] font-bold rounded-lg hover:bg-green-700 transition-all flex items-center space-x-1 shadow-sm"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Payout</span>
                            </button>
                          )}
                          <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                            <span>Quiz: {user.quizScore || 0}/{user.quizTotal || 0}</span>
                          </div>
                        </div>
                      </div>
                      
                      {(user.bankName || user.accountNumber || user.ifscCode || user.accountHolderName) && (
                        <div className="mt-2 p-3 bg-white rounded-lg border border-zinc-100 text-xs space-y-1">
                          <p className="font-bold text-zinc-700">Bank Details:</p>
                          {user.bankName && <p><span className="text-zinc-400">Bank:</span> {user.bankName}</p>}
                          {user.accountNumber && <p><span className="text-zinc-400">A/C:</span> {user.accountNumber}</p>}
                          {user.ifscCode && <p><span className="text-zinc-400">IFSC:</span> {user.ifscCode}</p>}
                          {user.accountHolderName && <p><span className="text-zinc-400">Holder:</span> {user.accountHolderName}</p>}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${user.role === 'admin' ? 'bg-blue-100 text-blue-600' : 'bg-zinc-200 text-zinc-600'}`}>
                          {user.role || 'user'}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          Joined: {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-center">
              <button
                onClick={() => {
                  setSelectedUserForNotification(null);
                  setShowNotificationModal(true);
                }}
                className="flex items-center space-x-2 px-6 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors"
              >
                <Bell className="w-5 h-5 text-zinc-400" />
                <span>Send Global Notification</span>
              </button>
            </div>
          </div>
        ) : activeTab === 'transactions' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-zinc-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-zinc-900">All Transactions</h2>
                <button 
                  onClick={fetchTransactions}
                  className="p-2 hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  <RefreshCw className={`w-5 h-5 text-zinc-400 ${loadingTransactions ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="space-y-4">
                {loadingTransactions ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
                  </div>
                ) : allTransactions.length === 0 ? (
                  <p className="text-center py-8 text-zinc-400">No transactions found.</p>
                ) : (
                  allTransactions.map((tx) => (
                    <div key={tx.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'credit' ? 'bg-green-100' : 'bg-red-100'}`}>
                          {tx.type === 'credit' ? <Plus className={`w-5 h-5 text-green-600`} /> : <Minus className={`w-5 h-5 text-red-600`} />}
                        </div>
                        <div>
                          <p className="font-bold text-zinc-900">{tx.description}</p>
                          <p className="text-[10px] text-zinc-500">{new Date(tx.timestamp).toLocaleString()}</p>
                          <p className="text-[10px] text-zinc-400">User ID: {tx.userId}</p>
                        </div>
                      </div>
                      <p className={`font-bold ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                        {tx.type === 'credit' ? '+' : '-'}₹{Math.abs(tx.amount).toFixed(2)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : activeTab === 'submissions' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-zinc-200">
              <h2 className="text-xl font-bold text-zinc-900 mb-6">Quiz Reward Submissions</h2>
              
              <div className="space-y-4">
                {quizSubmissions.length === 0 ? (
                  <p className="text-center py-8 text-zinc-400">No submissions yet.</p>
                ) : (
                  quizSubmissions.map((sub) => (
                    <div key={sub.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-bold text-zinc-900">{sub.userName}</p>
                          <p className="text-xs text-zinc-500">{sub.userEmail}</p>
                          <p className="text-xs text-zinc-400">Submitted: {sub.timestamp?.toDate().toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-600">₹{sub.earnings.toFixed(2)}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${sub.status === 'paid' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                            {sub.status || 'pending'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 p-3 bg-white rounded-lg border border-zinc-100 text-xs">
                        <div>
                          <p className="text-zinc-400 uppercase font-bold text-[10px] mb-1">Bank Info</p>
                          <p><span className="font-medium">Bank:</span> {sub.bankName}</p>
                          <p><span className="font-medium">A/C:</span> {sub.accountNumber}</p>
                          <p><span className="font-medium">IFSC:</span> {sub.ifscCode}</p>
                          <p><span className="font-medium">Holder:</span> {sub.accountHolderName}</p>
                        </div>
                        <div>
                          <p className="text-zinc-400 uppercase font-bold text-[10px] mb-1">Quiz Info</p>
                          <p><span className="font-medium">Score:</span> {sub.score}/{sub.totalQuestions}</p>
                          <p><span className="font-medium">Correct:</span> {sub.correctAnswers}</p>
                        </div>
                      </div>

                      {sub.status !== 'paid' && (
                        <button
                          onClick={() => handleMarkAsPaid(sub.id)}
                          className="w-full py-2 bg-green-500 hover:bg-green-600 text-white text-sm font-bold rounded-lg transition-colors"
                        >
                          Mark as Paid
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'complaints' && (
          <div className="bg-white rounded-2xl p-6 border border-zinc-200 space-y-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-zinc-900 flex items-center space-x-2">
                <MessageSquare className="w-6 h-6 text-zinc-400" />
                <span>User Complaints</span>
              </h2>
              <button
                onClick={fetchComplaints}
                className="p-2 bg-zinc-100 text-zinc-400 rounded-xl hover:bg-zinc-200 hover:text-zinc-900 transition-colors"
                title="Refresh Complaints"
              >
                <RefreshCw className={`w-5 h-5 ${loadingComplaints ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-200">
              <table className="w-full text-left text-sm text-zinc-400">
                <thead className="bg-zinc-50 text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-6 py-4 font-medium">User</th>
                    <th className="px-6 py-4 font-medium">Mobile</th>
                    <th className="px-6 py-4 font-medium">Title</th>
                    <th className="px-6 py-4 font-medium">Description</th>
                    <th className="px-6 py-4 font-medium">Date</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {loadingComplaints ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-zinc-400" />
                      </td>
                    </tr>
                  ) : complaints.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-zinc-400">
                        No complaints found.
                      </td>
                    </tr>
                  ) : (
                    complaints.map((complaint) => (
                      <tr key={complaint.id} className="hover:bg-zinc-100/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-zinc-900 whitespace-nowrap">
                          {complaint.name || 'Unknown'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {complaint.mobile || 'N/A'}
                        </td>
                        <td className="px-6 py-4 font-medium text-zinc-900">
                          {complaint.title}
                        </td>
                        <td className="px-6 py-4">
                          <div className="max-w-xs">
                            <p className="text-zinc-900">{complaint.description}</p>
                            {complaint.reply && (
                              <div className="mt-2 p-2 bg-zinc-100/50 rounded border border-zinc-300">
                                <p className="text-xs text-zinc-400 font-medium uppercase tracking-wider mb-1">Admin Reply:</p>
                                <p className="text-sm text-green-400 italic">{complaint.reply}</p>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {new Date(complaint.timestamp).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            complaint.status === 'resolved' 
                              ? 'bg-green-500/10 text-green-500' 
                              : 'bg-yellow-500/10 text-yellow-500'
                          }`}>
                            {complaint.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex flex-col items-end space-y-2">
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                onClick={() => setSelectedComplaint(complaint)}
                                className="p-2 bg-zinc-100 text-zinc-400 rounded-lg hover:text-zinc-900 transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setReplyingTo(replyingTo === complaint.id ? null : complaint.id);
                                  setReplyText(complaint.reply || '');
                                }}
                                className={`p-2 rounded-lg transition-colors ${
                                  replyingTo === complaint.id 
                                    ? 'bg-zinc-700 text-white' 
                                    : 'bg-zinc-100 text-zinc-400 hover:text-zinc-900'
                                }`}
                                title="Reply"
                              >
                                <MessageSquare className="w-4 h-4" />
                              </button>
                              {complaint.status === 'pending' && (
                                <button
                                  onClick={async () => {
                                    try {
                                      await updateComplaintStatus(complaint.id, 'resolved');
                                    } catch (err) {
                                      console.error('Error resolving complaint:', err);
                                    }
                                  }}
                                  className="p-2 bg-green-500/10 text-green-500 rounded-lg hover:bg-green-500/20 transition-colors"
                                  title="Mark as Resolved"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={async () => {
                                  if (window.confirm('Are you sure you want to delete this complaint?')) {
                                    try {
                                      await deleteComplaint(complaint.id);
                                    } catch (err) {
                                      console.error('Error deleting complaint:', err);
                                    }
                                  }
                                }}
                                className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition-colors"
                                title="Delete Complaint"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            
                            {replyingTo === complaint.id && (
                              <div className="w-64 space-y-2 animate-in slide-in-from-top-2 duration-200">
                                <textarea
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  placeholder="Type your reply..."
                                  className="w-full p-2 bg-zinc-100 border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:ring-1 focus:ring-green-500 min-h-[80px]"
                                />
                                <div className="flex justify-end space-x-2">
                                  <button
                                    onClick={() => setReplyingTo(null)}
                                    className="px-3 py-1 text-xs text-zinc-400 hover:text-zinc-900 transition-colors"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (!replyText.trim()) return;
                                      setIsSubmittingReply(true);
                                      try {
                                        await updateComplaintReply(complaint.id, replyText);
                                        setReplyingTo(null);
                                        setReplyText('');
                                      } catch (err) {
                                        console.error('Error submitting reply:', err);
                                      } finally {
                                        setIsSubmittingReply(false);
                                      }
                                    }}
                                    disabled={isSubmittingReply || !replyText.trim()}
                                    className="px-3 py-1 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center space-x-1"
                                  >
                                    {isSubmittingReply && <Loader2 className="w-3 h-3 animate-spin" />}
                                    <span>Send Reply</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Wallet Modal */}
      {showWalletModal && selectedUserForWallet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-zinc-200 rounded-3xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-zinc-900">Manage Wallet</h3>
                  <p className="text-xs text-zinc-500">{selectedUserForWallet.name || 'User'}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowWalletModal(false)}
                className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Current Balance Display */}
              <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-100 flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-500">Current Balance</span>
                <span className="text-xl font-bold text-zinc-900">₹{(selectedUserForWallet.walletBalance || 0).toFixed(2)}</span>
              </div>

              {/* Transaction Type */}
              <div className="flex p-1 bg-zinc-100 rounded-xl">
                <button
                  onClick={() => setWalletType('credit')}
                  className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-sm font-bold transition-all ${
                    walletType === 'credit' ? 'bg-white text-green-600 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Credit</span>
                </button>
                <button
                  onClick={() => setWalletType('debit')}
                  className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-sm font-bold transition-all ${
                    walletType === 'debit' ? 'bg-white text-red-600 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'
                  }`}
                >
                  <Minus className="w-4 h-4" />
                  <span>Debit</span>
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Amount (₹)</label>
                  <input
                    type="number"
                    value={walletAmount}
                    onChange={(e) => setWalletAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-lg font-bold text-zinc-900 focus:outline-none focus:border-green-500 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Description</label>
                  <input
                    type="text"
                    value={walletDescription}
                    onChange={(e) => setWalletDescription(e.target.value)}
                    placeholder="e.g. Quiz Reward, Refund, etc."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:border-green-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="p-6 bg-zinc-50 flex space-x-3">
              <button
                onClick={() => setShowWalletModal(false)}
                className="flex-1 px-4 py-3 bg-white text-zinc-500 font-bold rounded-xl hover:bg-zinc-100 transition-colors border border-zinc-200"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateWallet}
                disabled={isUpdatingWallet || !walletAmount || parseFloat(walletAmount) <= 0}
                className={`flex-1 px-6 py-3 text-white font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center space-x-2 ${
                  walletType === 'credit' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
                }`}
              >
                {isUpdatingWallet ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{walletType === 'credit' ? 'Add Money' : 'Deduct Money'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Modal */}
      {showNotificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-zinc-200 rounded-3xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-zinc-900">
                {selectedUserForNotification ? `Notify ${selectedUserForNotification.name || 'User'}` : 'Global Notification'}
              </h3>
              <button 
                onClick={() => setShowNotificationModal(false)}
                className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 uppercase">Title</label>
                <input
                  type="text"
                  value={notificationTitle}
                  onChange={(e) => setNotificationTitle(e.target.value)}
                  placeholder="Notification Title"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400 uppercase">Message</label>
                <textarea
                  value={notificationMessage}
                  onChange={(e) => setNotificationMessage(e.target.value)}
                  placeholder="Enter your message here..."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm text-zinc-900 focus:outline-none focus:border-red-500 min-h-[120px]"
                />
              </div>
            </div>
            <div className="p-6 bg-zinc-50 flex space-x-3">
              <button
                onClick={() => setShowNotificationModal(false)}
                className="flex-1 px-4 py-3 bg-white text-zinc-400 font-medium rounded-xl hover:bg-zinc-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSendNotification}
                disabled={isSendingNotification || !notificationTitle.trim() || !notificationMessage.trim()}
                className="flex-1 px-6 py-3 bg-red-500 text-white font-medium rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
                style={{ backgroundColor: themeColor }}
              >
                {isSendingNotification ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Send Now</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Complaint Detail Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-zinc-200 rounded-3xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-zinc-900">
                Complaint Details
              </h3>
              <button 
                onClick={() => setSelectedComplaint(null)}
                className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">User Information</h4>
                  <div className="space-y-2">
                    <p className="text-sm text-zinc-500">Name: <span className="text-zinc-900 font-medium">{selectedComplaint.name}</span></p>
                    <p className="text-sm text-zinc-500">Mobile: <span className="text-zinc-900 font-medium">{selectedComplaint.mobile}</span></p>
                    {/* WhatsApp removed as per user request */}
                    <p className="text-sm text-zinc-500">Email: <span className="text-zinc-900 font-medium">{selectedComplaint.email || 'N/A'}</span></p>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Address Details</h4>
                  <div className="space-y-2">
                    <p className="text-sm text-zinc-500">Pincode: <span className="text-zinc-900 font-medium">{selectedComplaint.pincode}</span></p>
                    <p className="text-sm text-zinc-500">Village/Area: <span className="text-zinc-900 font-medium">{selectedComplaint.village || selectedComplaint.area}</span></p>
                    <p className="text-sm text-zinc-500">District: <span className="text-zinc-900 font-medium">{selectedComplaint.district}</span></p>
                    <p className="text-sm text-zinc-500">State: <span className="text-zinc-900 font-medium">{selectedComplaint.state}</span></p>
                    <p className="text-sm text-zinc-500">Country: <span className="text-zinc-900 font-medium">{selectedComplaint.country}</span></p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-zinc-100">
                <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Complaint Content</h4>
                <div className="space-y-2">
                  <p className="text-sm text-zinc-500">Subject: <span className="text-zinc-900 font-medium">{selectedComplaint.title}</span></p>
                  <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                    <p className="text-sm text-zinc-900 whitespace-pre-wrap">{selectedComplaint.description}</p>
                  </div>
                </div>
              </div>

              {selectedComplaint.latitude && selectedComplaint.longitude && (
                <div className="space-y-4 pt-4 border-t border-zinc-100">
                  <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Location Data</h4>
                  <div className="flex items-center space-x-4">
                    <p className="text-sm text-zinc-500">Lat: <span className="text-zinc-900 font-medium">{selectedComplaint.latitude}</span></p>
                    <p className="text-sm text-zinc-500">Long: <span className="text-zinc-900 font-medium">{selectedComplaint.longitude}</span></p>
                    <a 
                      href={`https://www.google.com/maps?q=${selectedComplaint.latitude},${selectedComplaint.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-red-500 hover:underline"
                    >
                      View on Google Maps
                    </a>
                  </div>
                </div>
              )}

              {selectedComplaint.reply && (
                <div className="space-y-4 pt-4 border-t border-zinc-100">
                  <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Admin Response</h4>
                  <div className="p-4 bg-green-50 rounded-2xl border border-green-100">
                    <p className="text-sm text-green-800 italic">{selectedComplaint.reply}</p>
                    <p className="text-[10px] text-green-600 mt-2">Replied on: {new Date(selectedComplaint.replyTimestamp || selectedComplaint.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="p-6 bg-zinc-50 flex space-x-3">
              <button
                onClick={() => setSelectedComplaint(null)}
                className="w-full px-4 py-3 bg-white text-zinc-900 font-bold rounded-xl border border-zinc-200 hover:bg-zinc-100 transition-colors"
              >
                Close
              </button>
              {selectedComplaint.status === 'pending' && (
                <button
                  onClick={async () => {
                    try {
                      await updateComplaintStatus(selectedComplaint.id, 'resolved');
                      setSelectedComplaint(null);
                    } catch (err) {
                      console.error('Error resolving complaint:', err);
                    }
                  }}
                  className="w-full px-4 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-colors"
                >
                  Mark as Resolved
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
