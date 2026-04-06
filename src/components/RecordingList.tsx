import React, { useState, useEffect, useRef } from 'react';
import { Recording, getRecordings, deleteRecording, updateRecording, getSetting, getFolders, Folder } from '../lib/db';
import { Play, Pause, Download, Share2, Trash2, Edit2, Languages, Scissors, Check, X, Volume2, VolumeX, FastForward, Wand2, Folder as FolderIcon, Move, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';
import { GoogleGenAI } from '@google/genai';
import { LANGUAGES } from '../constants';
import { useNavigate } from 'react-router-dom';

export default function RecordingList({ refreshTrigger, folderId }: { refreshTrigger: number, folderId: string | null }) {
  const navigate = useNavigate();
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [targetLanguage, setTargetLanguage] = useState('English');
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [isMovingId, setIsMovingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  
  // Feature Toggles
  const [enableTranslation, setEnableTranslation] = useState(true);
  const [enableSharing, setEnableSharing] = useState(true);
  const [enableCutting, setEnableCutting] = useState(true);
  const [enableSpeedControl, setEnableSpeedControl] = useState(true);
  const [enableRename, setEnableRename] = useState(true);
  const [enableAIEdit, setEnableAIEdit] = useState(true);
  const [enableFolders, setEnableFolders] = useState(true);
  const [enableAIChat, setEnableAIChat] = useState(true);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Trim State
  const [trimmingId, setTrimmingId] = useState<string | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);

  // Translation Edit State
  const [editingTranslationId, setEditingTranslationId] = useState<string | null>(null);
  const [editTranslationText, setEditTranslationText] = useState('');

  // AI Magic Edit State
  const [aiEditingId, setAiEditingId] = useState<string | null>(null);
  const [aiEditPrompt, setAiEditPrompt] = useState('');
  const [isAiEditing, setIsAiEditing] = useState(false);

  useEffect(() => {
    loadRecordings();
    loadSettings();
    loadFolders();
  }, [refreshTrigger, folderId]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
      audioRef.current.playbackRate = playbackRate;
    }
  }, [isMuted, playbackRate]);

  const loadSettings = async () => {
    const color = await getSetting('themeColor');
    const trans = await getSetting('enableTranslation');
    const share = await getSetting('enableSharing');
    const cut = await getSetting('enableCutting');
    const speed = await getSetting('enableSpeedControl');
    const rename = await getSetting('enableRename');
    const aiEdit = await getSetting('enableAIEdit');
    const foldersEnabled = await getSetting('enableFolders');
    const aiChatEnabled = await getSetting('enableAIChat');
    
    if (color) setThemeColor(color);
    if (trans !== undefined) setEnableTranslation(trans);
    if (share !== undefined) setEnableSharing(share);
    if (cut !== undefined) setEnableCutting(cut);
    if (speed !== undefined) setEnableSpeedControl(speed);
    if (rename !== undefined) setEnableRename(rename);
    if (aiEdit !== undefined) setEnableAIEdit(aiEdit);
    if (foldersEnabled !== undefined) setEnableFolders(foldersEnabled);
    if (aiChatEnabled !== undefined) setEnableAIChat(aiChatEnabled);
  };

  const loadFolders = async () => {
    const allFolders = await getFolders();
    setFolders(allFolders);
  };

  const loadRecordings = async () => {
    const recs = await getRecordings();
    let filtered = recs;
    if (folderId) {
      filtered = recs.filter(r => r.folderId === folderId);
    }
    setRecordings(filtered.sort((a, b) => b.timestamp - a.timestamp));
  };

  const handleMoveRecording = async (recId: string, targetFolderId: string | null) => {
    await updateRecording(recId, { folderId: targetFolderId || undefined });
    setIsMovingId(null);
    loadRecordings();
  };

  const handlePlay = (recording: Recording) => {
    if (playingId === recording.id) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const url = URL.createObjectURL(recording.blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.muted = isMuted;
      audio.playbackRate = playbackRate;
      
      // Handle Trim
      const start = recording.trimStart || 0;
      const end = recording.trimEnd || recording.duration;
      
      audio.currentTime = start;
      audio.play();
      setPlayingId(recording.id);
      
      const checkTrimInterval = setInterval(() => {
        if (audio.currentTime >= end) {
          audio.pause();
          setPlayingId(null);
          clearInterval(checkTrimInterval);
        }
      }, 100);

      audio.onended = () => {
        setPlayingId(null);
        URL.revokeObjectURL(url);
        clearInterval(checkTrimInterval);
      };
    }
  };

  const toggleSpeed = () => {
    const speeds = [1, 1.5, 2, 0.5];
    const currentIndex = speeds.indexOf(playbackRate);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setPlaybackRate(nextSpeed);
  };

  const handleDelete = async (id: string) => {
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (deleteConfirmId) {
      await deleteRecording(deleteConfirmId);
      if (playingId === deleteConfirmId) {
        audioRef.current?.pause();
        setPlayingId(null);
      }
      loadRecordings();
      setDeleteConfirmId(null);
    }
  };

  const handleDownload = (recording: Recording) => {
    const url = URL.createObjectURL(recording.blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `${recording.name}.webm`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleShare = async (recording: Recording) => {
    try {
      const file = new File([recording.blob], `${recording.name}.webm`, { type: 'audio/webm' });
      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: recording.name,
          text: 'Check out my audio recording!',
          files: [file],
        });
      } else {
        setErrorMsg('Sharing is not supported on this device or browser.');
      }
    } catch (error) {
      console.error('Error sharing:', error);
      setErrorMsg('Sharing failed or is not supported on this device.');
    }
  };

  const startEdit = (recording: Recording) => {
    setEditingId(recording.id);
    setEditName(recording.name);
  };

  const saveEdit = async (id: string) => {
    if (editName.trim()) {
      await updateRecording(id, { name: editName.trim() });
      loadRecordings();
    }
    setEditingId(null);
  };

  const startTrim = (recording: Recording) => {
    setTrimmingId(recording.id);
    setTrimStart(recording.trimStart || 0);
    setTrimEnd(recording.trimEnd || recording.duration);
  };

  const saveTrim = async (recording: Recording) => {
    if (trimStart >= trimEnd) {
      setErrorMsg('Start time must be less than end time.');
      return;
    }
    await updateRecording(recording.id, { trimStart, trimEnd });
    setTrimmingId(null);
    loadRecordings();
  };

  const startEditTranslation = (rec: Recording) => {
    setEditingTranslationId(rec.id);
    setEditTranslationText(rec.translatedText || '');
  };

  const saveTranslationEdit = async (id: string) => {
    await updateRecording(id, { translatedText: editTranslationText });
    setEditingTranslationId(null);
    loadRecordings();
  };

  const handleAIMagicEdit = async (recording: Recording) => {
    if (!navigator.onLine) {
      setErrorMsg('Aap ka internet band hai. AI Edit ke liye internet zaroori hai.');
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      setErrorMsg('AI API key is missing. Please configure GEMINI_API_KEY in your deployment environment (e.g., Netlify).');
      return;
    }
    if (!aiEditPrompt.trim()) return;

    setIsAiEditing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Here is a transcribed text:\n\n"${recording.translatedText}"\n\nPlease edit this text according to the following instruction: "${aiEditPrompt}".\n\nReturn ONLY the edited text, without any additional comments or formatting.`,
      });

      const newText = response.text;
      await updateRecording(recording.id, { translatedText: newText });
      loadRecordings();
      setAiEditingId(null);
      setAiEditPrompt('');
    } catch (error) {
      console.error('AI Edit error:', error);
      setErrorMsg('Failed to apply AI edit. Please try again.');
    } finally {
      setIsAiEditing(false);
    }
  };

  const handleTranslate = async (recording: Recording) => {
    if (!navigator.onLine) {
      setErrorMsg('Aap ka internet band hai. Translation ke liye internet zaroori hai.');
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      setErrorMsg('AI API key is missing. Please configure GEMINI_API_KEY in your deployment environment (e.g., Netlify).');
      return;
    }

    setTranslatingId(recording.id);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const reader = new FileReader();
      reader.readAsDataURL(recording.blob);
      reader.onloadend = async () => {
        const base64data = reader.result as string;
        const base64String = base64data.split(',')[1];

        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: recording.blob.type || 'audio/webm',
                  data: base64String,
                },
              },
              {
                text: `Please transcribe this audio and translate it to ${targetLanguage}. Return ONLY the translated text.`,
              },
            ],
          },
        });

        const translatedText = response.text;
        await updateRecording(recording.id, { translatedText });
        loadRecordings();
        setTranslatingId(null);
      };
    } catch (error) {
      console.error('Translation error:', error);
      setErrorMsg('Failed to call the AI API. Please try again.');
      setTranslatingId(null);
    }
  };

  const handleAIChat = (rec: Recording) => {
    // We pass the transcription as a note context
    const noteContext = {
      id: rec.id,
      title: rec.name,
      content: rec.translatedText || "No transcription available.",
      timestamp: rec.timestamp,
      folderId: rec.folderId
    };
    navigate('/ai-chat', { state: { note: noteContext } });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (recordings.length === 0) {
    return (
      <div className="text-center text-zinc-500 py-12">
        <p>No recordings yet. Start recording above!</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto mt-8 space-y-4 relative">
      <h2 className="text-xl font-semibold text-zinc-900 mb-4">Your Recordings</h2>
      
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-500 px-4 py-3 rounded-xl flex items-center justify-between mb-4">
          <p className="text-sm">{errorMsg}</p>
          <button onClick={() => setErrorMsg(null)} className="text-red-500 hover:text-red-400">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {recordings.map((rec) => (
        <div key={rec.id} className="bg-zinc-100 rounded-2xl p-4 shadow-md border border-zinc-300/50 transition-all hover:border-zinc-600">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3 flex-1">
              <button
                onClick={() => handlePlay(rec)}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0"
                style={{ backgroundColor: `${themeColor}1a`, color: themeColor }}
              >
                {playingId === rec.id ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
              </button>
              
              {playingId === rec.id && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 bg-zinc-100 hover:bg-zinc-200 text-zinc-500"
                    title={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  {enableSpeedControl && (
                    <button
                      onClick={toggleSpeed}
                      className="h-8 px-2 rounded-full flex items-center justify-center transition-colors shrink-0 bg-zinc-100 hover:bg-zinc-200 text-zinc-500 text-xs font-medium"
                      title="Playback Speed"
                    >
                      {playbackRate}x
                    </button>
                  )}
                </div>
              )}
              
              <div className="flex-1 min-w-0">
                {editingId === rec.id ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="bg-white text-zinc-900 px-2 py-1 rounded-md text-sm w-full border border-zinc-600 focus:outline-none focus:border-red-500"
                      autoFocus
                      onKeyDown={(e) => e.key === 'Enter' && saveEdit(rec.id)}
                    />
                    <button onClick={() => saveEdit(rec.id)} className="text-green-500 hover:text-green-400">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditingId(null)} className="text-zinc-500 hover:text-zinc-600">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <h3 className="text-zinc-900 font-medium truncate">{rec.name}</h3>
                    {enableRename && (
                      <button onClick={() => startEdit(rec)} className="text-zinc-500 hover:text-zinc-600 shrink-0">
                        <Edit2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
                <div className="text-xs text-zinc-500 flex items-center space-x-2 mt-1">
                  <span>{new Date(rec.timestamp).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>{formatTime(rec.duration)}</span>
                  {rec.folderId && enableFolders && (
                    <>
                      <span>•</span>
                      <span className="flex items-center space-x-1 text-zinc-500">
                        <FolderIcon className="w-3 h-3" />
                        <span>{folders.find(f => f.id === rec.folderId)?.name || 'Unknown Folder'}</span>
                      </span>
                    </>
                  )}
                  {(rec.trimStart !== undefined || rec.trimEnd !== undefined) && (
                    <>
                      <span>•</span>
                      <span className="text-red-400">Trimmed</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              {enableFolders && (
                <button 
                  onClick={() => setIsMovingId(isMovingId === rec.id ? null : rec.id)} 
                  className="p-2 text-zinc-500 hover:text-zinc-900 transition-colors" 
                  title="Move to Folder"
                >
                  <Move className="w-4 h-4" />
                </button>
              )}
              {enableCutting && (
                <button onClick={() => startTrim(rec)} className="p-2 text-zinc-500 hover:text-zinc-900 transition-colors" title="Cut/Edit">
                  <Scissors className="w-4 h-4" />
                </button>
              )}
              {enableSharing && (
                <>
                  <button onClick={() => handleDownload(rec)} className="p-2 text-zinc-500 hover:text-zinc-900 transition-colors" title="Download">
                    <Download className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleShare(rec)} className="p-2 text-zinc-500 hover:text-zinc-900 transition-colors" title="Share">
                    <Share2 className="w-4 h-4" />
                  </button>
                </>
              )}
              <button onClick={() => handleDelete(rec.id)} className="p-2 text-zinc-500 hover:text-red-500 transition-colors" title="Delete">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Move to Folder UI */}
          {isMovingId === rec.id && (
            <div className="mt-3 p-3 bg-white rounded-xl border border-zinc-300 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Move to Folder</span>
                <button onClick={() => setIsMovingId(null)} className="text-zinc-500 hover:text-zinc-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleMoveRecording(rec.id, null)}
                  className={cn(
                    "px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left flex items-center space-x-2",
                    !rec.folderId ? "bg-zinc-100 text-zinc-900" : "bg-zinc-50 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  )}
                >
                  <FolderIcon className="w-3 h-3" />
                  <span>Main Storage</span>
                </button>
                {folders.map(folder => (
                  <button
                    key={folder.id}
                    onClick={() => handleMoveRecording(rec.id, folder.id)}
                    className={cn(
                      "px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left flex items-center space-x-2",
                      rec.folderId === folder.id ? "bg-zinc-100 text-zinc-900" : "bg-zinc-50 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                    )}
                  >
                    <FolderIcon className="w-3 h-3" style={{ color: themeColor }} />
                    <span className="truncate">{folder.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Trim UI */}
          {trimmingId === rec.id && (
            <div className="mt-3 p-3 bg-white rounded-xl border border-zinc-300">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Trim Recording</span>
                <div className="flex space-x-2">
                  <button onClick={() => saveTrim(rec)} className="text-green-500 hover:text-green-400 text-xs flex items-center">
                    <Check className="w-3 h-3 mr-1" /> Save
                  </button>
                  <button onClick={() => setTrimmingId(null)} className="text-zinc-500 hover:text-zinc-600 text-xs flex items-center">
                    <X className="w-3 h-3 mr-1" /> Cancel
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <span className="text-xs text-zinc-500 w-10">Start</span>
                  <input 
                    type="range" 
                    min="0" 
                    max={rec.duration} 
                    value={trimStart} 
                    onChange={(e) => setTrimStart(Number(e.target.value))}
                    className="flex-1 accent-red-500"
                  />
                  <span className="text-xs text-zinc-600 w-10 text-right">{formatTime(trimStart)}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-xs text-zinc-500 w-10">End</span>
                  <input 
                    type="range" 
                    min="0" 
                    max={rec.duration} 
                    value={trimEnd} 
                    onChange={(e) => setTrimEnd(Number(e.target.value))}
                    className="flex-1 accent-red-500"
                  />
                  <span className="text-xs text-zinc-600 w-10 text-right">{formatTime(trimEnd)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Translation Section */}
          {enableTranslation && (
            <div className="mt-3 pt-3 border-t border-zinc-300/50">
              {rec.translatedText ? (
                <div className="bg-white/50 p-3 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Translation</span>
                    <div className="flex items-center space-x-2">
                      {enableAIChat && (
                        <button onClick={() => handleAIChat(rec)} className="text-blue-400 hover:text-blue-300 transition-colors" title="Chat with AI about this">
                          <MessageSquare className="w-3 h-3" />
                        </button>
                      )}
                      {enableAIEdit && (
                        <button onClick={() => setAiEditingId(aiEditingId === rec.id ? null : rec.id)} className="text-purple-400 hover:text-purple-300 transition-colors" title="AI Magic Edit">
                          <Wand2 className="w-3 h-3" />
                        </button>
                      )}
                      <button onClick={() => startEditTranslation(rec)} className="text-zinc-500 hover:text-zinc-600" title="Edit Text">
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button 
                        onClick={() => {
                          const blob = new Blob([rec.translatedText || ''], { type: 'text/plain' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${rec.name}_translation.txt`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="text-zinc-500 hover:text-zinc-600"
                        title="Download Text"
                      >
                        <Download className="w-3 h-3" />
                      </button>
                      <button onClick={() => updateRecording(rec.id, { translatedText: undefined }).then(loadRecordings)} className="text-zinc-500 hover:text-zinc-600" title="Remove Translation">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {editingTranslationId === rec.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={editTranslationText}
                        onChange={(e) => setEditTranslationText(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-300 rounded-lg p-2 text-sm text-zinc-600 focus:outline-none focus:border-red-500 min-h-[100px]"
                      />
                      <div className="flex justify-end space-x-2">
                        <button onClick={() => setEditingTranslationId(null)} className="text-xs text-zinc-500 hover:text-zinc-600">Cancel</button>
                        <button onClick={() => saveTranslationEdit(rec.id)} className="text-xs text-green-500 hover:text-green-400">Save</button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-wrap">{rec.translatedText}</p>
                      
                      {aiEditingId === rec.id && (
                        <div className="bg-zinc-50/50 p-3 rounded-lg border border-purple-500/30">
                          <div className="flex items-center space-x-2 mb-2">
                            <Wand2 className="w-4 h-4 text-purple-400" />
                            <span className="text-xs font-medium text-purple-400">AI Magic Edit</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input 
                              type="text"
                              value={aiEditPrompt}
                              onChange={(e) => setAiEditPrompt(e.target.value)}
                              placeholder="e.g. Remove filler words, make it professional..."
                              className="flex-1 bg-white border border-zinc-300 text-zinc-600 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-purple-500"
                              onKeyDown={(e) => e.key === 'Enter' && handleAIMagicEdit(rec)}
                            />
                            <button
                              onClick={() => handleAIMagicEdit(rec)}
                              disabled={isAiEditing || !aiEditPrompt.trim()}
                              className="bg-purple-600 hover:bg-purple-500 text-zinc-900 text-xs px-4 py-2 rounded-lg transition-colors disabled:opacity-50 font-medium"
                            >
                              {isAiEditing ? 'Editing...' : 'Apply'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <select 
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="bg-white border border-zinc-300 text-zinc-600 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-red-500 w-32"
                  >
                    {LANGUAGES.map(lang => (
                      <option key={lang} value={lang} className="bg-white text-zinc-900">{lang}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleTranslate(rec)}
                    disabled={translatingId === rec.id || !targetLanguage.trim()}
                    className="flex items-center space-x-1.5 bg-zinc-200 hover:bg-zinc-600 text-zinc-900 text-xs px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>{translatingId === rec.id ? 'Translating...' : 'Translate'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 p-6 rounded-2xl max-w-sm w-full animate-in fade-in zoom-in">
            <h3 className="text-xl font-bold text-zinc-900 mb-2">Delete Recording</h3>
            <p className="text-zinc-500 mb-6">Are you sure you want to delete this recording? This action cannot be undone.</p>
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
    </div>
  );
}
