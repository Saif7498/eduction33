import fs from 'fs';
import path from 'path';

const filesToUpdate = [
  'src/App.tsx',
  'src/pages/Home.tsx',
  'src/pages/Profile.tsx',
  'src/pages/Notifications.tsx',
  'src/pages/Translator.tsx',
  'src/pages/FoldersPage.tsx',
  'src/pages/Notes.tsx',
  'src/pages/AIChat.tsx',
  'src/pages/AIImage.tsx',
  'src/pages/AIImageGen.tsx',
  'src/pages/About.tsx',
  'src/pages/Complaints.tsx',
  'src/pages/Terms.tsx',
  'src/pages/UserSettings.tsx',
  'src/components/Recorder.tsx',
  'src/components/RecordingList.tsx',
  'src/components/FolderManager.tsx',
  'src/components/LanguageSelector.tsx',
  'src/components/AdPlaceholder.tsx',
  'src/components/AppLock.tsx'
];

const replacements = [
  { from: /bg-zinc-950/g, to: 'bg-zinc-50' },
  { from: /bg-zinc-900\/80/g, to: 'bg-white/80' },
  { from: /bg-zinc-900/g, to: 'bg-white' },
  { from: /bg-zinc-800/g, to: 'bg-zinc-100' },
  { from: /bg-zinc-700/g, to: 'bg-zinc-200' },
  { from: /text-white/g, to: 'text-zinc-900' },
  { from: /text-zinc-400/g, to: 'text-zinc-500' },
  { from: /text-zinc-300/g, to: 'text-zinc-600' },
  { from: /border-zinc-800/g, to: 'border-zinc-200' },
  { from: /border-zinc-700/g, to: 'border-zinc-300' },
  { from: /hover:bg-zinc-800/g, to: 'hover:bg-zinc-100' },
  { from: /hover:bg-zinc-700/g, to: 'hover:bg-zinc-200' },
  { from: /border-zinc-900/g, to: 'border-white' },
];

for (const file of filesToUpdate) {
  const filePath = path.resolve(file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf-8');
    
    for (const { from, to } of replacements) {
      content = content.replace(from, to);
    }

    // Fix specific buttons where text-white was changed to text-zinc-900 incorrectly
    content = content.replace(/bg-red-500 hover:bg-red-600 text-zinc-900/g, 'bg-red-500 hover:bg-red-600 text-white');
    content = content.replace(/bg-red-500 text-zinc-900/g, 'bg-red-500 text-white');
    content = content.replace(/bg-green-600 text-zinc-900/g, 'bg-green-600 text-white');
    content = content.replace(/bg-blue-500 text-zinc-900/g, 'bg-blue-500 text-white');
    content = content.replace(/bg-blue-600 text-zinc-900/g, 'bg-blue-600 text-white');
    content = content.replace(/text-zinc-900 px-6 py-3 rounded-xl font-medium/g, 'text-white px-6 py-3 rounded-xl font-medium');
    content = content.replace(/text-zinc-900 px-4 py-2 rounded-lg text-sm font-medium/g, 'text-white px-4 py-2 rounded-lg text-sm font-medium');
    content = content.replace(/text-zinc-900 text-\[10px\] font-bold/g, 'text-white text-[10px] font-bold'); // badge text
    content = content.replace(/text-sm font-medium text-zinc-900 leading-relaxed/g, 'text-sm font-medium text-white leading-relaxed'); // notification text
    content = content.replace(/text-zinc-900 shrink-0 mt-0\.5/g, 'text-white shrink-0 mt-0.5'); // notification icon

    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`Updated ${file}`);
  }
}
