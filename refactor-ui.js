const fs = require('fs');
const path = require('path');

const rules = [
  // Backgrounds
  { from: /(?<!dark:)bg-gray-900\/20/g, to: "bg-white/60 dark:bg-gray-900/20" },
  { from: /(?<!dark:)bg-gray-900\/30/g, to: "bg-white/70 dark:bg-gray-900/30" },
  { from: /(?<!dark:)bg-gray-900\/40/g, to: "bg-white/80 dark:bg-gray-900/40" },
  { from: /(?<!dark:)bg-gray-900\/50/g, to: "bg-gray-100 dark:bg-gray-900/50" },
  { from: /(?<!dark:)bg-gray-900\/60/g, to: "bg-gray-100 dark:bg-gray-900/60" },
  { from: /(?<!dark:)bg-gray-900\/80/g, to: "bg-gray-200 dark:bg-gray-900/80" },
  { from: /(?<!dark:)bg-gray-900\/90/g, to: "bg-gray-100/90 dark:bg-gray-900/90" },
  { from: /(?<!dark:)bg-gray-800\/30/g, to: "bg-white/70 dark:bg-gray-800/30" },
  { from: /(?<!dark:)bg-gray-800\/40/g, to: "bg-gray-50 dark:bg-gray-800/40" },
  { from: /(?<!dark:)bg-gray-900(?![0-9\/-])/g, to: "bg-gray-100 dark:bg-gray-900" },
  { from: /(?<!dark:)bg-gray-800(?![0-9\/-])/g, to: "bg-gray-200 dark:bg-gray-800" },
  { from: /(?<!dark:)bg-gray-700(?![0-9\/-])/g, to: "bg-gray-300 dark:bg-gray-700" },
  // Colored Backgrounds
  { from: /(?<!dark:)bg-purple-900\/10/g, to: "bg-purple-50 dark:bg-purple-900/10" },
  { from: /(?<!dark:)bg-purple-900\/20/g, to: "bg-purple-100 dark:bg-purple-900/20" },
  { from: /(?<!dark:)bg-blue-900\/10/g, to: "bg-blue-50 dark:bg-blue-900/10" },
  { from: /(?<!dark:)bg-green-900\/20/g, to: "bg-green-50 dark:bg-green-900/20" },
  // Texts
  { from: /(?<!dark:)text-white/g, to: "text-gray-900 dark:text-white" },
  { from: /(?<!dark:)text-gray-300/g, to: "text-gray-700 dark:text-gray-300" },
  { from: /(?<!dark:)text-gray-400/g, to: "text-gray-600 dark:text-gray-400" },
  { from: /(?<!dark:)text-purple-300/g, to: "text-purple-700 dark:text-purple-300" },
  { from: /(?<!dark:)text-blue-300/g, to: "text-blue-700 dark:text-blue-300" },
  { from: /(?<!dark:)text-green-300/g, to: "text-green-700 dark:text-green-300" },
  { from: /(?<!dark:)text-yellow-300/g, to: "text-yellow-700 dark:text-yellow-300" },
  { from: /(?<!dark:)text-red-300/g, to: "text-red-700 dark:text-red-300" },
  { from: /(?<!dark:)text-pink-300/g, to: "text-pink-700 dark:text-pink-300" },
  // Borders
  { from: /(?<!dark:)border-gray-700\/30/g, to: "border-gray-200 dark:border-gray-700/30" },
  { from: /(?<!dark:)border-gray-700\/50/g, to: "border-gray-300 dark:border-gray-700/50" },
  { from: /(?<!dark:)border-gray-600\/50/g, to: "border-gray-300 dark:border-gray-600/50" },
  { from: /(?<!dark:)border-gray-700(?![0-9\/-])/g, to: "border-gray-300 dark:border-gray-700" },
  { from: /(?<!dark:)border-gray-800(?![0-9\/-])/g, to: "border-gray-200 dark:border-gray-800" },
  // Colored borders
  { from: /(?<!dark:)border-purple-700\/50/g, to: "border-purple-200 dark:border-purple-700/50" },
  { from: /(?<!dark:)border-purple-700\/30/g, to: "border-purple-200 dark:border-purple-700/30" },
  { from: /(?<!dark:)border-blue-700\/30/g, to: "border-blue-200 dark:border-blue-700/30" },
  { from: /(?<!dark:)border-green-700\/30/g, to: "border-green-200 dark:border-green-700/30" },
  { from: /(?<!dark:)border-yellow-700\/30/g, to: "border-yellow-200 dark:border-yellow-700/30" },
  { from: /(?<!dark:)border-red-700\/30/g, to: "border-red-200 dark:border-red-700/30" }
];

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

function refactorFile(filePath) {
  if (!filePath.endsWith('.tsx') && !filePath.endsWith('.ts')) return;
  // Ignore ui folder as they are raw shadcn components and shouldn't generally be modified 
  // with these specific project colors since they use semantic variables
  if (filePath.includes('\\ui\\') || filePath.includes('/ui/')) return;
  
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  for (let rule of rules) {
    if (content.match(rule.from)) {
      content = content.replace(rule.from, rule.to);
    }
  }

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${filePath}`);
  }
}

const targetDirs = [
  path.join(__dirname, 'src', 'components'),
  path.join(__dirname, 'src', 'app')
];

targetDirs.forEach(dir => walkDir(dir, refactorFile));
console.log("Refactoring complete.");
