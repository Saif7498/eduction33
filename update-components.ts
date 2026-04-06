import fs from 'fs';
import path from 'path';

const files = [
  { path: 'src/pages/AIChat.tsx', setting: 'enableAIChat' },
  { path: 'src/pages/AIImage.tsx', setting: 'enableAIImage' },
  { path: 'src/pages/AIImageGen.tsx', setting: 'enableAIImage' },
  { path: 'src/pages/Notes.tsx', setting: 'enableNotes' },
  { path: 'src/pages/FoldersPage.tsx', setting: 'enableFoldersPage' },
  { path: 'src/pages/Translator.tsx', setting: 'enableInstantTranslator' },
];

for (const file of files) {
  const filePath = path.resolve(file.path);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf-8');
    
    if (!content.includes('settings_updated')) {
      // Find the useEffect that has getSetting
      const useEffectMatch = content.match(/useEffect\(\(\) => \{([\s\S]*?)\}, \[\]\);/);
      if (useEffectMatch) {
        const innerCode = useEffectMatch[1];
        const newInnerCode = `
    const loadSettings = async () => {${innerCode}};
    loadSettings();
    window.addEventListener('settings_updated', loadSettings);
    return () => window.removeEventListener('settings_updated', loadSettings);
`;
        content = content.replace(useEffectMatch[0], `useEffect(() => {${newInnerCode}}, []);`);
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log(`Updated ${file.path}`);
      }
    }
  }
}
