import fs from 'fs';

const filePath = './src/pages/Admin.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

const replacements = [
  { from: /bg-zinc-950/g, to: 'bg-zinc-50' },
  { from: /bg-zinc-900/g, to: 'bg-white' },
  { from: /bg-zinc-800/g, to: 'bg-zinc-100' },
  { from: /border-zinc-800/g, to: 'border-zinc-200' },
  { from: /border-zinc-700/g, to: 'border-zinc-300' },
  { from: /text-white/g, to: 'text-zinc-900' },
  { from: /text-zinc-400/g, to: 'text-zinc-500' },
  { from: /text-zinc-500/g, to: 'text-zinc-400' },
  { from: /hover:bg-zinc-800/g, to: 'hover:bg-zinc-100' },
  { from: /hover:bg-zinc-700/g, to: 'hover:bg-zinc-200' },
  { from: /hover:text-white/g, to: 'hover:text-zinc-900' },
  { from: /bg-black\/50/g, to: 'bg-black/20' },
  { from: /bg-zinc-900\/50/g, to: 'bg-white/50' },
];

replacements.forEach(({ from, to }) => {
  content = content.replace(from, to);
});

fs.writeFileSync(filePath, content, 'utf-8');
console.log('Admin.tsx theme updated successfully.');
