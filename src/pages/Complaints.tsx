import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getSetting, submitComplaint, Complaint } from '../lib/db';
import { MessageSquare, AlertCircle, CheckCircle2, FileText, Loader2, Shield, User, Phone, MapPin, Globe, Hash, MessageCircle, Navigation, Mic, MicOff } from 'lucide-react';
import { auth } from '../lib/firebase';
import { translations, Language } from '../lib/translations';

export default function Complaints() {
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [lang, setLang] = useState<Language>('en');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [pincode, setPincode] = useState('');
  const [village, setVillage] = useState('');
  const [area, setArea] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [myComplaints, setMyComplaints] = useState<Complaint[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isPincodeLoading, setIsPincodeLoading] = useState(false);
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [whatsappSameAsMobile, setWhatsappSameAsMobile] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  const t = translations[lang];

  useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      const recog = new SpeechRecognition();
      recog.continuous = true;
      recog.interimResults = true;
      recog.lang = lang === 'en' ? 'en-US' : lang === 'hi' ? 'hi-IN' : lang === 'ur' ? 'ur-PK' : 'ar-SA';
      
      recog.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setDescription(prev => prev + (prev ? ' ' : '') + finalTranscript);
        }
      };

      recog.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
      };

      recog.onend = () => {
        setIsRecording(false);
      };

      setRecognition(recog);
    }
  }, [lang]);

  const toggleRecording = () => {
    if (isRecording) {
      recognition?.stop();
      setIsRecording(false);
    } else {
      setDescription(''); // Optional: clear previous or just append
      recognition?.start();
      setIsRecording(true);
    }
  };

  useEffect(() => {
    const loadSettings = async () => {
      const userColor = await getSetting('userThemeColor');
      const adminColor = await getSetting('themeColor');
      const color = userColor || adminColor;
      if (color) setThemeColor(color);
      
      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);

      const userProfileStr = localStorage.getItem('user_profile');
      if (userProfileStr) {
        const profile = JSON.parse(userProfileStr);
        setName(profile.name || '');
        setMobile(profile.mobile || '');
        setWhatsapp(profile.whatsapp || '');
        setPincode(profile.pincode || '');
        setVillage(profile.village || profile.area || '');
        setArea(profile.area || '');
        setDistrict(profile.district || '');
        setState(profile.state || '');
        setCountry(profile.country || '');
      }
    };
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    window.addEventListener('lang_updated', loadSettings);

    // Set up real-time listener for user's complaints
    let unsubscribe: () => void;
    if (auth.currentUser) {
      setLoadingHistory(true);
      const q = query(collection(db, 'complaints'), where('userId', '==', auth.currentUser.uid));
      unsubscribe = onSnapshot(q, (snapshot) => {
        const history = snapshot.docs
          .map(doc => doc.data() as Complaint)
          .sort((a, b) => b.timestamp - a.timestamp);
        setMyComplaints(history);
        setLoadingHistory(false);
      }, (err) => {
        console.error('Error in complaint snapshot:', err);
        setLoadingHistory(false);
      });
    }

    return () => {
      if (unsubscribe) unsubscribe();
      window.removeEventListener('settings_updated', loadSettings);
      window.removeEventListener('lang_updated', loadSettings);
    };
  }, []);

  useEffect(() => {
    const fetchPincodeData = async () => {
      if (pincode.length === 6 && /^\d+$/.test(pincode)) {
        setIsPincodeLoading(true);
        setError('');
        try {
          const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
          const data = await response.json();
          if (data[0].Status === 'Success' && data[0].PostOffice && data[0].PostOffice.length > 0) {
            const postOffice = data[0].PostOffice[0];
            setVillage(postOffice.Name);
            setArea(postOffice.Name);
            setDistrict(postOffice.District);
            setState(postOffice.State);
            setCountry(postOffice.Country);
          } else {
            setError(t.invalidPincode);
          }
        } catch (err) {
          console.error('Pincode fetch error:', err);
          setError(t.pincodeFetchError);
        } finally {
          setIsPincodeLoading(false);
        }
      }
    };

    fetchPincodeData();
  }, [pincode, lang]);

  useEffect(() => {
    if (whatsappSameAsMobile) {
      setWhatsapp(mobile);
    }
  }, [whatsappSameAsMobile, mobile]);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setIsLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setIsLocationLoading(false);
      },
      (err) => {
        console.error('Location error:', err);
        setError(t.locationError);
        setIsLocationLoading(false);
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !name.trim() || !mobile.trim()) {
      setError(t.fillAllFields);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const generateId = () => {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
          return crypto.randomUUID();
        }
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      };

      const complaint: Complaint = {
        id: generateId(),
        userId: auth.currentUser?.uid || '',
        name: name.trim(),
        mobile: mobile.trim(),
        title: title.trim(),
        description: description.trim(),
        pincode: pincode.trim(),
        village: village.trim(),
        area: area.trim(),
        district: district.trim(),
        state: state.trim(),
        country: country.trim(),
        latitude,
        longitude,
        timestamp: Date.now(),
        status: 'pending'
      };

      await submitComplaint(complaint);
      setSuccess(true);
      setTitle('');
      setDescription('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit complaint. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const changeLang = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('app_lang', newLang);
    window.dispatchEvent(new Event('lang_updated'));
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Language Selector */}
        <div className="flex justify-center space-x-2">
          {(['en', 'hi', 'ur', 'ar'] as Language[]).map((l) => (
            <button
              key={l}
              onClick={() => changeLang(l)}
              className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${
                lang === l ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-500 border border-zinc-200'
              }`}
            >
              {l === 'en' ? 'English' : l === 'hi' ? 'हिंदी' : l === 'ur' ? 'اردو' : 'العربية'}
            </button>
          ))}
        </div>

        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto border border-zinc-200">
            <MessageSquare className="w-8 h-8 text-zinc-500" />
          </div>
          <h1 className="text-3xl font-bold">{t.submitComplaint}</h1>
          <p className="text-zinc-500">{t.complaintDescription}</p>
          <p className="text-zinc-500 text-sm">{t.complaintSubText}</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl p-6 space-y-6">
          {/* Messenger Link */}
          <div className="flex justify-center">
            <button
              onClick={() => window.location.href = '/messenger'}
              className="flex items-center space-x-2 px-6 py-3 bg-zinc-900 text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all shadow-lg"
            >
              <MessageCircle className="w-5 h-5" />
              <span>{t.messenger || 'Messenger'}</span>
            </button>
          </div>

          {/* Removed Call and WhatsApp Admin buttons as per user request */}

          {success ? (
            <div className="text-center space-y-4 py-8">
              <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900">{t.successTitle}</h3>
              <p className="text-zinc-500">{t.successText}</p>
              <button
                onClick={() => setSuccess(false)}
                className="mt-4 px-6 py-2 bg-zinc-100 text-zinc-900 rounded-xl hover:bg-zinc-200 transition-colors"
              >
                {t.submitAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-500">{error}</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500">{t.fullName}</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.fullName}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                      style={{ '--tw-ring-color': themeColor } as any}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500">{t.mobileNumber}</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder={t.mobileNumber}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                      style={{ '--tw-ring-color': themeColor } as any}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500">{t.pincode}</label>
                  <div className="relative">
                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder={t.pincode}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-12 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                      style={{ '--tw-ring-color': themeColor } as any}
                    />
                    {isPincodeLoading && (
                      <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500">{t.village}</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                    <input
                      type="text"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder={t.village}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                      style={{ '--tw-ring-color': themeColor } as any}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500">{t.district}</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder={t.district}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                    style={{ '--tw-ring-color': themeColor } as any}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500">{t.state}</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder={t.state}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                    style={{ '--tw-ring-color': themeColor } as any}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500">{t.country}</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder={t.country}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-12 pr-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                    style={{ '--tw-ring-color': themeColor } as any}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={detectLocation}
                disabled={isLocationLoading}
                className="w-full flex items-center justify-center space-x-2 py-3 border-2 border-dashed border-zinc-200 rounded-xl text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 transition-all"
              >
                {isLocationLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : latitude ? (
                  <>
                    <Navigation className="w-5 h-5 text-green-500" />
                    <span className="text-green-500 font-bold">{t.locationDetected}</span>
                  </>
                ) : (
                  <>
                    <Navigation className="w-5 h-5" />
                    <span>{t.detectLocation}</span>
                  </>
                )}
              </button>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500">{t.subject}</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.subjectPlaceholder}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all"
                  style={{ '--tw-ring-color': themeColor } as any}
                  maxLength={100}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-zinc-500">{t.description}</label>
                  {recognition && (
                    <button
                      type="button"
                      onClick={toggleRecording}
                      className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        isRecording 
                          ? 'bg-red-100 text-red-600 animate-pulse' 
                          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                      }`}
                    >
                      {isRecording ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                      <span>{isRecording ? 'Stop Recording' : 'Voice Message'}</span>
                    </button>
                  )}
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.descriptionPlaceholder}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 transition-all min-h-[150px] resize-y"
                  style={{ '--tw-ring-color': themeColor } as any}
                  maxLength={2000}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl font-bold text-zinc-900 transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                style={{ backgroundColor: themeColor }}
              >
                {loading ? t.submitting : t.submitBtn}
              </button>
            </form>
          )}
        </div>

        <div className="mt-12 space-y-6">
          <h2 className="text-2xl font-bold flex items-center space-x-2">
            <FileText className="w-6 h-6 text-zinc-500" />
            <span>{t.myComplaints}</span>
          </h2>
          
          {loadingHistory ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
            </div>
          ) : myComplaints.length === 0 ? (
            <div className="bg-white/50 border border-zinc-200 rounded-3xl p-8 text-center">
              <p className="text-zinc-500 italic">{t.noComplaints}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myComplaints.map((c) => (
                <div key={c.id} className="bg-white border border-zinc-200 rounded-3xl p-6 space-y-4 transition-all hover:border-zinc-300">
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-bold text-zinc-900">{c.title}</h3>
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      c.status === 'resolved' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                    }`}>
                      {c.status === 'resolved' ? t.resolved : t.pending}
                    </span>
                  </div>
                  <p className="text-zinc-500 text-sm leading-relaxed">{c.description}</p>
                  
                  {(c.village || c.district || c.state) && (
                    <div className="flex items-center space-x-2 text-[10px] text-zinc-400">
                      <MapPin className="w-3 h-3" />
                      <span>{[c.village, c.district, c.state].filter(Boolean).join(', ')}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-zinc-500 font-medium">
                    <span>{new Date(c.timestamp).toLocaleString()}</span>
                  </div>
                  
                  {c.reply && (
                    <div className="mt-4 p-4 bg-zinc-100/50 rounded-2xl border border-zinc-300/50 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 h-full bg-green-500" />
                      <div className="flex items-center space-x-2 mb-2">
                        <Shield className="w-3 h-3 text-green-500" />
                        <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest">{t.adminReply}</span>
                      </div>
                      <p className="text-sm text-zinc-900 italic leading-relaxed">{c.reply}</p>
                      {c.replyTimestamp && (
                        <p className="text-[9px] text-zinc-500 mt-2 text-right">
                          {t.repliedOn}: {new Date(c.replyTimestamp).toLocaleString()}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
