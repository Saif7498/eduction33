import React, { useState, useEffect, useRef } from 'react';
import { Save, X, Bold, Italic, List, AlignLeft, AlignCenter, AlignRight, Type, Palette, Trash2, Download, Folder as FolderIcon, Printer } from 'lucide-react';
import { Note, saveNote, updateNote, deleteNote, getFolders, Folder } from '../lib/db';
import { cn } from '../lib/utils';

interface NoteEditorProps {
  note: Note | null;
  onClose: () => void;
  onSave: () => void;
  themeColor: string;
  currentFolderId?: string;
}

export default function NoteEditor({ note, onClose, onSave, themeColor, currentFolderId }: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [color, setColor] = useState(note?.color || '#ffffff');
  const [folderId, setFolderId] = useState(note?.folderId || currentFolderId || '');
  const [folders, setFolders] = useState<Folder[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && note) {
      editorRef.current.innerHTML = note.content;
    }
    loadFolders();
  }, [note]);

  const loadFolders = async () => {
    const allFolders = await getFolders();
    setFolders(allFolders);
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    setIsSaving(true);
    const htmlContent = editorRef.current?.innerHTML || '';
    
    if (note) {
      await updateNote(note.id, { title, content: htmlContent, color, folderId, timestamp: Date.now() });
    } else {
      const newNote: Note = {
        id: crypto.randomUUID(),
        title,
        content: htmlContent,
        timestamp: Date.now(),
        color,
        folderId,
      };
      await saveNote(newNote);
    }
    setIsSaving(false);
    onSave();
    onClose();
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const colors = [
    '#ffffff', '#fecaca', '#fef08a', '#bbf7d0', '#bfdbfe', '#ddd6fe', '#fbcfe8', '#f3f4f6'
  ];

  const handleDownload = async () => {
    if (!editorRef.current) return;
    
    const plainText = editorRef.current.innerText;
    const blob = new Blob([plainText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title || 'Note'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!editorRef.current) return;
    
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');
      
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = `
        <div style="width: 210mm; min-height: 297mm; padding: 25mm; font-family: 'Times New Roman', serif; color: black; background: white; line-height: 1.6;">
          <h1 style="font-size: 28px; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; text-align: center;">${title || 'Note'}</h1>
          <div style="font-size: 14px; text-align: justify;">${editorRef.current.innerHTML}</div>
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
      pdf.save(`${title || 'Note'}.pdf`);
      document.body.removeChild(tempDiv);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Downloading as text instead.');
      handleDownload();
    }
  };

  const handleDelete = async () => {
    if (note) {
      await deleteNote(note.id);
      onSave();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-zinc-50 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="bg-white border-b border-zinc-200 p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-4 flex-1">
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-500 transition-colors">
            <X className="w-6 h-6" />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note Title..."
            className="bg-transparent text-xl font-bold text-zinc-900 focus:outline-none flex-1"
          />
        </div>
        <div className="flex items-center space-x-2">
          {note && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-2 hover:bg-red-50 rounded-xl text-zinc-400 hover:text-red-500 transition-colors"
              title="Delete Note"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={handleDownloadPDF}
            className="p-2 hover:bg-zinc-100 rounded-xl text-zinc-500 transition-colors"
            title="Download as PDF"
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !title.trim()}
            className="flex items-center space-x-2 px-6 py-2 rounded-xl font-medium transition-all disabled:opacity-50 shadow-md"
            style={{ backgroundColor: themeColor, color: '#fff' }}
          >
            <Save className="w-5 h-5" />
            <span>{isSaving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border-b border-zinc-200 p-2 flex items-center space-x-1 overflow-x-auto no-scrollbar shadow-sm">
        <button onClick={() => execCommand('bold')} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Bold"><Bold className="w-4 h-4" /></button>
        <button onClick={() => execCommand('italic')} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Italic"><Italic className="w-4 h-4" /></button>
        <button onClick={() => execCommand('underline')} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Underline"><span className="underline font-bold">U</span></button>
        <div className="w-px h-6 bg-zinc-200 mx-1" />
        <button onClick={() => execCommand('insertUnorderedList')} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Bullet List"><List className="w-4 h-4" /></button>
        <div className="w-px h-6 bg-zinc-200 mx-1" />
        <button onClick={() => execCommand('justifyLeft')} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Align Left"><AlignLeft className="w-4 h-4" /></button>
        <button onClick={() => execCommand('justifyCenter')} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Align Center"><AlignCenter className="w-4 h-4" /></button>
        <button onClick={() => execCommand('justifyRight')} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Align Right"><AlignRight className="w-4 h-4" /></button>
        <div className="w-px h-6 bg-zinc-200 mx-1" />
        <select 
          onChange={(e) => execCommand('fontName', e.target.value)}
          className="bg-zinc-100 text-zinc-600 text-xs rounded-lg px-2 py-1 focus:outline-none"
        >
          <option value="sans-serif">Sans Serif</option>
          <option value="serif">Serif</option>
          <option value="monospace">Monospace</option>
          <option value="cursive">Cursive</option>
        </select>
        <select 
          onChange={(e) => execCommand('fontSize', e.target.value)}
          className="bg-zinc-100 text-zinc-600 text-xs rounded-lg px-2 py-1 focus:outline-none"
        >
          <option value="3">Normal</option>
          <option value="1">Small</option>
          <option value="5">Large</option>
          <option value="7">Huge</option>
        </select>
        <div className="w-px h-6 bg-zinc-200 mx-1" />
        <div className="flex items-center space-x-2 px-2">
          <FolderIcon className="w-4 h-4 text-zinc-400" />
          <select
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="bg-zinc-100 text-zinc-600 text-xs rounded-lg px-2 py-1 focus:outline-none max-w-[120px]"
          >
            <option value="">No Folder</option>
            {folders.map(f => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
        <button onClick={handlePrint} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600" title="Print"><Printer className="w-4 h-4" /></button>
        <div className="w-px h-6 bg-zinc-200 mx-1" />
        <div className="flex items-center space-x-1 px-2">
          {colors.map(c => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={cn(
                "w-6 h-6 rounded-full border-2 transition-all",
                color === c ? "border-zinc-400 scale-110" : "border-transparent hover:scale-105"
              )}
              style={{ backgroundColor: c }}
            />
          ))}
          <input 
            type="color" 
            value={color} 
            onChange={(e) => setColor(e.target.value)}
            className="w-6 h-6 rounded-full border border-zinc-200 cursor-pointer overflow-hidden p-0 bg-transparent"
            title="Custom Page Color"
          />
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-12 bg-zinc-100 flex justify-center no-scrollbar">
        <div 
          className="w-full max-w-[210mm] min-h-[297mm] bg-white rounded-sm shadow-[0_0_50px_rgba(0,0,0,0.1)] p-[20mm] text-zinc-900 focus:outline-none prose prose-zinc max-w-none font-serif"
          style={{ backgroundColor: color }}
        >
          <div
            ref={editorRef}
            contentEditable
            className="min-h-full focus:outline-none outline-none"
            onInput={(e) => setContent(e.currentTarget.innerHTML)}
          />
        </div>
      </div>
      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 p-6 rounded-2xl max-w-sm w-full animate-in fade-in zoom-in shadow-2xl">
            <h3 className="text-xl font-bold text-zinc-900 mb-2">Delete Note</h3>
            <p className="text-zinc-500 mb-6">Are you sure you want to delete this note? This action cannot be undone.</p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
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
