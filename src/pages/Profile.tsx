import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { User, Phone, MapPin, Globe, Hash, MessageSquare, Save, Loader2, ArrowLeft, LogOut, Mail, Settings, Download, AlertCircle, Lock, MessageCircle, CheckCircle2, Navigation, Wallet, ChevronRight } from 'lucide-react';
import { getSetting } from '../lib/db';
import { translations, Language } from '../lib/translations';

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

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  const [lang, setLang] = useState<Language>('en');
  const t = translations[lang];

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
    throw new Error(JSON.stringify(errInfo));
  };

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    mobile: '',
    state: '',
    district: '',
    country: '',
    pincode: '',
    village: '',
    area: '',
    address: '',
    role: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountHolderName: '',
    walletBalance: 0,
    isProfileComplete: false,
    createdAt: ''
  });
  const [isPincodeLoading, setIsPincodeLoading] = useState(false);

  const [secretTapCount, setSecretTapCount] = useState(0);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setIsDetectingLocation(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          // Use Nominatim API for reverse geocoding
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`);
          const data = await response.json();
          
          if (data && data.address) {
            const address = data.address;
            const pincode = address.postcode || '';
            const village = address.village || address.suburb || address.neighbourhood || '';
            const district = address.state_district || address.county || address.city || '';
            const state = address.state || '';
            const country = address.country || '';
            
            setProfile(prev => ({
              ...prev,
              pincode: pincode || prev.pincode,
              village: village || prev.village,
              area: village || prev.area,
              district: district || prev.district,
              state: state || prev.state,
              country: country || prev.country,
              address: data.display_name || prev.address
            }));
          } else {
            setError('Could not detect location details');
          }
        } catch (err) {
          console.error('Location detection error:', err);
          setError('Failed to detect location');
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (err) => {
        console.error('Geolocation error:', err);
        setError('Failed to get your location. Please enable location permissions.');
        setIsDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSecretTap = () => {
    setSecretTapCount(prev => prev + 1);
  };

  useEffect(() => {
    if (secretTapCount >= 5) {
      navigate('/saif');
      setSecretTapCount(0);
    }
  }, [secretTapCount, navigate]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShowInstallBtn(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBtn(false);
    }
    setDeferredPrompt(null);
  };

  useEffect(() => {
    const fetchPincodeData = async () => {
      if (profile.pincode.length === 6 && /^\d+$/.test(profile.pincode)) {
        setIsPincodeLoading(true);
        setError('');
        try {
          const response = await fetch(`https://api.postalpincode.in/pincode/${profile.pincode}`);
          const data = await response.json();
          if (data[0].Status === 'Success' && data[0].PostOffice && data[0].PostOffice.length > 0) {
            const postOffice = data[0].PostOffice[0];
            setProfile(prev => ({
              ...prev,
              state: postOffice.State,
              district: postOffice.District,
              country: postOffice.Country,
              village: postOffice.Name,
              area: postOffice.Name
            }));
          } else {
            setError('Invalid pincode or no data found');
          }
        } catch (err) {
          console.error('Pincode fetch error:', err);
          setError('Failed to fetch pincode details');
        } finally {
          setIsPincodeLoading(false);
        }
      }
    };

    fetchPincodeData();
  }, [profile.pincode]);



  useEffect(() => {
    const loadProfile = async () => {
      const userStr = localStorage.getItem('user_profile');
      if (!userStr) return;

      const user = JSON.parse(userStr);
      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);

      const color = await getSetting('themeColor');
      const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
      const storedAdminMobile = await getSetting('adminMobile') || '8379975036';
      
      if (color) setThemeColor(color);

      const checkAdmin = (data: any) => {
        const isMaster = (auth.currentUser?.email && auth.currentUser.email.trim() !== '' && (auth.currentUser.email.toLowerCase() === 'saifali847108@gmail.com' || auth.currentUser.email.toLowerCase() === storedAdminEmail.toLowerCase())) ||
                         (data.email && data.email.trim() !== '' && (data.email.toLowerCase() === 'saifali847108@gmail.com' || data.email.toLowerCase() === storedAdminEmail.toLowerCase())) ||
                         (data.mobile && data.mobile.trim() !== '' && (data.mobile.replace('+91', '') === '8379975036' || data.mobile.replace('+91', '') === storedAdminMobile.replace('+91', ''))) ||
                         data.role === 'admin';
        setIsAdmin(isMaster);
      };

      try {
        if (navigator.onLine) {
          const docRef = doc(db, 'users', user.uid);
          try {
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
              const data = docSnap.data();
              checkAdmin(data);
              setProfile({
                name: data.name || '',
                email: data.email || user.email || '',
                mobile: data.mobile || user.mobile || '',
                state: data.state || '',
                district: data.district || '',
                country: data.country || '',
                pincode: data.pincode || '',
                village: data.village || '',
                area: data.area || '',
                address: data.address || '',
                role: data.role || user.role || '',
                bankName: data.bankName || '',
                accountNumber: data.accountNumber || '',
                ifscCode: data.ifscCode || '',
                accountHolderName: data.accountHolderName || '',
                walletBalance: data.walletBalance || 0,
                isProfileComplete: data.isProfileComplete || false,
                createdAt: data.createdAt || new Date().toISOString()
              });
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
          }
        } else {
          checkAdmin(user);
          setProfile({
            name: user.name || '',
            email: user.email || '',
            mobile: user.mobile || '',
            state: user.state || '',
            district: user.district || '',
            country: user.country || '',
            pincode: user.pincode || '',
            village: user.village || '',
            area: user.area || '',
            address: user.address || '',
            role: user.role || '',
            bankName: user.bankName || '',
            accountNumber: user.accountNumber || '',
            ifscCode: user.ifscCode || '',
            accountHolderName: user.accountHolderName || '',
            walletBalance: user.walletBalance || 0,
            isProfileComplete: user.isProfileComplete || false,
            createdAt: user.createdAt || new Date().toISOString()
          });
        }
      } catch (err) {
        console.error('Error loading profile:', err);
        setError('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      localStorage.removeItem('user_profile');
      localStorage.removeItem('admin_authenticated');
      window.location.reload();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess(false);

    const phoneRegex = /^\+?[1-9]\d{6,14}$/;
    const indianMobileRegex = /^[6-9]\d{9}$/;
    
      if (profile.mobile) {
        const cleanMobile = profile.mobile.replace(/\s/g, '');
        if (!phoneRegex.test(cleanMobile) && !indianMobileRegex.test(cleanMobile)) {
          setError('Please enter a valid 10-digit mobile number or include country code');
          setSaving(false);
          return;
        }
      }

    if (!profile.name.trim() || profile.name.trim() === 'Guest User') {
      setError(t.enterRealName || 'Please enter your real name');
      setSaving(false);
      return;
    }
    if (!profile.mobile.trim()) {
      setError(t.enterMobile || 'Please enter your mobile number');
      setSaving(false);
      return;
    }
    if (!profile.bankName.trim() || !profile.accountNumber.trim() || !profile.ifscCode.trim() || !profile.accountHolderName.trim()) {
      setError(t.bankDetailsRequired || 'Please fill all bank details (Bank Name, A/C Number, IFSC, Holder Name)');
      setSaving(false);
      return;
    }

    try {
      const userStr = localStorage.getItem('user_profile');
      if (!userStr) {
        setError('User session not found. Please login again.');
        return;
      }
      const user = JSON.parse(userStr);

      if (!user.uid) {
        setError('User ID missing. Please login again.');
        return;
      }

      const updateData = {
        ...profile,
        isProfileComplete: true,
        updatedAt: new Date().toISOString(),
        createdAt: profile.createdAt || new Date().toISOString()
      };

      if (!updateData.email && user.email) {
        updateData.email = user.email;
      }

      if (navigator.onLine) {
        const docRef = doc(db, 'users', user.uid);
        try {
          await setDoc(docRef, updateData, { merge: true });
        } catch (err: any) {
          console.error('Firestore write error:', err);
          if (err.code === 'permission-denied') {
            setError('Permission denied. Please make sure you are logged in correctly.');
          } else {
            handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
          }
          return;
        }
      }

      const updatedUser = { ...user, ...updateData };
      localStorage.setItem('user_profile', JSON.stringify(updatedUser));
      
      // Notify other components that the profile has been updated
      window.dispatchEvent(new Event('profile_updated'));
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error saving profile:', err);
      setError(err.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-zinc-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 pb-24">
      <div className="max-w-md mx-auto p-6 space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => navigate(-1)}
              className="p-2 bg-white rounded-xl text-zinc-500 hover:text-zinc-900 transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 onClick={handleSecretTap} className="text-2xl font-bold text-zinc-900 select-none">{t.myProfile || 'My Profile'}</h1>
          </div>
          {isAdmin && (
            <button 
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500/20 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">{t.logout || 'Logout'}</span>
            </button>
          )}
        </div>

        {isAdmin && (
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-zinc-100 rounded-2xl flex items-center justify-center">
                <Settings className="w-6 h-6 text-zinc-500" />
              </div>
              <div>
                <h3 className="font-bold text-zinc-900">{t.adminPanel || 'Admin Panel'}</h3>
                <p className="text-xs text-zinc-500">Manage app settings & users</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/saif')}
              className="px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-bold rounded-xl hover:bg-zinc-200 transition-colors"
            >
              Open
            </button>
          </div>
        )}

        <div className="bg-white border border-zinc-200 rounded-3xl p-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-zinc-100 rounded-2xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-zinc-500" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-900">{t.reportIssue || 'Report an Issue'}</h3>
              <p className="text-xs text-zinc-500">Submit a complaint or feedback</p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/complaints')}
            className="px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-bold rounded-xl hover:bg-zinc-200 transition-colors"
          >
            Report
          </button>
        </div>

        {showInstallBtn && (
          <div className="bg-gradient-to-br from-red-500/20 to-zinc-900 border border-red-500/30 rounded-3xl p-6 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-2xl flex items-center justify-center">
                <Download className="w-6 h-6 text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-zinc-900">Install App</h3>
                <p className="text-xs text-zinc-500">Get better experience on mobile</p>
              </div>
            </div>
            <button 
              onClick={handleInstallClick}
              className="px-4 py-2 bg-red-500 text-white text-sm font-bold rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
            >
              Install
            </button>
          </div>
        )}

        {profile.isProfileComplete && !saving ? (
          <div className="bg-green-50 border border-green-200 rounded-3xl p-6 text-center space-y-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-green-700">{t.profileUpdated || 'Profile Updated Successfully!'}</h2>
              <p className="text-sm text-green-600 mt-2">
                Your profile is now complete. You can now use AI Image, AI Chat, and AI Quiz features.
              </p>
            </div>
            <button
              onClick={() => setProfile(prev => ({ ...prev, isProfileComplete: false }))}
              className="mt-4 px-6 py-2 bg-white border border-green-200 text-green-700 font-bold rounded-xl hover:bg-green-50 transition-colors"
            >
              {t.editProfile || 'Edit Profile'}
            </button>
          </div>
        ) : (
          <>
            {/* Wallet Section */}
            <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden mb-6">
              <button 
                type="button"
                onClick={() => navigate('/wallet')}
                className="w-full p-6 flex items-center justify-between hover:bg-zinc-50 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center">
                    <Wallet className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">{t.balance || 'Wallet Balance'}</p>
                    <p className="text-2xl font-bold text-zinc-900">₹{(profile.walletBalance || 0).toFixed(2)}</p>
                  </div>
                </div>
                <ChevronRight className="w-6 h-6 text-zinc-300" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">{t.fullName || 'Full Name'}</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    placeholder="Enter full name"
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                    required
                  />
                </div>
              </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-500 ml-1">{t.email || 'Email Address'}</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                <input
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-500 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-500 ml-1">{t.mobileNumber || 'Mobile Number'}</label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                <input
                  type="tel"
                  value={profile.mobile}
                  onChange={(e) => setProfile({ ...profile, mobile: e.target.value })}
                  placeholder="Mobile number"
                  className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                  onFocus={(e) => e.target.style.borderColor = themeColor}
                  onBlur={(e) => e.target.style.borderColor = ''}
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-zinc-900 flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-zinc-400" />
                <span>{t.locationDetails || 'Location Details'}</span>
              </h3>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={isDetectingLocation}
                className="flex items-center space-x-2 px-4 py-2 bg-zinc-100 text-zinc-700 rounded-xl hover:bg-zinc-200 transition-colors disabled:opacity-50"
              >
                {isDetectingLocation ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Navigation className="w-4 h-4" />
                )}
                <span className="text-sm font-medium">{t.detectLocation || 'Detect Location'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">Pincode</label>
                <div className="relative">
                  <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.pincode}
                    onChange={(e) => setProfile({ ...profile, pincode: e.target.value })}
                    placeholder="Pincode"
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-12 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                    required
                  />
                  {isPincodeLoading && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                      <Loader2 className="w-5 h-5 animate-spin" style={{ color: themeColor }} />
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">Village</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.village}
                    onChange={(e) => setProfile({ ...profile, village: e.target.value })}
                    placeholder="Village"
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">Area</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.area}
                    onChange={(e) => setProfile({ ...profile, area: e.target.value })}
                    placeholder="Area"
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">District</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.district}
                    onChange={(e) => setProfile({ ...profile, district: e.target.value })}
                    placeholder="District"
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">State</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.state}
                    onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                    placeholder="State"
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">Country</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.country}
                    onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                    placeholder="Country"
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-500 ml-1">Full Address</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-4 w-5 h-5 text-zinc-500" />
                <textarea
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  placeholder="House No, Street, Landmark..."
                  className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors min-h-[100px] resize-none"
                  onFocus={(e) => e.target.style.borderColor = themeColor}
                  onBlur={(e) => e.target.style.borderColor = ''}
                  required
                />
              </div>
            </div>

            {/* Bank Details Section */}
            <div className="pt-4 space-y-4">
              <h3 className="text-lg font-bold text-zinc-900 ml-1">{t.bankDetails || 'Bank Details (For Rewards)'}</h3>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">{t.bankName || 'Bank Name'}</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.bankName}
                    onChange={(e) => setProfile({ ...profile, bankName: e.target.value })}
                    placeholder={t.enterBankName || "Enter bank name"}
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">{t.accountNumber || 'Account Number'}</label>
                <div className="relative">
                  <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.accountNumber}
                    onChange={(e) => setProfile({ ...profile, accountNumber: e.target.value })}
                    placeholder={t.enterAccountNumber || "Enter account number"}
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">{t.ifscCode || 'IFSC Code'}</label>
                <div className="relative">
                  <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.ifscCode}
                    onChange={(e) => setProfile({ ...profile, ifscCode: e.target.value.toUpperCase() })}
                    placeholder={t.enterIfscCode || "Enter IFSC code"}
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-500 ml-1">{t.accountHolderName || 'Account Holder Name'}</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input
                    type="text"
                    value={profile.accountHolderName}
                    onChange={(e) => setProfile({ ...profile, accountHolderName: e.target.value })}
                    placeholder={t.enterAccountHolderName || "Enter account holder name"}
                    className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none transition-colors"
                    onFocus={(e) => e.target.style.borderColor = themeColor}
                    onBlur={(e) => e.target.style.borderColor = ''}
                  />
                </div>
              </div>
            </div>
          </div>

          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          {success && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-2xl space-y-2">
              <p className="text-green-600 font-bold text-center">Update Successfully!</p>
              <p className="text-green-600 text-xs text-center">Aapka profile update ho gaya hai. Ab aap AI Chat, AI Image aur Quiz features ka istemal kar sakte hain. Dobara update karne ki zarurat nahi hai.</p>
            </div>
          )}

          <div className="flex flex-col space-y-3">
            <button
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center space-x-2 py-4 rounded-2xl font-bold text-zinc-900 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundColor: themeColor }}
            >
              {saving ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>{t.saveProfile || 'Save Profile'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full py-4 rounded-2xl font-bold text-zinc-500 bg-white hover:bg-zinc-100 transition-all"
            >
              {t.skipForNow || 'Skip for now'}
            </button>
          </div>
        </form>
          </>
        )}
      </div>
    </div>
  );
}
