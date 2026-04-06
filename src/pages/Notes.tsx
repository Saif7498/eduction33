import React, { useState, useEffect } from 'react';
import { FileText, Plus, Search, Trash2, Edit2, Folder as FolderIcon, X, Check, MoreVertical, Filter, Sparkles, Ban, Lock } from 'lucide-react';
import { Note, getNotes, deleteNote, getSetting, getFolders, Folder, getNotesByFolder, auth, db } from '../lib/db';
import { doc, getDoc } from 'firebase/firestore';
import NoteEditor from '../components/NoteEditor';
import NoteList from '../components/NoteList';
import AINoteGenerator from '../components/AINoteGenerator';
import AdPlaceholder from '../components/AdPlaceholder';
import { cn } from '../lib/utils';

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isAIGeneratorOpen, setIsAIGeneratorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [enableNotes, setEnableNotes] = useState(true);
  const [enableFolders, setEnableFolders] = useState(true);
  const [enableAINotes, setEnableAINotes] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isPremiumLocked, setIsPremiumLocked] = useState(false);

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

      const color = await getSetting('themeColor');
      const enabled = await getSetting('enableNotes');
      const foldersEnabled = await getSetting('enableFolders');
      const aiNotesEnabled = await getSetting('enableAINotes');
      const mode = await getSetting('appMode');
      
      if (mode === 'premium') {
        const userProfile = localStorage.getItem('user_profile');
        const storedAdminEmail = await getSetting('adminEmail') || 'saifali847108@gmail.com';
        const user = auth.currentUser;
        const isSaifEmail = user?.email && (user.email.toLowerCase() === 'saifali847108@gmail.com' || (storedAdminEmail && user.email.toLowerCase() === storedAdminEmail.toLowerCase()));
        let isAdminRole = false;
        if (userProfile) {
          try {
            const profile = JSON.parse(userProfile);
            isAdminRole = profile.role === 'admin';
          } catch (e) {}
        }
        if (!isSaifEmail && !isAdminRole) {
          setIsPremiumLocked(true);
        } else {
          setIsPremiumLocked(false);
        }
      } else {
        setIsPremiumLocked(false);
      }

      if (color) setThemeColor(color);
      if (enabled !== undefined) setEnableNotes(enabled);
      if (foldersEnabled !== undefined) setEnableFolders(foldersEnabled);
      if (aiNotesEnabled !== undefined) setEnableAINotes(aiNotesEnabled);
    };

    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    
    loadNotes();
    loadFolders();
    
    return () => window.removeEventListener('settings_updated', loadSettings);
  }, [selectedFolderId]);

  const loadFolders = async () => {
    const allFolders = await getFolders();
    setFolders(allFolders);
  };

  const loadNotes = async () => {
    let allNotes: Note[];
    if (selectedFolderId) {
      allNotes = await getNotesByFolder(selectedFolderId);
    } else {
      allNotes = await getNotes();
    }
    setNotes(allNotes.sort((a, b) => b.timestamp - a.timestamp));
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mb-6 border border-red-100">
          <Ban className="w-10 h-10 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Access Restricted</h1>
        <p className="text-zinc-500 max-w-xs">Your account has been blocked by the administrator. You cannot use Notes.</p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2 bg-white hover:bg-black text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (!enableNotes) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4">
          <FileText className="w-8 h-8 text-zinc-500" />
        </div>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Notes Feature Disabled</h2>
        <p className="text-zinc-500 text-center max-w-xs mb-6">
          The administrator has disabled the notes feature. Please contact support if you need access.
        </p>
        <button
          onClick={() => window.history.back()}
          className="px-6 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8 pb-32">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-4xl font-black tracking-tight text-zinc-900 flex items-center space-x-3">
              <FileText className="w-10 h-10" style={{ color: themeColor }} />
              <span>Notes</span>
            </h1>
            <p className="text-zinc-500">Create and design your notes with style.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            {enableAINotes && (
              <button
                onClick={() => {
                  if (isPremiumLocked) {
                    alert('AI Notes is a premium feature. Please contact the administrator.');
                    return;
                  }
                  setIsAIGeneratorOpen(true);
                }}
                className="flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl font-bold transition-all hover:scale-105 active:scale-95 shadow-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-900"
              >
                {isPremiumLocked && <Lock className="w-4 h-4 text-amber-500" />}
                <span>AI Note</span>
              </button>
            )}
            <button
              onClick={() => {
                setEditingNote(null);
                setIsEditorOpen(true);
              }}
              className="flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl font-bold transition-all hover:scale-105 active:scale-95 shadow-lg"
              style={{ backgroundColor: themeColor, color: '#fff' }}
            >
              <Plus className="w-5 h-5" />
              <span>New Note</span>
            </button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative group flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 group-focus-within:text-zinc-900 transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none focus:border-zinc-400 transition-all shadow-sm"
            />
          </div>
          {enableFolders && (
            <div className="relative min-w-[200px]">
              <FolderIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
              <select
                value={selectedFolderId}
                onChange={(e) => setSelectedFolderId(e.target.value)}
                className="w-full bg-white border border-zinc-200 rounded-2xl pl-12 pr-4 py-4 text-zinc-900 focus:outline-none focus:border-zinc-400 transition-all appearance-none shadow-sm"
              >
                <option value="">All Folders</option>
                {folders.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <AdPlaceholder id="notes-middle" slot="Notes Page Middle" />

        {/* Notes Grid */}
        <NoteList 
          refreshTrigger={0} 
          folderId={selectedFolderId || null}
          searchQuery={searchQuery}
          onEdit={(note) => {
            setEditingNote(note);
            setIsEditorOpen(true);
          }}
          themeColor={themeColor}
        />
      </div>

      {isEditorOpen && (
        <NoteEditor
          note={editingNote}
          onClose={() => setIsEditorOpen(false)}
          onSave={loadNotes}
          themeColor={themeColor}
          currentFolderId={selectedFolderId}
        />
      )}

      {isAIGeneratorOpen && (
        <AINoteGenerator
          onClose={() => setIsAIGeneratorOpen(false)}
          onSave={loadNotes}
          themeColor={themeColor}
        />
      )}
    </div>
  );
}
