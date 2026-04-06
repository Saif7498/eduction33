import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Timer, CheckCircle2, XCircle, AlertCircle, ArrowRight, Trophy, HelpCircle, ChevronRight, Clock, Camera, Loader2, RefreshCw } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, getDocs, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { getSetting } from '../lib/db';
import { GoogleGenAI, Type } from "@google/genai";
import { translations, Language } from '../lib/translations';

interface Question {
  id: string;
  question: string;
  options: string[];
  correctOption: number;
  timer: number; // in seconds
}

interface QuizResult {
  userId: string;
  score: number;
  totalQuestions: number;
  timestamp: any;
  answers: { questionId: string; selectedOption: number; isCorrect: boolean }[];
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export default function Quiz() {
  const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
        tenantId: auth.currentUser?.tenantId,
        providerInfo: auth.currentUser?.providerData.map(provider => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL
        })) || []
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    // Don't throw here to avoid crashing the whole app, but log it
  };

  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isQuizStarted, setIsQuizStarted] = useState(false);
  const [isQuizFinished, setIsQuizFinished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [userAnswers, setUserAnswers] = useState<{ questionId: string; selectedOption: number; isCorrect: boolean }[]>([]);
  const [isProfileComplete, setIsProfileComplete] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [enableAIQuizCamera, setEnableAIQuizCamera] = useState(true);
  const [isGeneratingAIQuiz, setIsGeneratingAIQuiz] = useState(false);
  const [showBankForm, setShowBankForm] = useState(false);
  const [bankDetails, setBankDetails] = useState({
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountHolderName: ''
  });
  const [isVerifyingBank, setIsVerifyingBank] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [minPayout, setMinPayout] = useState(2);
  const [quizType, setQuizType] = useState<'admin' | 'ai' | null>(null);
  const [selectedState, setSelectedState] = useState('');
  const [selectedBoard, setSelectedBoard] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedChapter, setSelectedChapter] = useState('');
  const [availableQuizzes, setAvailableQuizzes] = useState<any[]>([]);
  const [showQuizSelector, setShowQuizSelector] = useState(true);
  const [rewardPerQuestion, setRewardPerQuestion] = useState(0.1);

  const [lang, setLang] = useState<Language>('en');
  const t = translations[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const states = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 
    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Ladakh',
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 
    'Delhi', 'Jammu & Kashmir', 'Lakshadweep', 'Puducherry'
  ];
  const boards = ['State Board', 'CBSE', 'ICSE', 'NEET', 'JEE', 'CUET', 'SSC', 'UPSC'];
  const classes = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th', 'Graduate', 'Post Graduate'];
  const subjects = ['Mathematics', 'Science', 'English', 'Social Studies', 'Hindi', 'History', 'Geography', 'Physics', 'Chemistry', 'Biology', 'General Knowledge', 'Reasoning'];
  const streams = ['Science', 'Art', 'Commerce'];
  
  const streamSubjects: Record<string, string[]> = {
    'Science': ['Hindi', 'English', 'Biology', 'Chemistry', 'Urdu', 'Physics', 'Maithili', 'Sanskrit'],
    'Art': ['Hindi', 'English', 'History', 'Political Science', 'Geography', 'Economics', 'Sociology', 'Psychology', 'Philosophy', 'Home Science', 'Maithili', 'Urdu', 'Sanskrit'],
    'Commerce': ['Hindi', 'English', 'Accountancy', 'Business Studies', 'Economics', 'Entrepreneurship', 'Maithili', 'Urdu', 'Sanskrit']
  };

  const getSubjects = () => {
    if ((selectedClass === '11th' || selectedClass === '12th') && selectedStream) {
      return streamSubjects[selectedStream] || subjects;
    }
    return subjects;
  };

  useEffect(() => {
    const fetchAvailableQuizzes = async () => {
      const q = query(collection(db, 'quizzes'), where('type', '==', 'admin'));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAvailableQuizzes(list);
    };
    fetchAvailableQuizzes();
  }, []);

  const handleStartAdminQuiz = (quiz: any) => {
    setQuestions(quiz.questions);
    setQuizType('admin');
    setRewardPerQuestion(0.1);
    setShowQuizSelector(false);
    setIsQuizStarted(true);
    setCurrentQuestionIndex(0);
    setScore(0);
    setUserAnswers([]);
    setTimeLeft(quiz.questions[0].timer || 30);
  };

  const generateAIQuiz = async () => {
    const isCompetition = ['NEET', 'JEE', 'CUET', 'SSC', 'UPSC'].includes(selectedBoard);
    
    if (!selectedBoard || !selectedClass || !selectedSubject) {
      alert('Please select Board, Class and Subject');
      return;
    }
    
    if (selectedBoard === 'State Board' && !selectedState) {
      alert('Please select a State');
      return;
    }

    if ((selectedClass === '11th' || selectedClass === '12th') && !selectedStream && !isCompetition) {
      alert('Please select a stream');
      return;
    }

    setIsGeneratingAIQuiz(true);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("API Key missing. Please configure GEMINI_API_KEY in environment variables.");

      const ai = new GoogleGenAI({ apiKey });
      const streamInfo = selectedStream ? `Stream: ${selectedStream}, ` : '';
      const stateInfo = selectedState ? `in ${selectedState} state, ` : '';
      const prompt = `Generate 10 multiple-choice questions for ${selectedBoard} ${stateInfo} ${selectedClass} level ${streamInfo}Subject: ${selectedSubject} ${selectedChapter ? `Chapter: ${selectedChapter}` : ''}. 
      The questions must be accurate, relevant to the selected board/exam, and challenging.
      Return the response as a JSON array of objects with the following structure:
      {
        "question": "The question text",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctOption": 0, // index of the correct option (0-3)
        "timer": 30 // seconds for this question
      }
      Ensure the questions are in ${lang === 'hi' ? 'Hindi' : lang === 'ar' ? 'Arabic' : lang === 'ur' ? 'Urdu' : 'English'}.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctOption: { type: Type.INTEGER },
                timer: { type: Type.INTEGER }
              },
              required: ["question", "options", "correctOption", "timer"]
            }
          }
        }
      });

      if (response.text) {
        const aiQuestions = JSON.parse(response.text).map((q: any, index: number) => ({
          id: `ai-${Date.now()}-${index}`,
          ...q
        }));
        setQuestions(aiQuestions);
        setQuizType('ai');
        setRewardPerQuestion(0.3);
        setShowQuizSelector(false);
        setIsQuizStarted(true);
        setCurrentQuestionIndex(0);
        setScore(0);
        setUserAnswers([]);
        setTimeLeft(aiQuestions[0].timer);
      }
    } catch (error: any) {
      console.error("AI Quiz error:", error);
      handleFirestoreError(error, OperationType.GET, 'ai_quiz_generation');
      alert("Failed to generate AI quiz: " + (error.message || "Unknown error"));
    } finally {
      setIsGeneratingAIQuiz(false);
    }
  };

  useEffect(() => {
    const checkProfile = async () => {
      if (auth.currentUser) {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUserProfile(data);
          if (data.isProfileComplete) {
            setIsProfileComplete(true);
            setBankDetails({
              bankName: data.bankName || '',
              accountNumber: data.accountNumber || '',
              ifscCode: data.ifscCode || '',
              accountHolderName: data.accountHolderName || ''
            });
          } else {
            setIsProfileComplete(false);
          }
        }
      }
    };
    checkProfile();
    window.addEventListener('profile_updated', checkProfile);

    const loadSettings = async () => {
      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);

      const color = await getSetting('themeColor');
      if (color) setThemeColor(color);
      const quizCamera = await getSetting('enableAIQuizCamera');
      if (quizCamera !== undefined) setEnableAIQuizCamera(quizCamera);
      const payout = await getSetting('minPayout');
      if (payout) setMinPayout(Number(payout));
    };
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);

    const q = query(collection(db, 'quizzes'));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const quizList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Question));
      setQuestions(quizList);
      
      if (auth.currentUser && quizList.length > 0) {
        const quizSignature = quizList.map(q => q.id).sort().join(',');
        const subQ = query(
          collection(db, 'quiz_submissions'),
          where('userId', '==', auth.currentUser.uid),
          where('quizSignature', '==', quizSignature)
        );
        const subSnap = await getDocs(subQ);
        if (!subSnap.empty) {
          setHasSubmitted(true);
          setIsQuizStarted(true);
          setIsQuizFinished(true);
          // Calculate score from submission
          const subData = subSnap.docs[0].data();
          setScore(subData.correctAnswers);
        }
      }
      
      setLoading(false);
    });

    return () => {
      unsubscribe();
      window.removeEventListener('profile_updated', checkProfile);
      window.removeEventListener('settings_updated', loadSettings);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isQuizStarted && !isQuizFinished && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleNextQuestion();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isQuizStarted, isQuizFinished, currentQuestionIndex, timeLeft]);

  const startQuiz = () => {
    if (!isProfileComplete) {
      navigate('/profile');
      return;
    }
    if (questions.length === 0) return;
    setIsQuizStarted(true);
    setCurrentQuestionIndex(0);
    setScore(0);
    setUserAnswers([]);
    setTimeLeft(questions[0].timer);
  };

  const handleOptionSelect = (index: number) => {
    if (isQuizFinished) return;
    setSelectedOption(index);
  };

  const handleConfirmAndNext = () => {
    if (selectedOption === null) return;
    
    const currentQuestion = questions[currentQuestionIndex];
    const isCorrect = selectedOption === currentQuestion.correctOption;
    
    if (isCorrect) setScore(prev => prev + 1);
    
    setUserAnswers(prev => [...prev, {
      questionId: currentQuestion.id,
      selectedOption: selectedOption,
      isCorrect
    }]);

    handleNextQuestion();
  };

  const handleNextQuestion = () => {
    if (selectedOption === null) {
      // If no option was selected and timer ran out
      setUserAnswers(prev => [...prev, {
        questionId: questions[currentQuestionIndex].id,
        selectedOption: -1,
        isCorrect: false
      }]);
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedOption(null);
      setTimeLeft(questions[currentQuestionIndex + 1].timer);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setIsQuizFinished(true);
    // Automatically show bank form if score > 0
    if (score > 0) {
      setShowBankForm(true);
    }
    
    // Auto-calculate reward
    const earnings = quizType === 'ai' ? score * 0.3 : (score === questions.length ? 0.1 : 0);
    // The user said: "Ai quiz ... 1 question correct honag 0.3 rupya agar mere kiye gaye questions ko vah sabhi correct karta hai to use 0.1 rupya mile"
    // So for admin quiz, they only get 0.1 if ALL are correct.
  };

  const handleVerifyBank = async () => {
    if (!bankDetails.ifscCode) return;
    setIsVerifyingBank(true);
    try {
      const response = await fetch(`https://ifsc.razorpay.com/${bankDetails.ifscCode}`);
      if (response.ok) {
        const data = await response.json();
        setBankDetails(prev => ({ ...prev, bankName: data.BANK }));
      } else {
        alert("Invalid IFSC Code");
      }
    } catch (error) {
      console.error("IFSC fetch error:", error);
    } finally {
      setIsVerifyingBank(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!auth.currentUser || !userProfile) return;
    
    if (!bankDetails.bankName || !bankDetails.accountNumber || !bankDetails.ifscCode || !bankDetails.accountHolderName) {
      alert("Please fill all bank details");
      return;
    }

    setIsSubmitting(true);
    try {
      const quizSignature = questions.map(q => q.id).sort().join(',');
      
      // Check if already submitted
      const q = query(
        collection(db, 'quiz_submissions'),
        where('userId', '==', auth.currentUser.uid),
        where('quizSignature', '==', quizSignature)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        alert("You have already submitted this quiz. Please wait for a new quiz to be added.");
        setIsSubmitting(false);
        return;
      }

      const wrongAnswers = questions.length - score;
      let earnings = 0;
      
      if (quizType === 'ai') {
        earnings = score * 0.3;
      } else {
        // Admin quiz: ₹0.1 per correct answer if they miss at most 3 questions (for a 30-question quiz context)
        // We'll use a 10% tolerance or max 3 wrong answers
        if (wrongAnswers <= 3 || score >= questions.length * 0.9) {
          earnings = score * 0.1;
        } else {
          earnings = 0;
        }
      }
      
      await addDoc(collection(db, 'quiz_submissions'), {
        userId: auth.currentUser.uid,
        userName: userProfile.name,
        userMobile: userProfile.mobile,
        userWhatsapp: userProfile.whatsapp || '',
        score: (score / questions.length) * 100,
        totalQuestions: questions.length,
        correctAnswers: score,
        wrongAnswers: questions.length - score,
        earnings: earnings,
        rewardAmount: earnings,
        quizType: quizType,
        bankName: bankDetails.bankName,
        accountNumber: bankDetails.accountNumber,
        ifscCode: bankDetails.ifscCode,
        accountHolderName: bankDetails.accountHolderName,
        timestamp: Date.now(),
        status: 'pending',
        quizSignature: quizSignature
      });

      // Update user profile with quiz stats and wallet balance
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data();
        const currentScore = userData.quizScore || 0;
        const currentTotal = userData.quizTotal || 0;
        const currentBalance = userData.walletBalance || 0;
        
        await updateDoc(userRef, {
          quizScore: currentScore + score,
          quizTotal: currentTotal + questions.length,
          walletBalance: currentBalance + earnings,
          updatedAt: new Date().toISOString()
        });

        // Add wallet transaction record
        if (earnings > 0) {
          await addDoc(collection(db, 'wallet_transactions'), {
            id: Math.random().toString(36).substr(2, 9),
            userId: auth.currentUser.uid,
            amount: earnings,
            type: 'credit',
            description: `Quiz Reward (${score} correct)`,
            timestamp: Date.now()
          });
        }
      }

      // Also update user's bank details in their profile if they were empty
      if (!userProfile.bankName) {
        await setDoc(doc(db, 'users', auth.currentUser.uid), {
          bankName: bankDetails.bankName,
          accountNumber: bankDetails.accountNumber,
          ifscCode: bankDetails.ifscCode,
          accountHolderName: bankDetails.accountHolderName
        }, { merge: true });
      }

      setHasSubmitted(true);
      setShowBankForm(false);
    } catch (error) {
      console.error("Error submitting quiz:", error);
      alert("Failed to submit quiz. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCameraQuiz = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;

    setIsGeneratingAIQuiz(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          
          const apiKey = process.env.GEMINI_API_KEY;
          if (!apiKey) {
            throw new Error("API Key is missing. Please configure GEMINI_API_KEY in Netlify environment variables.");
          }

          const ai = new GoogleGenAI({ apiKey });
          const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [
              {
                parts: [
                  { text: "Analyze this image and generate a quiz with 5 multiple choice questions based on the content. The output must be a JSON array of objects with 'question', 'options' (array of 4 strings), 'correctOption' (index 0-3), and 'timer' (number of seconds, e.g., 30). Ensure the questions are educational and relevant to the image." },
                  { inlineData: { data: base64Data, mimeType: file.type } }
                ]
              }
            ],
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctOption: { type: Type.INTEGER },
                    timer: { type: Type.INTEGER }
                  },
                  required: ["question", "options", "correctOption", "timer"]
                }
              }
            }
          });

          if (response.text) {
            const aiQuestions = JSON.parse(response.text).map((q: any, index: number) => ({
              id: `ai-${Date.now()}-${index}`,
              ...q
            }));
            setQuestions(aiQuestions);
            setIsQuizStarted(true);
            setCurrentQuestionIndex(0);
            setScore(0);
            setUserAnswers([]);
            setTimeLeft(aiQuestions[0].timer);
          }
        } catch (error: any) {
          console.error("Error generating AI quiz:", error);
          alert(error.message || "Failed to generate quiz from image. Please try again.");
        } finally {
          setIsGeneratingAIQuiz(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error reading file:", error);
      setIsGeneratingAIQuiz(false);
      alert("Failed to read image file.");
    }
  };

  if (showQuizSelector && !isQuizStarted) {
    if (isGeneratingAIQuiz) {
      return (
        <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 space-y-4">
          <div className="w-16 h-16 border-4 border-zinc-200 border-t-red-500 rounded-full animate-spin" style={{ borderTopColor: themeColor }}></div>
          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold text-zinc-900">Generating AI Quiz...</h2>
            <p className="text-zinc-500 text-sm max-w-xs">Please wait while our AI analyzes your image and creates a custom challenge for you. This usually takes a few seconds.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-zinc-50 p-6 flex flex-col items-center justify-center space-y-8">
        <div className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-xl mb-4" style={{ backgroundColor: themeColor }}>
          <HelpCircle className="w-12 h-12 text-white" />
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-zinc-900">{t.quizChallenge || 'Quiz Challenge'}</h1>
          <p className="text-zinc-500">{t.rewardInfo || 'Earn rewards by answering correctly!'}</p>
        </div>

        <div className="w-full max-w-md space-y-6">
          {/* AI Quiz Selector */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-200 space-y-4">
            <h2 className="text-lg font-bold text-zinc-900 flex items-center space-x-2">
              <RefreshCw className="w-5 h-5 text-red-500" />
              <span>{t.aiQuiz || 'AI Quiz'} (₹0.3/correct)</span>
            </h2>
            <div className="grid grid-cols-1 gap-3">
              <select 
                value={selectedBoard} 
                onChange={(e) => {
                  const board = e.target.value;
                  setSelectedBoard(board);
                  setSelectedState('');
                  if (['NEET', 'JEE', 'CUET', 'SSC', 'UPSC'].includes(board)) {
                    setSelectedClass(board); // Auto set class for competition
                    setSelectedStream('');
                  } else {
                    setSelectedClass('');
                  }
                }}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
              >
                <option value="">{t.selectBoard || 'Select Board/Exam'}</option>
                {boards.map(b => <option key={b} value={b}>{b}</option>)}
              </select>

              { (selectedBoard === 'State Board' || selectedBoard === 'NEET') && (
                <select 
                  value={selectedState} 
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="">{t.selectState || 'Select State'}</option>
                  {states.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              )}

              {!['NEET', 'JEE', 'CUET', 'SSC', 'UPSC'].includes(selectedBoard) && (
                <select 
                  value={selectedClass} 
                  onChange={(e) => {
                    setSelectedClass(e.target.value);
                    setSelectedStream('');
                    setSelectedSubject('');
                  }}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="">{t.selectClass || 'Select Class/Level'}</option>
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              )}

              {(selectedClass === '11th' || selectedClass === '12th') && !['NEET', 'JEE', 'CUET', 'SSC', 'UPSC'].includes(selectedBoard) && (
                <select 
                  value={selectedStream} 
                  onChange={(e) => {
                    setSelectedStream(e.target.value);
                    setSelectedSubject('');
                  }}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm"
                >
                  <option value="">Select Stream</option>
                  {streams.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              )}

              <select 
                value={selectedSubject} 
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm"
              >
                <option value="">{t.selectSubject || 'Select Subject'}</option>
                {getSubjects().map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <input 
                type="text"
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value)}
                placeholder={t.selectChapter || 'Select Chapter (Optional)'}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm"
              />
              <button
                onClick={generateAIQuiz}
                disabled={isGeneratingAIQuiz || !selectedBoard || !selectedClass || !selectedSubject || (selectedBoard === 'State Board' && !selectedState)}
                className="w-full py-4 rounded-2xl text-white font-bold shadow-lg hover:opacity-90 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                style={{ backgroundColor: themeColor }}
              >
                {isGeneratingAIQuiz ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{t.generating || 'Generating...'}</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-5 h-5" />
                    <span>{t.generateQuiz || 'Generate AI Quiz'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Admin Quizzes */}
          {availableQuizzes.length > 0 && (
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-200 space-y-4">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center space-x-2">
                <Trophy className="w-5 h-5 text-yellow-500" />
                <span>{t.adminQuiz || 'Admin Quizzes'} (₹0.1/all correct)</span>
              </h2>
              <div className="space-y-3">
                {availableQuizzes.map(quiz => (
                  <button
                    key={quiz.id}
                    onClick={() => handleStartAdminQuiz(quiz)}
                    className="w-full p-4 bg-zinc-50 rounded-2xl border border-zinc-200 text-left hover:border-red-500 transition-all group"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-bold text-zinc-900">{quiz.title}</p>
                        <p className="text-xs text-zinc-500">{quiz.questions.length} Questions • {quiz.class}</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-zinc-300 group-hover:text-red-500 transition-colors" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2" style={{ borderColor: themeColor }}></div>
      </div>
    );
  }

  if (!isQuizStarted) {
    return (
      <div className="min-h-screen bg-zinc-50 p-6 flex flex-col items-center justify-center space-y-8">
        <div className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-xl mb-4" style={{ backgroundColor: themeColor }}>
          <HelpCircle className="w-12 h-12 text-white" />
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-zinc-900">{t.quizChallenge || 'AI Quiz Challenge'}</h1>
          <p className="text-zinc-500">{t.rewardInfo || 'Answer objective questions correctly and earn money directly in your wallet!'}</p>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-sm border border-zinc-200 space-y-6">
          <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-2xl">
            <div className="flex items-center space-x-3">
              <HelpCircle className="w-5 h-5 text-zinc-400" />
              <span className="font-medium text-zinc-700">{t.totalQuestions || 'Total Questions'}</span>
            </div>
            <span className="font-bold text-zinc-900">{questions.length}</span>
          </div>

          {!isProfileComplete && (
            <div className="p-4 bg-red-50 rounded-2xl flex items-start space-x-3 border border-red-100">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{t.completeProfileToQuiz || 'Please complete your profile first to participate in the quiz.'}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4">
            <button
              onClick={startQuiz}
              className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-lg hover:opacity-90 transition-all flex items-center justify-center space-x-2"
              style={{ backgroundColor: themeColor }}
            >
              <span>{isProfileComplete ? (t.startQuiz || 'Start Standard Quiz') : (t.completeProfile || 'Complete Profile')}</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            {enableAIQuizCamera && (
              <>
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="environment" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleCameraQuiz}
                />
                <button
                  onClick={() => isProfileComplete ? fileInputRef.current?.click() : navigate('/profile')}
                  disabled={isGeneratingAIQuiz}
                  className="w-full py-4 rounded-2xl bg-zinc-900 text-white font-bold text-lg shadow-lg hover:bg-zinc-800 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {isGeneratingAIQuiz ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{t.submitting || 'Generating Quiz...'}</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-5 h-5" />
                      <span>{t.aiQuizCamera || 'AI Quiz from Camera'}</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isQuizFinished) {
    const earnings = score * 0.1;
    return (
      <div className="min-h-screen bg-zinc-50 p-6 flex flex-col items-center justify-center space-y-8">
        <div className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-xl mb-4" style={{ backgroundColor: themeColor }}>
          <Trophy className="w-12 h-12 text-white" />
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-zinc-900">{t.quizCompleted || 'Quiz Completed!'}</h1>
          <p className="text-zinc-500">{t.howYouPerformed || 'Here is how you performed'}</p>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-sm border border-zinc-200 text-center space-y-6">
          <div className="text-6xl font-black" style={{ color: themeColor }}>
            {Math.round((score / questions.length) * 100)}%
          </div>
          <div className="space-y-1">
            <div className="text-zinc-900 font-bold text-xl">
              {t.earnings || 'Earnings'}: ₹{earnings.toFixed(2)}
            </div>
            <div className="text-zinc-500 font-medium">
              {t.scoreInfo || 'You got {score} out of {total} questions correct'
                .replace('{score}', score.toString())
                .replace('{total}', questions.length.toString())}
            </div>
          </div>

          {showBankForm && !hasSubmitted ? (
            <div className="space-y-4 text-left border-t border-zinc-100 pt-6">
              <h3 className="font-bold text-zinc-900">{t.enterBankDetails || 'Enter Bank Details for Payout'}</h3>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase">{t.ifscCode || 'IFSC Code'}</label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={bankDetails.ifscCode}
                      onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value.toUpperCase() })}
                      placeholder="SBIN0001234"
                      className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                    />
                    <button
                      onClick={handleVerifyBank}
                      disabled={isVerifyingBank || !bankDetails.ifscCode}
                      className="px-4 py-2 bg-zinc-900 text-white text-xs font-bold rounded-xl disabled:opacity-50"
                    >
                      {isVerifyingBank ? <Loader2 className="w-4 h-4 animate-spin" /> : (t.verify || 'Verify')}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase">{t.bankName || 'Bank Name'}</label>
                  <input
                    type="text"
                    value={bankDetails.bankName}
                    readOnly
                    placeholder="Auto-filled after verification"
                    className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase">{t.accountNumber || 'Account Number'}</label>
                  <input
                    type="text"
                    value={bankDetails.accountNumber}
                    onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                    placeholder="1234567890"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase">{t.accountHolderName || 'Account Holder Name'}</label>
                  <input
                    type="text"
                    value={bankDetails.accountHolderName}
                    onChange={(e) => setBankDetails({ ...bankDetails, accountHolderName: e.target.value })}
                    placeholder="As per bank records"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>
                
                <button
                  onClick={handleSubmitQuiz}
                  disabled={isSubmitting || !bankDetails.bankName || !bankDetails.accountNumber || !bankDetails.accountHolderName}
                  className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-lg hover:opacity-90 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 mt-4"
                  style={{ backgroundColor: themeColor }}
                >
                  {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <span>{t.submitPayout || 'Submit for Payout'}</span>}
                </button>
              </div>
            </div>
          ) : hasSubmitted ? (
            <div className="p-4 bg-green-50 border border-green-200 rounded-2xl space-y-2">
              <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto" />
              <p className="text-green-600 font-bold">{t.submissionSuccess || 'Submission Successful!'}</p>
              <p className="text-green-600 text-xs">{t.submissionInfo || 'Your quiz results and bank details have been submitted. Payout will be processed by the administrator once you reach the minimum threshold of ₹{minPayout}.'.replace('{minPayout}', minPayout.toFixed(2))}</p>
            </div>
          ) : null}
          
          <button
            onClick={() => navigate('/')}
            className="w-full py-4 rounded-2xl text-zinc-500 font-bold text-lg hover:bg-zinc-50 transition-all"
          >
            {t.backToHome || 'Back to Home'}
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-zinc-200 p-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold" style={{ backgroundColor: themeColor }}>
              {currentQuestionIndex + 1}
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Question</div>
              <div className="text-sm font-bold text-zinc-900">{currentQuestionIndex + 1} of {questions.length}</div>
            </div>
          </div>
          
          <div className="flex items-center space-x-3 bg-zinc-50 px-4 py-2 rounded-xl border border-zinc-200">
            <Clock className={`w-5 h-5 ${timeLeft < 5 ? 'text-red-500 animate-pulse' : 'text-zinc-400'}`} />
            <span className={`font-mono font-bold text-lg ${timeLeft < 5 ? 'text-red-500' : 'text-zinc-900'}`}>
              {timeLeft}s
            </span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-zinc-100">
        <div 
          className="h-full transition-all duration-500" 
          style={{ 
            backgroundColor: themeColor,
            width: `${((currentQuestionIndex + 1) / questions.length) * 100}%`
          }}
        />
      </div>

      {/* Question Content */}
      <div className="flex-1 p-6 max-w-2xl mx-auto w-full space-y-8">
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-zinc-900 leading-tight">
            {currentQuestion.question}
          </h2>
        </div>

        <div className="space-y-3">
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedOption === index;
            const isCorrect = index === currentQuestion.correctOption;
            const showResult = selectedOption !== null;

            let bgColor = 'bg-white';
            let borderColor = 'border-zinc-200';
            let textColor = 'text-zinc-700';

            if (showResult) {
              if (isCorrect) {
                bgColor = 'bg-green-50';
                borderColor = 'border-green-500';
                textColor = 'text-green-700';
              } else if (isSelected) {
                bgColor = 'bg-red-50';
                borderColor = 'border-red-500';
                textColor = 'text-red-700';
              } else {
                bgColor = 'bg-zinc-50';
                borderColor = 'border-zinc-100';
                textColor = 'text-zinc-400';
              }
            } else {
              if (isSelected) {
                borderColor = themeColor;
                bgColor = 'bg-zinc-50';
              }
            }

            return (
              <button
                key={index}
                onClick={() => handleOptionSelect(index)}
                className={`w-full p-5 rounded-2xl border-2 text-left transition-all flex items-center justify-between group ${bgColor} ${borderColor} ${textColor}`}
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'border-red-500 bg-red-500' : 'border-zinc-300'}`}>
                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  <span className="font-medium text-lg">{option}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-4">
          <button
            onClick={handleConfirmAndNext}
            disabled={selectedOption === null}
            className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-lg hover:opacity-90 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            style={{ backgroundColor: themeColor }}
          >
            <span>{currentQuestionIndex === questions.length - 1 ? (t.finishQuiz || 'Finish Quiz') : (t.nextQuestion || 'Confirm & Next')}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
