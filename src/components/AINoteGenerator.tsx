import React, { useState, useEffect } from 'react';
import { X, Send, Loader2, Save, Download, Folder as FolderIcon, Copy, Check, Camera, Image as ImageIcon, Volume2, VolumeX, FileText, Paperclip } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { Note, saveNote, getFolders, saveFolder, Folder, getSetting } from '../lib/db';
import { cn } from '../lib/utils';
import AdPlaceholder from './AdPlaceholder';

interface AINoteGeneratorProps {
  onClose: () => void;
  onSave: () => void;
  themeColor: string;
}

export default function AINoteGenerator({ onClose, onSave, themeColor }: AINoteGeneratorProps) {
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [file, setFile] = useState<{ name: string, data: string, mimeType: string } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [enableAutoLanguage, setEnableAutoLanguage] = useState(true);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadSettings = async () => {
      const autoLang = await getSetting('enableAutoLanguage');
      if (autoLang !== undefined) setEnableAutoLanguage(autoLang);
    };
    loadSettings();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const data = reader.result as string;
        if (uploadedFile.type.startsWith('image/')) {
          setImage(data);
          setFile(null);
        } else if (uploadedFile.type === 'application/pdf') {
          setFile({
            name: uploadedFile.name,
            data: data,
            mimeType: uploadedFile.type
          });
          setImage(null);
        }
      };
      reader.readAsDataURL(uploadedFile);
    }
  };

  const toggleAudio = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      const textToSpeak = result.replace(/<[^>]*>/g, ''); // Remove HTML tags
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      // Select a clear male voice
      const voices = window.speechSynthesis.getVoices();
      const maleVoice = voices.find(voice => 
        voice.name.toLowerCase().includes('male') || 
        voice.name.toLowerCase().includes('guy') ||
        voice.name.toLowerCase().includes('david') ||
        voice.name.toLowerCase().includes('mark')
      );
      
      if (maleVoice) {
        utterance.voice = maleVoice;
      }
      
      utterance.rate = playbackRate;
      utterance.pitch = 1.0;
      
      utterance.onend = () => setIsPlaying(false);
      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
    }
  };

  // Cleanup audio on unmount
  React.useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(result.replace(/<[^>]*>/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateNote = async () => {
    if (!prompt.trim()) return;
    if (!navigator.onLine) {
      setResult('Aap ka internet band hai. AI Note generate karne ke liye internet zaroori hai.');
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      setResult('AI API key is missing. Please configure GEMINI_API_KEY in your deployment environment (e.g., Netlify).');
      return;
    }
    setIsGenerating(true);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("API Key is missing. Please configure GEMINI_API_KEY in Netlify environment variables.");
      }
      const ai = new GoogleGenAI({ apiKey });
      
      let contents: any = `Create a professional, well-formatted document about: ${prompt}. 
        Use HTML tags like <h1>, <h2>, <p>, <ul>, <li>, <strong>, and <em>. 
        Make it look like a high-quality report or article. 
        Return ONLY the HTML content inside a <div>.
        ${enableAutoLanguage ? "IMPORTANT: Detect the language of the user's prompt and respond in that SAME language." : ""}`;

      if (image) {
        const base64Data = image.split(',')[1];
        const mimeType = image.split(';')[0].split(':')[1];
        contents = {
          parts: [
            { text: contents },
            { inlineData: { data: base64Data, mimeType } }
          ]
        };
      } else if (file) {
        const base64Data = file.data.split(',')[1];
        contents = {
          parts: [
            { text: contents },
            { inlineData: { data: base64Data, mimeType: file.mimeType } }
          ]
        };
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contents,
        config: {
          systemInstruction: "You are an expert document creator. You generate beautiful, well-structured HTML content that looks like a professional Microsoft Word document.",
        }
      });
      setResult(response.text || 'Failed to generate note.');
    } catch (error) {
      console.error('AI Error:', error);
      setResult('Error generating note. Please check your connection.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!result) return;
    setIsSaving(true);
    try {
      // Ensure "AI Notes" folder exists
      const folders = await getFolders();
      let aiFolder = folders.find(f => f.name === 'AI Notes');
      
      if (!aiFolder) {
        aiFolder = {
          id: crypto.randomUUID(),
          name: 'AI Notes',
          timestamp: Date.now(),
        };
        await saveFolder(aiFolder);
      }

      const newNote: Note = {
        id: crypto.randomUUID(),
        title: prompt.length > 30 ? prompt.substring(0, 30) + '...' : prompt,
        content: result,
        timestamp: Date.now(),
        color: '#ffffff', // Default to white for professional look
        folderId: aiFolder.id,
      };
      await saveNote(newNote);
      onSave();
      onClose();
    } catch (error) {
      console.error('Save error:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!result) return;
    
    const blob = new Blob([result], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AI_Note_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadImage = async () => {
    if (!result) return;
    
    try {
      const { default: html2canvas } = await import('html2canvas');
      
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = `
        <div style="width: 210mm; padding: 25mm; font-family: 'Times New Roman', serif; color: black; background: white; line-height: 1.6;">
          <h1 style="font-size: 28px; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; text-align: center;">AI Generated Note</h1>
          <p style="font-size: 12px; color: #666; margin-bottom: 20px; text-align: center;">Topic: ${prompt}</p>
          <div style="font-size: 14px; text-align: justify; white-space: pre-wrap;">${result}</div>
        </div>
      `;
      tempDiv.style.width = '210mm';
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      document.body.appendChild(tempDiv);

      const canvas = await html2canvas(tempDiv, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `AI_Note_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      document.body.removeChild(tempDiv);
    } catch (error) {
      console.error('Error generating Image:', error);
      alert('Failed to generate Image. Downloading as text instead.');
      handleDownload();
    }
  };

  const handleDownloadPDF = async () => {
    if (!result) return;
    
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');
      
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = `
        <div style="width: 210mm; min-height: 297mm; padding: 25mm; font-family: 'Times New Roman', serif; color: black; background: white; line-height: 1.6;">
          <h1 style="font-size: 28px; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 10px; text-align: center;">AI Generated Note</h1>
          <p style="font-size: 12px; color: #666; margin-bottom: 20px; text-align: center;">Topic: ${prompt}</p>
          <div style="font-size: 14px; text-align: justify; white-space: pre-wrap;">${result}</div>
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
      pdf.save(`AI_Note_${Date.now()}.pdf`);
      document.body.removeChild(tempDiv);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Downloading as text instead.');
      handleDownload();
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white border border-zinc-200 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
          <div className="flex items-center space-x-3">
            <div>
              <h2 className="text-xl font-bold text-zinc-900">AI Note Generator</h2>
              <p className="text-xs text-zinc-500">Let AI help you write your notes</p>
              <div className="flex items-center space-x-2 mt-1">
                <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">Voice Speed:</span>
                <select 
                  value={playbackRate} 
                  onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                  className="text-[10px] bg-zinc-100 border-none rounded-md px-1.5 py-0.5 focus:ring-0 font-bold"
                >
                  {[1, 1.5, 1.75, 2, 2.2, 2.5, 2.75, 3].map(speed => (
                    <option key={speed} value={speed}>{speed}x</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-400 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
          {!result ? (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-zinc-500">What should the note be about?</label>
              
              {image && (
                <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-zinc-200">
                  <img src={image} alt="Uploaded" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => setImage(null)}
                    className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {file && (
                <div className="relative w-full p-4 bg-zinc-50 rounded-2xl border border-zinc-200 flex items-center space-x-3">
                  <FileText className="w-8 h-8 text-zinc-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{file.name}</p>
                    <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold">PDF Document</p>
                  </div>
                  <button 
                    onClick={() => setFile(null)}
                    className="p-1.5 bg-zinc-200 text-zinc-600 rounded-full hover:bg-zinc-300 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g., Meeting notes for project X, Recipe for pasta, Summary of the book 'Atomic Habits'..."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl p-4 pb-14 text-zinc-900 focus:outline-none focus:border-zinc-400 transition-all min-h-[150px] resize-none"
                />
                <div className="absolute bottom-3 left-3 flex space-x-2">
                  <input 
                    type="file" 
                    accept="image/*,application/pdf" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                  />
                  <button 
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.accept = "image/*";
                        fileInputRef.current.capture = "environment";
                        fileInputRef.current.click();
                      }
                    }}
                    className="p-2 bg-white border border-zinc-200 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 transition-colors shadow-sm"
                    title="Take Photo"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.accept = "image/*,application/pdf";
                        fileInputRef.current.removeAttribute("capture");
                        fileInputRef.current.click();
                      }
                    }}
                    className="p-2 bg-white border border-zinc-200 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 transition-colors shadow-sm"
                    title="Upload Image or PDF"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <button
                onClick={generateNote}
                disabled={isGenerating || (!prompt.trim() && !image && !file)}
                className="w-full py-4 rounded-2xl font-bold flex items-center justify-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 shadow-md"
                style={{ backgroundColor: themeColor, color: '#fff' }}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Generate Note</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4 animate-in slide-in-from-bottom-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Generated Content</h3>
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={toggleAudio}
                    className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-zinc-900 transition-colors"
                  >
                    {isPlaying ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
                    <span>{isPlaying ? 'Stop Audio' : 'Listen'}</span>
                  </button>
                  <button 
                    onClick={copyToClipboard}
                    className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-zinc-900 transition-colors"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy Text'}</span>
                  </button>
                  <button 
                    onClick={() => setResult('')}
                    className="text-xs text-zinc-400 hover:text-zinc-900 transition-colors"
                  >
                    Start Over
                  </button>
                </div>
              </div>
              <div className="flex justify-center bg-zinc-100 p-4 md:p-8 rounded-2xl border border-zinc-200 shadow-inner overflow-y-auto max-h-[60vh] no-scrollbar">
                <div 
                  className="w-full max-w-[210mm] min-h-[297mm] bg-white shadow-lg p-[15mm] text-zinc-900 prose prose-zinc max-w-none font-serif leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: result }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {result && (
          <div className="p-6 border-t border-zinc-100 bg-zinc-50/50 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 py-3 bg-zinc-900 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-black transition-all shadow-md"
            >
              {isSaving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              <span>Save to AI Folder</span>
            </button>
            <button
              onClick={handleDownloadImage}
              className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-zinc-50 transition-all shadow-sm"
            >
              <ImageIcon className="w-5 h-5" />
              <span>Save to Gallery</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-zinc-50 transition-all shadow-sm"
            >
              <Download className="w-5 h-5" />
              <span>Download PDF</span>
            </button>
          </div>
        )}
        <AdPlaceholder id="ai-note-bottom" slot="AI Note Bottom" className="m-4" />
      </div>
    </div>
  );
}
