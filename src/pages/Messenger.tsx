import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, query, where, onSnapshot, orderBy, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Send, ArrowLeft, MessageSquare, Loader2, Phone, MessageCircle } from 'lucide-react';
import { getSetting } from '../lib/db';
import { translations, Language } from '../lib/translations';

export default function Messenger() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [lang, setLang] = useState<Language>('en');
  const [adminMobile, setAdminMobile] = useState('8379975036');
  const scrollRef = useRef<HTMLDivElement>(null);

  const t = translations[lang];

  useEffect(() => {
    const loadSettings = async () => {
      const userColor = await getSetting('userThemeColor');
      const adminColor = await getSetting('themeColor');
      setThemeColor(userColor || adminColor || '#ef4444');
      
      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);

      const storedAdminMobile = await getSetting('adminMobile');
      if (storedAdminMobile) setAdminMobile(storedAdminMobile);
    };
    loadSettings();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'messages'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data({ serverTimestamps: 'estimate' })
      }));
      setMessages(msgs);
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });

    return () => unsubscribe();
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !auth.currentUser || sending) return;

    const text = newMessage;
    setNewMessage('');
    
    try {
      const userProfileStr = localStorage.getItem('user_profile');
      const profile = userProfileStr ? JSON.parse(userProfileStr) : {};

      await addDoc(collection(db, 'messages'), {
        userId: auth.currentUser.uid,
        userName: profile.name || 'Guest User',
        userMobile: profile.mobile || '',
        text,
        sender: 'user',
        timestamp: serverTimestamp(),
        read: false
      });
    } catch (err) {
      console.error('Error sending message:', err);
      setNewMessage(text);
      alert('Failed to send message. Please try again.');
    }
  };

  const handleSendSMS = () => {
    window.location.href = `sms:${adminMobile}?body=Hello Admin, I have a message for you.`;
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col pb-20">
      {/* Header */}
      <div className="bg-white border-b border-zinc-200 p-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => navigate(-1)}
              className="p-2 bg-zinc-100 rounded-xl text-zinc-500 hover:text-zinc-900 transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">Messenger</h1>
              <p className="text-xs text-zinc-500">Chat with Admin</p>
            </div>
          </div>
          <button 
            onClick={handleSendSMS}
            className="p-2 bg-zinc-100 rounded-xl text-zinc-500 hover:text-zinc-900 transition-colors flex items-center space-x-2"
            title="Send SMS"
          >
            <MessageCircle className="w-5 h-5" />
            <span className="text-xs font-bold">SMS</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-md mx-auto w-full">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-zinc-300 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-50">
            <div className="w-16 h-16 bg-zinc-200 rounded-full flex items-center justify-center">
              <MessageSquare className="w-8 h-8 text-zinc-400" />
            </div>
            <div>
              <p className="font-medium text-zinc-900">No messages yet</p>
              <p className="text-sm text-zinc-500">Start a conversation with our admin.</p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div 
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[80%] p-3 rounded-2xl shadow-sm ${
                  msg.sender === 'user' 
                    ? 'bg-zinc-900 text-white rounded-tr-none' 
                    : 'bg-white text-zinc-900 rounded-tl-none border border-zinc-100'
                }`}
                style={msg.sender === 'user' ? { backgroundColor: themeColor } : {}}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                <p className={`text-[10px] mt-1 opacity-50 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                  {msg.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-zinc-200 p-4 fixed bottom-20 left-0 right-0 z-10">
        <form 
          onSubmit={handleSendMessage}
          className="max-w-md mx-auto flex items-center space-x-2"
        >
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 bg-zinc-100 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-zinc-900 transition-all"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="p-3 bg-zinc-900 text-white rounded-xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: themeColor }}
          >
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </form>
      </div>
    </div>
  );
}
