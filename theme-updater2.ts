import fs from 'fs';

const filePath = './src/pages/Admin.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

// Fix specific buttons
content = content.replace(/bg-red-500 hover:bg-red-600 text-zinc-900/g, 'bg-red-500 hover:bg-red-600 text-white');
content = content.replace(/bg-red-500 text-zinc-900/g, 'bg-red-500 text-white');
content = content.replace(/bg-green-600 text-zinc-900/g, 'bg-green-600 text-white');
content = content.replace(/bg-zinc-700 text-zinc-900/g, 'bg-zinc-700 text-white');
content = content.replace(/text-zinc-900 px-6 py-3 rounded-xl font-medium/g, 'text-white px-6 py-3 rounded-xl font-medium'); // Save Settings button

fs.writeFileSync(filePath, content, 'utf-8');
console.log('Admin.tsx buttons updated successfully.');
