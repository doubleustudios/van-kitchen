import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

// Raster art is optional for the sample but required to be documented when used.
// The directory is kept flat, with game-specific assets separate from the kit.
const dir=resolve(process.argv[2]??'src/assets/art');
const manifestName='manifest.json';
const maxDimension=2048, maxFile=512*1024, absoluteBudget=2*1024*1024;
const names=await readdir(dir).catch(error=>{if(error.code==='ENOENT')return [];throw error;});
const files=names.filter(name=>name!==manifestName);
if(!files.length&&!names.includes(manifestName)){
  console.log('No raster art pack; sample or intentionally vector-only game.');
  process.exit(0);
}
const manifest=JSON.parse(await readFile(join(dir,manifestName),'utf8'));
if(!manifest.style?.trim()||!Number.isSafeInteger(manifest.budgetBytes)||manifest.budgetBytes<1||manifest.budgetBytes>absoluteBudget||!Array.isArray(manifest.files))
  throw new Error('Art manifest needs style, files, and a positive budgetBytes <= 2 MiB.');
const entries=new Map();
for(const entry of manifest.files){
  if(!entry.file||!/^[-a-z0-9]+\.(webp|png|jpg|jpeg)$/.test(entry.file)||entries.has(entry.file)||!entry.purpose?.trim()||!entry.source?.trim()||!entry.rights?.trim()||typeof entry.transparent!=='boolean')
    throw new Error('Invalid, duplicate, or undocumented art entry: '+entry.file);
  entries.set(entry.file,entry);
}
if(files.length!==entries.size||files.some(file=>!entries.has(file)))throw new Error('Art manifest must list every art file exactly once.');
let total=0;
for(const [file,entry] of entries){
  const path=join(dir,file);
  const info=await stat(path);
  if(!info.isFile()||info.size>maxFile)throw new Error(file+' exceeds 512 KiB or is not a file.');
  const {width,height,hasAlpha,format}=await sharp(path).metadata();
  const ext=file.split('.').pop(), expected=ext==='jpg'?'jpeg':ext;
  if(format!==expected||!width||!height||width>maxDimension||height>maxDimension)
    throw new Error(file+' has invalid format or exceeds 2048 × 2048.');
  if(entry.transparent&&!hasAlpha)throw new Error(file+' requires a transparent alpha channel.');
  total+=info.size;
}
if(total>manifest.budgetBytes)throw new Error('Art pack exceeds compressed byte budget: '+total+' / '+manifest.budgetBytes);
console.log('Art pack checked: '+entries.size+' images, '+total+' / '+manifest.budgetBytes+' bytes.');
