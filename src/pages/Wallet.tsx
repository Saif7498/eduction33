import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, getDoc, updateDoc, orderBy, limit, deleteDoc } from 'firebase/firestore';
import { Wallet, ArrowLeft, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle2, XCircle, AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react';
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

export default function WalletPage() {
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
  };

  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [showAddBankForm, setShowAddBankForm] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [selectedBankId, setSelectedBankId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [minPayout, setMinPayout] = useState(2);
  const [lang, setLang] = useState<Language>('en');
  const t = translations[lang];

  const [newBank, setNewBank] = useState({
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountHolderName: ''
  });

  useEffect(() => {
    const loadData = async () => {
      if (!auth.currentUser) {
        navigate('/login');
        return;
      }

      const savedLang = localStorage.getItem('app_lang') as Language;
      if (savedLang) setLang(savedLang);

      const color = await getSetting('themeColor');
      if (color) setThemeColor(color);
      const payout = await getSetting('minPayout');
      if (payout) setMinPayout(Number(payout));

      // Profile
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const unsubscribeProfile = onSnapshot(userRef, (doc) => {
        if (doc.exists()) setProfile(doc.data());
      });

      // Transactions
      const transQ = query(
        collection(db, 'wallet_transactions'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('timestamp', 'desc'),
        limit(50)
      );
      const unsubscribeTrans = onSnapshot(transQ, (snapshot) => {
        setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });

      // Withdrawals
      const withdrawQ = query(
        collection(db, 'withdrawals'),
        where('userId', '==', auth.currentUser.uid),
        orderBy('timestamp', 'desc')
      );
      const unsubscribeWithdraw = onSnapshot(withdrawQ, (snapshot) => {
        setWithdrawals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });

      // Bank Accounts
      const bankQ = query(
        collection(db, 'bank_accounts'),
        where('userId', '==', auth.currentUser.uid)
      );
      const unsubscribeBanks = onSnapshot(bankQ, (snapshot) => {
        setBankAccounts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });

      setLoading(false);
      return () => {
        unsubscribeProfile();
        unsubscribeTrans();
        unsubscribeWithdraw();
        unsubscribeBanks();
      };
    };

    loadData();
  }, [navigate]);

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bankAccounts.length >= 5) {
      alert("You can only add up to 5 bank accounts.");
      return;
    }
    if (!newBank.bankName || !newBank.accountNumber || !newBank.ifscCode || !newBank.accountHolderName) {
      alert("Please fill all bank details");
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'bank_accounts'), {
        userId: auth.currentUser?.uid,
        ...newBank,
        timestamp: Date.now()
      });
      setShowAddBankForm(false);
      setNewBank({ bankName: '', accountNumber: '', ifscCode: '', accountHolderName: '' });
    } catch (error: any) {
      console.error("Error adding bank:", error);
      let errorMessage = "Failed to add bank account. ";
      if (error.code === 'permission-denied') {
        errorMessage += "Permission denied. Please ensure you are logged in and your details are valid.";
      } else if (error.message) {
        errorMessage += error.message;
      }
      alert(errorMessage);
      try {
        handleFirestoreError(error, OperationType.WRITE, 'bank_accounts');
      } catch (e) {
        // Ignore secondary error from handleFirestoreError
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBank = async (id: string) => {
    if (confirm("Are you sure you want to delete this bank account?")) {
      try {
        await deleteDoc(doc(db, 'bank_accounts', id));
      } catch (error) {
        console.error("Error deleting bank:", error);
        alert("Failed to delete bank account");
      }
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);
    if (isNaN(amount) || amount < minPayout) {
      alert(`Minimum withdrawal amount is ₹${minPayout}`);
      return;
    }
    if (amount > (profile?.walletBalance || 0)) {
      alert("Insufficient balance");
      return;
    }
    if (!selectedBankId) {
      alert("Please select a bank account");
      return;
    }

    const selectedBank = bankAccounts.find(b => b.id === selectedBankId);
    if (!selectedBank) return;

    setIsSubmitting(true);
    try {
      // 1. Create withdrawal request
      await addDoc(collection(db, 'withdrawals'), {
        userId: auth.currentUser?.uid,
        userName: profile.name,
        userEmail: profile.email,
        amount: amount,
        status: 'pending',
        bankDetails: selectedBank,
        timestamp: Date.now()
      });

      // 2. Debit from wallet
      const userRef = doc(db, 'users', auth.currentUser!.uid);
      await updateDoc(userRef, {
        walletBalance: (profile.walletBalance || 0) - amount
      });

      // 3. Add transaction record
      await addDoc(collection(db, 'wallet_transactions'), {
        userId: auth.currentUser?.uid,
        amount: -amount,
        type: 'debit',
        description: 'Withdrawal Request',
        timestamp: Date.now()
      });

      setShowWithdrawForm(false);
      setWithdrawAmount('');
      alert("Withdrawal request submitted successfully!");
    } catch (error) {
      console.error("Withdrawal error:", error);
      alert("Failed to process withdrawal");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: themeColor }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 pb-24">
      <div className="max-w-md mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-white rounded-xl text-zinc-500 hover:text-zinc-900 transition-colors shadow-sm"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-2xl font-bold text-zinc-900">{t.wallet || 'Wallet'}</h1>
        </div>

        {/* Balance Card */}
        <div className="bg-zinc-900 rounded-[2rem] p-8 text-white relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center space-x-2 text-zinc-400">
              <Wallet className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest">{t.totalBalance || 'Total Balance'}</span>
            </div>
            <div className="text-5xl font-black tracking-tight">
              ₹{(profile?.walletBalance || 0).toFixed(2)}
            </div>
            <div className="flex space-x-3 pt-4">
              <button
                onClick={() => setShowWithdrawForm(true)}
                className="flex-1 py-4 bg-white text-zinc-900 rounded-2xl font-bold text-sm hover:bg-zinc-100 transition-all shadow-lg"
              >
                {t.withdrawMoney || 'Withdraw Money'}
              </button>
            </div>
          </div>
        </div>

        {/* Bank Accounts Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-900">{t.bankAccounts || 'Bank Accounts'}</h2>
            <button 
              onClick={() => setShowAddBankForm(true)}
              className="p-2 bg-white rounded-xl text-zinc-900 hover:bg-zinc-100 transition-colors shadow-sm"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3">
            {bankAccounts.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-3xl border border-dashed border-zinc-300">
                <p className="text-zinc-400 text-sm">{t.noBankAccounts || 'No bank accounts added yet.'}</p>
                <button 
                  onClick={() => setShowAddBankForm(true)}
                  className="mt-2 text-sm font-bold"
                  style={{ color: themeColor }}
                >
                  {t.addBank || 'Add Bank'}
                </button>
              </div>
            ) : (
              bankAccounts.map(bank => (
                <div key={bank.id} className="p-4 bg-white rounded-2xl border border-zinc-200 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-zinc-50 rounded-xl flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    </div>
                    <div>
                      <p className="font-bold text-zinc-900">{bank.bankName}</p>
                      <p className="text-xs text-zinc-500">{t.accountNumber || 'Account Number'}: ****{bank.accountNumber.slice(-4)}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteBank(bank.id)}
                    className="p-2 text-zinc-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-zinc-900">{t.transactionHistory || 'Transaction History'}</h2>
          <div className="space-y-3">
            {transactions.length === 0 ? (
              <p className="text-center py-8 text-zinc-400 text-sm">{t.noTransactions || 'No transactions yet.'}</p>
            ) : (
              transactions.map(tx => (
                <div key={tx.id} className="p-4 bg-white rounded-2xl border border-zinc-200 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'credit' ? 'bg-green-50' : 'bg-red-50'}`}>
                      {tx.type === 'credit' ? <ArrowDownLeft className="w-5 h-5 text-green-600" /> : <ArrowUpRight className="w-5 h-5 text-red-600" />}
                    </div>
                    <div>
                      <p className="font-bold text-zinc-900 text-sm">{tx.description}</p>
                      <p className="text-[10px] text-zinc-400">{new Date(tx.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className={`font-bold ${tx.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                    {tx.type === 'credit' ? '+' : '-'}₹{Math.abs(tx.amount).toFixed(2)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Withdrawal Requests */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-zinc-900">{t.withdrawalRequests || 'Withdrawal Requests'}</h2>
          <div className="space-y-3">
            {withdrawals.length === 0 ? (
              <p className="text-center py-8 text-zinc-400 text-sm">{t.noWithdrawals || 'No withdrawal requests yet.'}</p>
            ) : (
              withdrawals.map(w => (
                <div key={w.id} className="p-4 bg-white rounded-2xl border border-zinc-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-zinc-50 rounded-lg flex items-center justify-center">
                        <Clock className="w-4 h-4 text-zinc-400" />
                      </div>
                      <div>
                        <p className="font-bold text-zinc-900 text-sm">₹{w.amount.toFixed(2)}</p>
                        <p className="text-[10px] text-zinc-400">{new Date(w.timestamp).toLocaleString()}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider ${
                      w.status === 'approved' ? 'bg-green-100 text-green-600' : 
                      w.status === 'rejected' ? 'bg-red-100 text-red-600' : 
                      'bg-yellow-100 text-yellow-600'
                    }`}>
                      {w.status}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-500 bg-zinc-50 p-2 rounded-lg">
                    {w.bankDetails.bankName} • ****{w.bankDetails.accountNumber.slice(-4)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Withdraw Form Modal */}
      {showWithdrawForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-[2rem] p-8 space-y-6 animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-zinc-900">{t.withdrawMoney || 'Withdraw Money'}</h2>
              <button onClick={() => setShowWithdrawForm(false)} className="p-2 text-zinc-400 hover:text-zinc-900">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{t.selectBank || 'Select Bank Account'}</label>
                <div className="grid grid-cols-1 gap-3">
                  {bankAccounts.map(bank => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => setSelectedBankId(bank.id)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all ${
                        selectedBankId === bank.id ? 'border-zinc-900 bg-zinc-50' : 'border-zinc-100 hover:border-zinc-200'
                      }`}
                    >
                      <p className="font-bold text-zinc-900">{bank.bankName}</p>
                      <p className="text-xs text-zinc-500">{t.accountNumber || 'Account Number'}: ****{bank.accountNumber.slice(-4)}</p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => { setShowWithdrawForm(false); setShowAddBankForm(true); }}
                    className="p-4 rounded-2xl border-2 border-dashed border-zinc-200 text-zinc-400 text-sm font-medium hover:border-zinc-300 transition-all"
                  >
                    + {t.addBank || 'Add Bank'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{t.amountToWithdraw || 'Amount to Withdraw'}</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-zinc-400">₹</span>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-zinc-50 border-2 border-zinc-100 rounded-2xl pl-10 pr-4 py-4 text-2xl font-bold text-zinc-900 focus:border-zinc-900 focus:outline-none transition-all"
                  />
                </div>
                <p className="text-[10px] text-zinc-400">{t.available || 'Available'}: ₹{(profile?.walletBalance || 0).toFixed(2)} • {t.min || 'Min'}: ₹{minPayout.toFixed(2)}</p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !withdrawAmount || !selectedBankId}
                className="w-full py-4 bg-zinc-900 text-white rounded-2xl font-bold text-lg shadow-xl hover:bg-zinc-800 transition-all disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : (t.confirmWithdrawal || "Confirm Withdrawal")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Bank Form Modal */}
      {showAddBankForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-[2rem] p-8 space-y-6 animate-in slide-in-from-bottom duration-300 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-zinc-900">{t.addBank || 'Add Bank Account'}</h2>
              <button onClick={() => setShowAddBankForm(false)} className="p-2 text-zinc-400 hover:text-zinc-900">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddBank} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-400 uppercase">{t.bankName || 'Bank Name'}</label>
                <input
                  type="text"
                  value={newBank.bankName}
                  onChange={(e) => setNewBank({ ...newBank, bankName: e.target.value })}
                  placeholder="e.g. State Bank of India"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-400 uppercase">{t.accountNumber || 'Account Number'}</label>
                <input
                  type="text"
                  value={newBank.accountNumber}
                  onChange={(e) => setNewBank({ ...newBank, accountNumber: e.target.value })}
                  placeholder="Enter account number"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-400 uppercase">{t.ifscCode || 'IFSC Code'}</label>
                <input
                  type="text"
                  value={newBank.ifscCode}
                  onChange={(e) => setNewBank({ ...newBank, ifscCode: e.target.value.toUpperCase() })}
                  placeholder="e.g. SBIN0001234"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-400 uppercase">{t.accountHolderName || 'Account Holder Name'}</label>
                <input
                  type="text"
                  value={newBank.accountHolderName}
                  onChange={(e) => setNewBank({ ...newBank, accountHolderName: e.target.value })}
                  placeholder="As per bank records"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-zinc-900 text-white rounded-2xl font-bold text-lg shadow-xl hover:bg-zinc-800 transition-all disabled:opacity-50 mt-4"
              >
                {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : (t.saveBank || "Save Bank Account")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
