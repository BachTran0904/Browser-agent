import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '../dist');

function fixImportsInFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Regex để tìm import statements với relative paths không có extension
  const fixedContent = content.replace(
    /from ['"](\.\.[^'"]*?)['"];/g,
    (match, importPath) => {
      // Nếu đã có extension, không thay đổi
      if (importPath.endsWith('.js') || importPath.endsWith('.mjs') || importPath.endsWith('.json')) {
        return match;
      }
      // Thêm .js extension
      return match.replace(importPath, importPath + '.js');
    }
  );

  // Cập nhật import statements khác
  const finalContent = fixedContent.replace(
    /from ['"](\.[^'"]*?)['"];/g,
    (match, importPath) => {
      // Nếu đã có extension, không thay đổi
      if (importPath.endsWith('.js') || importPath.endsWith('.mjs') || importPath.endsWith('.json')) {
        return match;
      }
      // Thêm .js extension
      return match.replace(importPath, importPath + '.js');
    }
  );

  if (content !== finalContent) {
    fs.writeFileSync(filePath, finalContent, 'utf8');
    console.log(`Fixed imports in: ${path.relative(distDir, filePath)}`);
  }
}

function fixImportsInDirectory(dir) {
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      fixImportsInDirectory(fullPath);
    } else if (item.endsWith('.js')) {
      fixImportsInFile(fullPath);
    }
  }
}

console.log('Fixing ES module imports...');
fixImportsInDirectory(distDir);
console.log('Import fixing completed.'); 