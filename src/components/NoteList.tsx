import React, { useState, useEffect } from 'react';
import { FileText, Trash2, Edit2, Download, Folder as FolderIcon, MessageSquare } from 'lucide-react';
import { Note, getNotes, deleteNote, getSetting, getFolders, Folder, getNotesByFolder } from '../lib/db';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

interface NoteListProps {
  refreshTrigger: number;
  folderId: string | null;
  onEdit: (note: Note) => void;
  themeColor: string;
  searchQuery?: string;
}

export default function NoteList({ refreshTrigger, folderId, onEdit, themeColor, searchQuery = '' }: NoteListProps) {
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [enableFolders, setEnableFolders] = useState(true);
  const [enableAIChat, setEnableAIChat] = useState(true);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    loadNotes();
    loadFolders();
    loadSettings();
  }, [refreshTrigger, folderId, searchQuery]);

  const loadSettings = async () => {
    const foldersEnabled = await getSetting('enableFolders');
    const aiChatEnabled = await getSetting('enableAIChat');
    if (foldersEnabled !== undefined) setEnableFolders(foldersEnabled);
    if (aiChatEnabled !== undefined) setEnableAIChat(aiChatEnabled);
  };

  const loadFolders = async () => {
    const allFolders = await getFolders();
    setFolders(allFolders);
  };

  const loadNotes = async () => {
    let allNotes: Note[];
    if (folderId) {
      allNotes = await getNotesByFolder(folderId);
    } else {
      allNotes = await getNotes();
    }
    
    const filtered = allNotes.filter(n => 
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    setNotes(filtered.sort((a, b) => b.timestamp - a.timestamp));
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (deleteConfirmId) {
      await deleteNote(deleteConfirmId);
      setDeleteConfirmId(null);
      loadNotes();
    }
  };

  const handleDownload = async (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');
      
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = `
        <div style="width: 210mm; min-height: 297mm; padding: 25mm; font-family: 'Times New Roman', serif; color: black; background: white; line-height: 1.6;">
          <h1 style="font-size: 28px; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; text-align: center;">${note.title || 'Note'}</h1>
          <div style="font-size: 14px; text-align: justify;">${note.content}</div>
        </div>
      `;
      tempDiv.style.width = '210mm';
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      document.body.appendChild(tempDiv);

      const canvas = await html2canvas(tempDiv, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const pdfImgHeight = (imgHeight * pdfWidth) / imgWidth;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfImgHeight);
      pdf.save(`${note.title || 'Note'}.pdf`);
      document.body.removeChild(tempDiv);
    } catch (error) {
      console.error('Error generating PDF:', error);
      const blob = new Blob([note.content.replace(/<[^>]*>/g, '')], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${note.title || 'Note'}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleAIChat = (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    navigate('/ai-chat', { state: { note } });
  };

  if (notes.length === 0) {
    return (
      <div className="py-12 text-center space-y-4">
        <div className="w-16 h-16 bg-zinc-200 rounded-full flex items-center justify-center mx-auto">
          <FileText className="w-8 h-8 text-zinc-400" />
        </div>
        <p className="text-zinc-500">No notes found in this folder.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {notes.map((note) => (
          <div
            key={note.id}
            onClick={() => onEdit(note)}
            className="group bg-white border border-zinc-200 rounded-3xl p-6 hover:border-zinc-300 transition-all cursor-pointer relative overflow-hidden flex flex-col h-64 shadow-sm hover:shadow-md"
            style={{ borderLeft: `6px solid ${note.color || themeColor}` }}
          >
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-zinc-900 truncate pr-6">{note.title}</h3>
              <div className="flex items-center space-x-1 transition-all">
                {enableAIChat && (
                  <button
                    onClick={(e) => handleAIChat(e, note)}
                    className="p-2 text-zinc-400 hover:text-blue-500 transition-colors"
                    title="Chat with AI"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={(e) => handleDownload(e, note)}
                  className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => handleDelete(e, note.id)}
                  className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div 
              className="text-zinc-600 text-sm line-clamp-6 flex-1 overflow-hidden prose prose-zinc prose-sm"
              dangerouslySetInnerHTML={{ __html: note.content }}
            />
            <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
              <div className="flex flex-col">
                <span>{new Date(note.timestamp).toLocaleDateString()}</span>
                {note.folderId && enableFolders && (
                  <span className="flex items-center space-x-1 mt-1 text-zinc-400">
                    <FolderIcon className="w-2 h-2" />
                    <span>{folders.find(f => f.id === note.folderId)?.name}</span>
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-1">
                <Edit2 className="w-3 h-3" />
                <span>Edit</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 p-6 rounded-2xl max-w-sm w-full animate-in fade-in zoom-in shadow-2xl">
            <h3 className="text-xl font-bold text-zinc-900 mb-2">Delete Note</h3>
            <p className="text-zinc-500 mb-6">Are you sure you want to delete this note? This action cannot be undone.</p>
            <div className="flex space-x-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
