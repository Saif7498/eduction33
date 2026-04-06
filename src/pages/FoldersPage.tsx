import React, { useState, useEffect } from 'react';
import { Folder as FolderIcon, Plus, Trash2, Check, X, ChevronRight, Mic } from 'lucide-react';
import { getFolders, saveFolder, deleteFolder, Folder, getRecordings, Recording, getSetting, Note } from '../lib/db';
import { cn } from '../lib/utils';
import RecordingList from '../components/RecordingList';
import NoteList from '../components/NoteList';
import NoteEditor from '../components/NoteEditor';
import Recorder from '../components/Recorder';

export default function FoldersPage() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [isNoteEditorOpen, setIsNoteEditorOpen] = useState(false);
  const [deleteConfirmFolder, setDeleteConfirmFolder] = useState<{id: string, name: string} | null>(null);

  useEffect(() => {
    loadFolders();
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    return () => window.removeEventListener('settings_updated', loadSettings);
  }, []);

  const loadSettings = async () => {
    const color = await getSetting('themeColor');
    if (color) setThemeColor(color);
  };

  const loadFolders = async () => {
    const allFolders = await getFolders();
    setFolders(allFolders);
  };

  const handleAddFolder = async () => {
    if (!newFolderName.trim()) return;
    const folder: Folder = {
      id: crypto.randomUUID(),
      name: newFolderName.trim(),
      timestamp: Date.now(),
    };
    await saveFolder(folder);
    setNewFolderName('');
    setIsAddingFolder(false);
    loadFolders();
  };

  const handleDeleteFolder = async (id: string, name: string) => {
    setDeleteConfirmFolder({ id, name });
  };

  const confirmDeleteFolder = async () => {
    if (deleteConfirmFolder) {
      await deleteFolder(deleteConfirmFolder.id);
      if (selectedFolder?.id === deleteConfirmFolder.id) setSelectedFolder(null);
      loadFolders();
      setRefreshTrigger(prev => prev + 1); // Refresh lists to remove deleted items
      setDeleteConfirmFolder(null);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-zinc-200">
              <FolderIcon className="w-6 h-6 text-zinc-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Folders</h1>
              <p className="text-zinc-500">Organize your voice notes</p>
            </div>
          </div>
          <button
            onClick={() => setIsAddingFolder(true)}
            className="p-3 rounded-xl text-zinc-900 transition-all hover:scale-105 active:scale-95"
            style={{ backgroundColor: themeColor }}
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {isAddingFolder && (
          <div className="bg-white border border-zinc-200 p-4 rounded-2xl animate-in fade-in slide-in-from-top-4">
            <div className="flex items-center space-x-4">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-2 text-zinc-900 focus:outline-none focus:border-red-500"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleAddFolder()}
              />
              <button onClick={handleAddFolder} className="p-2 bg-green-500/10 text-green-500 rounded-lg hover:bg-green-500/20">
                <Check className="w-5 h-5" />
              </button>
              <button onClick={() => setIsAddingFolder(false)} className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => setSelectedFolder(null)}
            className={cn(
              "p-6 rounded-2xl border transition-all text-left flex flex-col space-y-2 group",
              selectedFolder === null 
                ? "bg-white border-zinc-300 ring-2" 
                : "bg-white/50 border-zinc-200 hover:border-zinc-300"
            )}
            style={selectedFolder === null ? { borderColor: themeColor } : {}}
          >
            <div className="flex items-center justify-between">
              <Mic className="w-8 h-8 text-zinc-500 group-hover:text-zinc-600 transition-colors" />
              <ChevronRight className="w-5 h-5 text-zinc-600" />
            </div>
            <div>
              <h3 className="font-bold text-lg">All Recordings</h3>
              <p className="text-sm text-zinc-500">Main storage area</p>
            </div>
          </button>

          {folders.map(folder => (
            <div key={folder.id} className="relative group">
              <button
                onClick={() => setSelectedFolder(folder)}
                className={cn(
                  "w-full p-6 rounded-2xl border transition-all text-left flex flex-col space-y-2",
                  selectedFolder?.id === folder.id 
                    ? "bg-white border-zinc-300 ring-2" 
                    : "bg-white/50 border-zinc-200 hover:border-zinc-300"
                )}
                style={selectedFolder?.id === folder.id ? { borderColor: themeColor } : {}}
              >
                <div className="flex items-center justify-between">
                  <FolderIcon className="w-8 h-8 text-zinc-500 group-hover:text-zinc-600 transition-colors" />
                  <ChevronRight className="w-5 h-5 text-zinc-600" />
                </div>
                <div>
                  <h3 className="font-bold text-lg truncate pr-8">{folder.name}</h3>
                  <p className="text-sm text-zinc-500">Custom folder</p>
                </div>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteFolder(folder.id, folder.name);
                }}
                className="absolute top-4 right-4 p-2 text-zinc-500 hover:text-red-500 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Recorder Section */}
        <div className="pt-8 border-t border-zinc-200">
          <Recorder
            onRecordingComplete={() => setRefreshTrigger(prev => prev + 1)}
            folderId={selectedFolder?.id || null}
            onFolderSelect={(id) => {
              const folder = folders.find(f => f.id === id);
              setSelectedFolder(folder || null);
            }}
          />
        </div>

        <div className="pt-8 border-t border-zinc-200 space-y-12">
          <div>
            <div className="flex items-center space-x-2 mb-6">
              <div className="w-1 h-6 rounded-full" style={{ backgroundColor: themeColor }} />
              <h2 className="text-xl font-bold">
                {selectedFolder ? `Recordings in "${selectedFolder.name}"` : 'All Recordings'}
              </h2>
            </div>
            <RecordingList 
              refreshTrigger={refreshTrigger} 
              folderId={selectedFolder?.id || null} 
            />
          </div>

          <div>
            <div className="flex items-center space-x-2 mb-6">
              <div className="w-1 h-6 rounded-full bg-blue-500" />
              <h2 className="text-xl font-bold">
                {selectedFolder ? `Notes in "${selectedFolder.name}"` : 'All Notes'}
              </h2>
            </div>
            <NoteList 
              refreshTrigger={refreshTrigger} 
              folderId={selectedFolder?.id || null}
              onEdit={(note) => {
                setEditingNote(note);
                setIsNoteEditorOpen(true);
              }}
              themeColor={themeColor}
            />
          </div>
        </div>
      </div>

      {isNoteEditorOpen && (
        <NoteEditor
          note={editingNote}
          onClose={() => setIsNoteEditorOpen(false)}
          onSave={() => setRefreshTrigger(prev => prev + 1)}
          themeColor={themeColor}
          currentFolderId={selectedFolder?.id}
        />
      )}
      {/* Delete Confirmation Modal */}
      {deleteConfirmFolder && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 p-6 rounded-2xl max-w-sm w-full animate-in fade-in zoom-in">
            <h3 className="text-xl font-bold text-zinc-900 mb-2">Delete Folder</h3>
            <p className="text-zinc-500 mb-6">Delete folder "{deleteConfirmFolder.name}"? All recordings and notes inside it will also be deleted. This action cannot be undone.</p>
            <div className="flex space-x-3">
              <button
                onClick={() => setDeleteConfirmFolder(null)}
                className="flex-1 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteFolder}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
