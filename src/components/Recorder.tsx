import React, { useState, useRef, useEffect } from 'react';
import { Mic, Pause, Play, Square, MicOff, Upload, Folder as FolderIcon, Plus, Check, X, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { saveRecording, getSetting, getFolders, saveFolder, deleteFolder, Folder } from '../lib/db';

export default function Recorder({ onRecordingComplete, folderId, onFolderSelect }: { onRecordingComplete: () => void, folderId: string | null, onFolderSelect: (id: string | null) => void }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0);
  const [duration, setDuration] = useState(0);
  const durationRef = useRef(0);
  const [themeColor, setThemeColor] = useState('#ef4444');
  const [folderName, setFolderName] = useState<string | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [showFolderSelector, setShowFolderSelector] = useState(false);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [deleteConfirmFolder, setDeleteConfirmFolder] = useState<{id: string, name: string} | null>(null);
  const [enableFolders, setEnableFolders] = useState(true);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  const [labelTapToRecord, setLabelTapToRecord] = useState('Tap to record');
  const [labelRecording, setLabelRecording] = useState('Recording...');
  const [labelPaused, setLabelPaused] = useState('Paused');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  useEffect(() => {
    const loadSettings = async () => {
      const color = await getSetting('themeColor');
      const foldersEnabled = await getSetting('enableFolders');
      const lTap = await getSetting('labelTapToRecord');
      const lRec = await getSetting('labelRecording');
      const lPau = await getSetting('labelPaused');

      if (color) setThemeColor(color);
      if (foldersEnabled !== undefined) setEnableFolders(foldersEnabled);
      if (lTap) setLabelTapToRecord(lTap);
      if (lRec) setLabelRecording(lRec);
      if (lPau) setLabelPaused(lPau);
    };
    loadSettings();
    loadFolders();
  }, []);

  const loadFolders = async () => {
    const allFolders = await getFolders();
    setFolders(allFolders);
  };

  useEffect(() => {
    if (folderId) {
      const folder = folders.find(f => f.id === folderId);
      setFolderName(folder ? folder.name : null);
    } else {
      setFolderName(null);
    }
  }, [folderId, folders]);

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
    onFolderSelect(folder.id);
  };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    
    audio.onloadedmetadata = async () => {
      let audioDuration = audio.duration;
      if (!isFinite(audioDuration)) audioDuration = 0;
      
      const id = crypto.randomUUID();
      await saveRecording({
        id,
        name: file.name.replace(/\.[^/.]+$/, "") || `Uploaded Audio ${new Date().toLocaleString()}`,
        blob: file,
        duration: audioDuration,
        timestamp: Date.now(),
        folderId: folderId || undefined,
      });
      URL.revokeObjectURL(url);
      onRecordingComplete();

      const location = folderName ? `"${folderName}" folder` : "Main storage";
      setSuccessMsg(`Aap ki recording ${location} me save ho gaya hai. Ab aap edit, download aur share feature ka upyog kar sakte hain.`);
      setTimeout(() => setSuccessMsg(null), 6000);
      
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    
    audio.src = url;
    audio.load();
  };

  const startRecording = async () => {
    try {
      setErrorMsg(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const id = crypto.randomUUID();
        await saveRecording({
          id,
          name: `Recording ${new Date().toLocaleString()}`,
          blob,
          duration: durationRef.current,
          timestamp: Date.now(),
          folderId: folderId || undefined,
        });
        chunksRef.current = [];
        setDuration(0);
        onRecordingComplete();
        
        const location = folderName ? `"${folderName}" folder` : "Main storage";
        setSuccessMsg(`Aap ki recording ${location} me save ho gaya hai. Ab aap edit, download aur share feature ka upyog kar sakte hain.`);
        setTimeout(() => setSuccessMsg(null), 6000);
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setIsPaused(false);
      updateVisualizer();

      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setErrorMsg('Could not access microphone. Please ensure permissions are granted.');
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      setVolume(0);
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
      updateVisualizer();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      setVolume(0);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.error);
      }
    }
  };

  const toggleMute = () => {
    if (streamRef.current) {
      const audioTracks = streamRef.current.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = isMuted; // If currently muted, enable it. If not muted, disable it.
      });
      setIsMuted(!isMuted);
    }
  };

  const updateVisualizer = () => {
    if (!analyserRef.current || isPaused) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const average = sum / dataArray.length;
    setVolume(average);

    animationFrameRef.current = requestAnimationFrame(updateVisualizer);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.error);
      }
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const visualizerScale = 1 + (volume / 255) * 0.5;
  const visualizerOpacity = 0.2 + (volume / 255) * 0.8;

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white rounded-3xl shadow-2xl w-full max-w-md mx-auto relative overflow-visible">
      {errorMsg && (
        <div className="absolute top-4 left-4 right-4 z-20 bg-red-500/10 border border-red-500/50 text-red-500 px-4 py-2 rounded-xl flex items-center justify-between animate-in fade-in slide-in-from-top-2">
          <p className="text-xs">{errorMsg}</p>
          <button onClick={() => setErrorMsg(null)} className="text-red-500 hover:text-red-400 ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {successMsg && (
        <div className="absolute top-4 left-4 right-4 z-20 bg-green-500/10 border border-green-500/50 text-green-500 px-4 py-2 rounded-xl flex items-center justify-between animate-in fade-in slide-in-from-top-2">
          <p className="text-xs leading-tight">{successMsg}</p>
          <button onClick={() => setSuccessMsg(null)} className="text-green-500 hover:text-green-400 ml-2 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* Visualizer Ring */}
      <div
        className={cn(
          "absolute w-48 h-48 rounded-full transition-all duration-75 ease-out pointer-events-none",
          isRecording && !isPaused ? "opacity-50" : "opacity-0"
        )}
        style={{
          backgroundColor: themeColor,
          transform: `scale(${visualizerScale})`,
          opacity: isRecording && !isPaused ? visualizerOpacity : 0,
          boxShadow: `0 0 ${volume}px ${themeColor}80`,
        }}
      />

      <div className="z-10 flex flex-col items-center space-y-6">
        {folderName && (
          <div className="flex items-center space-x-2 px-3 py-1 bg-zinc-100 rounded-full border border-zinc-300 animate-in fade-in zoom-in">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: themeColor }} />
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Saving to: {folderName}</span>
          </div>
        )}
        <div className="text-4xl font-mono font-bold text-zinc-900 tracking-wider">
          {formatTime(duration)}
        </div>

        <div className="flex items-center space-x-6">
          {!isRecording ? (
            <>
              {enableFolders && (
                <div className="relative">
                  <button
                    onClick={() => setShowFolderSelector(!showFolderSelector)}
                    className="w-12 h-12 bg-zinc-100 hover:bg-zinc-200 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-900 transition-all shadow-lg"
                    title="Select Folder"
                  >
                    <FolderIcon className="w-5 h-5" />
                  </button>
                  
                  {showFolderSelector && (
                    <div className="absolute bottom-full left-0 mb-4 w-56 bg-white border border-zinc-200 rounded-2xl shadow-2xl p-2 animate-in fade-in slide-in-from-bottom-2 z-30">
                      <div className="max-h-48 overflow-y-auto no-scrollbar space-y-1 mb-2">
                        <button
                          onClick={() => {
                            onFolderSelect(null);
                            setShowFolderSelector(false);
                          }}
                          className={cn(
                            "w-full text-left px-3 py-2 rounded-xl text-sm transition-colors flex items-center justify-between",
                            folderId === null ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                          )}
                        >
                          <span>All Recordings</span>
                          {folderId === null && <Check className="w-4 h-4" />}
                        </button>
                        {folders.map(f => (
                          <div key={f.id} className="group flex items-center space-x-1">
                            <button
                              onClick={() => {
                                onFolderSelect(f.id);
                                setShowFolderSelector(false);
                              }}
                              className={cn(
                                "flex-1 text-left px-3 py-2 rounded-xl text-sm transition-colors flex items-center justify-between",
                                folderId === f.id ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                              )}
                            >
                              <span className="truncate">{f.name}</span>
                              {folderId === f.id && <Check className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                setDeleteConfirmFolder({ id: f.id, name: f.name });
                              }}
                              className="p-2 text-zinc-500 hover:text-red-500 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                      
                      <div className="pt-2 border-t border-zinc-200">
                        {isAddingFolder ? (
                          <div className="flex items-center space-x-2">
                            <input
                              type="text"
                              value={newFolderName}
                              onChange={(e) => setNewFolderName(e.target.value)}
                              placeholder="New folder..."
                              className="flex-1 bg-zinc-50 border border-zinc-300 rounded-lg px-2 py-1 text-xs text-zinc-900 focus:outline-none"
                              autoFocus
                              onKeyDown={(e) => e.key === 'Enter' && handleAddFolder()}
                            />
                            <button onClick={handleAddFolder} className="text-green-500 hover:text-green-400"><Check className="w-4 h-4" /></button>
                            <button onClick={() => setIsAddingFolder(false)} className="text-zinc-500 hover:text-zinc-500"><X className="w-4 h-4" /></button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setIsAddingFolder(true)}
                            className="w-full flex items-center space-x-2 px-3 py-2 text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Create New Folder</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={startRecording}
                className="w-20 h-20 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-lg relative z-10"
                style={{ backgroundColor: themeColor, boxShadow: `0 10px 15px -3px ${themeColor}4d` }}
              >
                <Mic className="w-8 h-8 text-zinc-900" />
              </button>

              <div className="relative">
                <input 
                  type="file" 
                  accept="audio/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-12 h-12 bg-zinc-100 hover:bg-zinc-200 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-900 transition-all shadow-lg"
                  title="Upload Audio"
                >
                  <Upload className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <>
              {isPaused ? (
                <button
                  onClick={resumeRecording}
                  className="w-16 h-16 bg-zinc-200 hover:bg-zinc-600 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
                >
                  <Play className="w-6 h-6 text-zinc-900" />
                </button>
              ) : (
                <button
                  onClick={pauseRecording}
                  className="w-16 h-16 bg-zinc-200 hover:bg-zinc-600 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
                >
                  <Pause className="w-6 h-6 text-zinc-900" />
                </button>
              )}

              <button
                onClick={stopRecording}
                className="w-20 h-20 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-lg"
                style={{ backgroundColor: themeColor, boxShadow: `0 10px 15px -3px ${themeColor}4d` }}
              >
                <Square className="w-8 h-8 text-zinc-900" />
              </button>

              <button
                onClick={toggleMute}
                className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95",
                  !isMuted ? "bg-zinc-200 hover:bg-zinc-600 text-zinc-900" : ""
                )}
                style={isMuted ? { backgroundColor: `${themeColor}33`, color: themeColor } : {}}
              >
                {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </button>
            </>
          )}
        </div>
        
        <div className="text-zinc-500 text-sm font-medium h-6">
          {isRecording ? (isPaused ? labelPaused : labelRecording) : labelTapToRecord}
        </div>
      </div>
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
                onClick={async () => {
                  await deleteFolder(deleteConfirmFolder.id);
                  if (folderId === deleteConfirmFolder.id) onFolderSelect(null);
                  loadFolders();
                  setDeleteConfirmFolder(null);
                }}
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
