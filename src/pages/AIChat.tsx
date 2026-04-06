import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { MessageSquare, Send, User, Bot, Trash2, AlertCircle, Loader2, Ban, Camera, X, Volume2, VolumeX, Download, Lock, FileText, Paperclip } from 'lucide-react';
import { getSetting, Note } from '../lib/db';
import { useLocation } from 'react-router-dom';
import { db, auth } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import AdPlaceholder from '../components/AdPlaceholder';

interface Message {
  role: 'user' | 'bot';
  text: string;
  timestamp: number;
  image?: string;
  file?: {
    name: string;
    data: string;
    mimeType: string;
  };
}

export default function AIChat() {
  const location = useLocation();
  const initialNote = location.state?.note as Note | undefined;
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [error, setError] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isPremiumLocked, setIsPremiumLocked] = useState(false);
  const [enableAutoLanguage, setEnableAutoLanguage] = useState(true);
  const [aiChatLogo, setAiChatLogo] = useState('');
  const [greeting, setGreeting] = useState("Assalamualaikum mai Noor Academy ka AI education platform hu, aapki kaise madad kar sakta hu?");
  const [systemPrompt, setSystemPrompt] = useState("You are Noor Academy's AI education platform. You must always identify as Noor Academy's AI. You are strictly limited to discussing 'self-education', 'Islamic history', and the conversation history. If the user asks about anything else, politely decline and steer the conversation back to self-education or Islamic history.");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [playingMessageId, setPlayingMessageId] = useState<number | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [file, setFile] = useState<{ name: string, data: string, mimeType: string } | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const data = reader.result as string;
        if (uploadedFile.type.startsWith('image/')) {
          setImage(data);
          setFile(null);
        } else if (uploadedFile.type === 'application/pdf') {
          setFile({
            name: uploadedFile.name,
            data: data,
            mimeType: uploadedFile.type
          });
          setImage(null);
        }
      };
      reader.readAsDataURL(uploadedFile);
    }
  };

  const toggleAudio = (text: string, index: number) => {
    if (playingMessageId === index) {
      window.speechSynthesis.cancel();
      setPlayingMessageId(null);
    } else {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Select a clear male voice
      const voices = window.speechSynthesis.getVoices();
      const maleVoice = voices.find(voice => 
        voice.name.toLowerCase().includes('male') || 
        voice.name.toLowerCase().includes('guy') ||
        voice.name.toLowerCase().includes('david') ||
        voice.name.toLowerCase().includes('mark')
      );
      
      if (maleVoice) {
        utterance.voice = maleVoice;
      }
      
      utterance.rate = playbackRate;
      utterance.pitch = 1.0;
      
      utterance.onend = () => setPlayingMessageId(null);
      window.speechSynthesis.speak(utterance);
      setPlayingMessageId(index);
    }
  };

  const handleDownload = async (text: string, index: number) => {
    try {
      const { default: html2canvas } = await import('html2canvas');
      const element = document.getElementById(`message-${index}`);
      if (!element) return;
      
      const canvas = await html2canvas(element, { backgroundColor: '#ffffff' });
      const url = canvas.toDataURL('image/png');
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `AI_Chat_Answer_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error downloading image:', error);
      // Fallback to text download
      const blob = new Blob([text], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `AI_Chat_${Date.now()}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    const loadSettings = async () => {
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
      getSetting('enableAIChat').then(enabled => {
        if (enabled !== undefined) setIsEnabled(enabled);
      });
      getSetting('enableAutoLanguage').then(enabled => {
        if (enabled !== undefined) setEnableAutoLanguage(enabled);
      });
      getSetting('appMode').then(async mode => {
        setIsPremiumLocked(false);
      });
      getSetting('aiChatLogo').then(logo => {
        if (logo) setAiChatLogo(logo);
      });
      
      let currentGreeting = "Assalamualaikum mai Noor Academy ka AI education platform hu, aapki kaise madad kar sakta hu?";
      getSetting('aiChatGreeting').then(val => {
        if (val) {
          setGreeting(val);
          currentGreeting = val;
        }
      });

      getSetting('aiChatSystemPrompt').then(val => {
        if (val) setSystemPrompt(val);
      });
    };
    
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);

    // Load chat history from session storage if any
    const savedChat = sessionStorage.getItem('ai_chat_history');
    if (savedChat) {
      setMessages(JSON.parse(savedChat));
    } else if (initialNote) {
      setTimeout(() => {
        setMessages([{
          role: 'bot',
          text: `${greeting}. I see you want to talk about your note: "${initialNote.title}". How can I help you with it?`,
          timestamp: Date.now()
        }]);
      }, 100);
    } else {
      setTimeout(() => {
        setMessages([{
          role: 'bot',
          text: greeting,
          timestamp: Date.now()
        }]);
      }, 100);
    }
    
    return () => window.removeEventListener('settings_updated', loadSettings);
  }, [initialNote]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    sessionStorage.setItem('ai_chat_history', JSON.stringify(messages));
  }, [messages]);

  const handleSend = async () => {
    if ((!input.trim() && !image && !file) || isLoading) return;
    if (!process.env.GEMINI_API_KEY) {
      setError('AI API key is missing. Please configure GEMINI_API_KEY in your deployment environment (e.g., Netlify).');
      return;
    }

    const userMessage: Message = {
      role: 'user',
      text: input.trim(),
      timestamp: Date.now(),
      image: image || undefined,
      file: file || undefined
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setImage(null);
    setFile(null);
    setIsLoading(true);
    setError('');

    if (!navigator.onLine) {
      setError('Aap ka internet band hai. AI Chat ke liye internet zaroori hai. Kripya apna network check karein.');
      setIsLoading(false);
      return;
    }

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("API Key is missing. Please configure GEMINI_API_KEY in Netlify environment variables.");
      }
      const ai = new GoogleGenAI({ apiKey });
      
      let rawContents = messages.map(m => {
        let parts: any[] = [{ text: m.text }];
        if (m.image) {
          const base64Data = m.image.split(',')[1];
          const mimeType = m.image.split(';')[0].split(':')[1];
          parts.push({ inlineData: { data: base64Data, mimeType } });
        }
        if (m.file) {
          const base64Data = m.file.data.split(',')[1];
          parts.push({ inlineData: { data: base64Data, mimeType: m.file.mimeType } });
        }
        return {
          role: m.role === 'user' ? 'user' : 'model',
          parts
        };
      });
      
      let newParts: any[] = [{ text: input.trim() }];
      if (image) {
        const base64Data = image.split(',')[1];
        const mimeType = image.split(';')[0].split(':')[1];
        newParts.push({ inlineData: { data: base64Data, mimeType } });
      }
      if (file) {
        const base64Data = file.data.split(',')[1];
        newParts.push({ inlineData: { data: base64Data, mimeType: file.mimeType } });
      }

      rawContents.push({
        role: 'user',
        parts: newParts
      });

      // AI API requires the first message to be from the user
      while (rawContents.length > 0 && rawContents[0].role === 'model') {
        rawContents.shift();
      }

      // Combine consecutive messages with the same role
      let contents: any[] = [];
      for (const msg of rawContents) {
        if (contents.length > 0 && contents[contents.length - 1].role === msg.role) {
          contents[contents.length - 1].parts.push(...msg.parts);
        } else {
          contents.push({ ...msg, parts: [...msg.parts] });
        }
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents as any,
        config: {
          systemInstruction: initialNote 
            ? `${systemPrompt} The user is currently focusing on a note titled "${initialNote.title}" with the following content: "${initialNote.content}". Help them with questions related to this note only if it relates to the allowed topics.${enableAutoLanguage ? "\n\nIMPORTANT: Detect the language of the user's message and respond in that SAME language." : ""}`
            : `${systemPrompt}${enableAutoLanguage ? "\n\nIMPORTANT: Detect the language of the user's message and respond in that SAME language." : ""}`
        }
      });

      const botMessage: Message = {
        role: 'bot',
        text: response.text || "I'm sorry, I couldn't generate a response.",
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      console.error('AI Chat Error:', err);
      setError('Failed to get a response from AI. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'bot',
      text: greeting,
      timestamp: Date.now()
    }]);
    sessionStorage.removeItem('ai_chat_history');
  };

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mb-6 border border-red-100">
          <Ban className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Access Restricted</h1>
        <p className="text-zinc-500 max-w-xs">Your account has been blocked by the administrator. You cannot use AI features.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-white hover:bg-black text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (isPremiumLocked) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mb-6 border border-amber-100">
          <Lock className="w-10 h-10 text-amber-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Premium Feature</h1>
        <p className="text-zinc-500 max-w-xs">This feature is currently available for premium users only. Please contact the administrator.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-white hover:bg-black text-zinc-900 rounded-xl transition-colors"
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
          <MessageSquare className="w-10 h-10 text-zinc-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">AI Chat Disabled</h1>
        <p className="text-zinc-500 max-w-xs">This feature has been disabled by the administrator.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-white hover:bg-black text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col">
      {/* Header */}
      <div className="bg-white/80 border-b border-zinc-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-zinc-100 rounded-xl flex items-center justify-center overflow-hidden">
            {aiChatLogo ? (
              <img src={aiChatLogo} alt="AI Chat Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <Bot className="w-6 h-6" style={{ color: themeColor }} />
            )}
          </div>
          <div>
            <h1 className="text-lg font-bold text-zinc-900">Noor Academy AI</h1>
            <p className="text-xs text-zinc-500">Ask me anything</p>
          </div>
        </div>
        <button 
          onClick={clearChat}
          className="p-2 text-zinc-500 hover:text-red-500 transition-colors"
          title="Clear Chat"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-3xl mx-auto w-full">
        {messages.map((msg, i) => (
          <div key={i} id={`message-${i}`} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} items-end space-x-2`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-zinc-100 ml-2' : 'bg-white mr-2 border border-zinc-200 shadow-sm'}`}>
                {msg.role === 'user' ? <User className="w-4 h-4 text-zinc-500" /> : <Bot className="w-4 h-4" style={{ color: themeColor }} />}
              </div>
              <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-white text-zinc-900 rounded-br-none' 
                  : 'bg-white border border-zinc-200 text-zinc-800 rounded-bl-none'
              }`}>
                {msg.image && (
                  <img src={msg.image} alt="Uploaded" className="max-w-full h-auto rounded-lg mb-2" />
                )}
                {msg.file && (
                  <div className="flex items-center space-x-2 p-2 bg-zinc-50 rounded-lg mb-2 border border-zinc-100">
                    <FileText className="w-5 h-5 text-zinc-400" />
                    <span className="text-xs text-zinc-600 truncate max-w-[150px]">{msg.file.name}</span>
                  </div>
                )}
                <div className="whitespace-pre-wrap">{msg.text}</div>
                {msg.role === 'bot' && (
                  <div className="flex items-center space-x-3 mt-3 pt-3 border-t border-zinc-100">
                    <button 
                      onClick={() => toggleAudio(msg.text, i)}
                      className="flex items-center space-x-1 text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
                    >
                      {playingMessageId === i ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
                      <span>{playingMessageId === i ? 'Stop' : 'Listen'}</span>
                    </button>
                    <button 
                      onClick={() => handleDownload(msg.text, i)}
                      className="flex items-center space-x-1 text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download to Gallery</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-center space-x-2 bg-white border border-zinc-200 p-4 rounded-2xl rounded-bl-none shadow-sm">
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: themeColor }} />
              <span className="text-sm text-zinc-500">AI is thinking...</span>
            </div>
          </div>
        )}
        {error && (
          <div className="flex justify-center">
            <div className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl flex items-center space-x-2 text-sm shadow-sm">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
        <AdPlaceholder id="chat-bottom" slot="Chat Bottom" className="mt-4" />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-zinc-200 bg-white sticky bottom-0">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-medium text-zinc-500">Voice Speed:</span>
              <select 
                value={playbackRate} 
                onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                className="text-xs bg-zinc-100 border-none rounded-lg px-2 py-1 focus:ring-0"
              >
                {[1, 1.5, 1.75, 2, 2.2, 2.5, 2.75, 3].map(speed => (
                  <option key={speed} value={speed}>{speed}x</option>
                ))}
              </select>
            </div>
          </div>
          {image && (
            <div className="relative inline-block mb-2">
              <img src={image} alt="Upload preview" className="h-20 rounded-lg border border-zinc-200" />
              <button 
                onClick={() => setImage(null)}
                className="absolute -top-2 -right-2 p-1 bg-black text-white rounded-full hover:bg-zinc-800"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {file && (
            <div className="relative inline-flex items-center space-x-2 p-2 bg-zinc-50 rounded-lg mb-2 border border-zinc-200">
              <FileText className="w-5 h-5 text-zinc-400" />
              <span className="text-xs text-zinc-600">{file.name}</span>
              <button 
                onClick={() => setFile(null)}
                className="p-1 bg-zinc-200 text-zinc-600 rounded-full hover:bg-zinc-300"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type your message..."
                className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl px-6 py-4 pr-32 text-zinc-900 focus:outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200 transition-all"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
                <input 
                  type="file" 
                  accept="image/*,application/pdf" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <button 
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = "image/*";
                      fileInputRef.current.capture = "environment";
                      fileInputRef.current.click();
                    }
                  }}
                  className="p-3 text-zinc-500 hover:text-zinc-900 transition-colors"
                  title="Take Photo"
                >
                  <Camera className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = "image/*,application/pdf";
                      fileInputRef.current.removeAttribute("capture");
                      fileInputRef.current.click();
                    }
                  }}
                  className="p-3 text-zinc-500 hover:text-zinc-900 transition-colors"
                  title="Upload File or PDF"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <button
                  onClick={handleSend}
                  disabled={(!input.trim() && !image && !file) || isLoading}
                  className="p-3 rounded-xl transition-all disabled:opacity-50 shadow-sm"
                  style={{ backgroundColor: themeColor }}
                >
                  <Send className="w-5 h-5 text-zinc-900" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
