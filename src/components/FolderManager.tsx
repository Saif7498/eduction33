import React, { useState, useEffect } from 'react';
import { Folder, getFolders, saveFolder, deleteFolder, getSetting } from '../lib/db';
import { FolderPlus, Folder as FolderIcon, Trash2, ChevronRight, MoreVertical, X, Check, Edit2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface FolderManagerProps {
  onSelectFolder: (folderId: string | null) => void;
  selectedFolderId: string | null;
}

export default function FolderManager({ onSelectFolder, selectedFolderId }: FolderManagerProps) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [enableFolders, setEnableFolders] = useState(true);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    loadFolders();
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const color = await getSetting('themeColor');
    const enabled = await getSetting('enableFolders');
    if (color) setThemeColor(color);
    if (enabled !== undefined) setEnableFolders(enabled);
  };

  const loadFolders = async () => {
    const allFolders = await getFolders();
    setFolders(allFolders.sort((a, b) => b.timestamp - a.timestamp));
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
    setIsAdding(false);
    loadFolders();
  };

  const handleDeleteFolder = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const confirmDeleteFolder = async () => {
    if (deleteConfirmId) {
      await deleteFolder(deleteConfirmId);
      if (selectedFolderId === deleteConfirmId) {
        onSelectFolder(null);
      }
      loadFolders();
      setDeleteConfirmId(null);
    }
  };

  if (!enableFolders) return null;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-zinc-900 flex items-center space-x-2">
          <FolderIcon className="w-5 h-5 text-zinc-500" />
          <span>Folders</span>
        </h2>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center space-x-2 text-sm font-medium px-4 py-2 rounded-xl transition-colors bg-zinc-100 hover:bg-zinc-200 text-zinc-900"
        >
          <FolderPlus className="w-4 h-4" />
          <span>New Folder</span>
        </button>
      </div>

      {isAdding && (
        <div className="bg-white p-4 rounded-2xl border border-zinc-200 flex items-center space-x-3 animate-in fade-in slide-in-from-top-2">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Folder name..."
            className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-2 text-zinc-900 focus:outline-none focus:border-red-500 transition-colors"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleAddFolder()}
          />
          <button
            onClick={handleAddFolder}
            className="p-2 rounded-xl text-zinc-900 transition-colors"
            style={{ backgroundColor: themeColor }}
          >
            <Check className="w-5 h-5" />
          </button>
          <button
            onClick={() => setIsAdding(false)}
            className="p-2 bg-zinc-100 hover:bg-zinc-200 rounded-xl text-zinc-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <button
          onClick={() => onSelectFolder(null)}
          className={cn(
            "p-4 rounded-2xl border transition-all text-left flex flex-col space-y-2 group",
            selectedFolderId === null
              ? "bg-zinc-100 border-zinc-600 shadow-lg"
              : "bg-white/50 border-zinc-200 hover:border-zinc-300"
          )}
        >
          <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FolderIcon className="w-5 h-5 text-zinc-500" />
          </div>
          <div>
            <div className="font-medium text-zinc-900 text-sm">All Recordings</div>
            <div className="text-xs text-zinc-500">Main storage</div>
          </div>
        </button>

        {folders.map((folder) => (
          <button
            key={folder.id}
            onClick={() => onSelectFolder(folder.id)}
            className={cn(
              "p-4 rounded-2xl border transition-all text-left flex flex-col space-y-2 group relative",
              selectedFolderId === folder.id
                ? "bg-zinc-100 border-zinc-600 shadow-lg"
                : "bg-white/50 border-zinc-200 hover:border-zinc-300"
            )}
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: `${themeColor}1a` }}>
              <FolderIcon className="w-5 h-5" style={{ color: themeColor }} />
            </div>
            <div className="pr-6">
              <div className="font-medium text-zinc-900 text-sm truncate">{folder.name}</div>
              <div className="text-xs text-zinc-500">Folder</div>
            </div>
            <button
              onClick={(e) => handleDeleteFolder(e, folder.id)}
              className="absolute top-2 right-2 p-1 text-zinc-500 hover:text-red-500 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </button>
        ))}
      </div>
      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 p-6 rounded-2xl max-w-sm w-full animate-in fade-in zoom-in">
            <h3 className="text-xl font-bold text-zinc-900 mb-2">Delete Folder</h3>
            <p className="text-zinc-500 mb-6">Are you sure you want to delete this folder? All recordings and notes inside it will also be deleted. This action cannot be undone.</p>
            <div className="flex space-x-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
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
