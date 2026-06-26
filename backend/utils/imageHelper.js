import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const getImagePath = (relativePath) => {
  if (!relativePath) return null;
  
  if (relativePath.startsWith('/uploads')) {
    return path.join(__dirname, '..', relativePath);
  }
  
  return relativePath;
};

export const imageExists = (relativePath) => {
  const fullPath = getImagePath(relativePath);
  return fullPath ? fs.existsSync(fullPath) : false;
};

export const getImageUrl = (relativePath, req) => {
  if (!relativePath) return null;
  
  if (relativePath.startsWith('http')) {
    return relativePath;
  }
  
  if (relativePath.startsWith('/uploads')) {
    return relativePath;
  }
  
  return relativePath;
};