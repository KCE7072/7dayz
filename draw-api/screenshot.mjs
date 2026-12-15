import {Worker} from 'node:worker_threads';
import {isAddress} from '../raffle/core.mjs';
import {Problem} from './rules.mjs';
export const maxImageBytes=5*1024*1024;
export function screenshotBytes(raw){
  if(typeof raw!=='string'||raw.length>Math.ceil(maxImageBytes/3)*4+30)throw new Problem(413,'Choose a JPG or PNG screenshot under 5 MB.');
  const match=raw.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!match)throw new Problem(415,'Choose a JPG or PNG screenshot.');
  const image=Buffer.from(match[2],'base64');
  const png=image.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
  const jpeg=image[0]===255&&image[1]===216&&image[2]===255;
  if(!image.length||image.length>maxImageBytes||image.toString('base64')!==match[2]||!(match[1]==='png'?png:jpeg))throw new Problem(415,'The screenshot is not a supported JPG or PNG.');
  return image;
}
export function findMint(text,official){
  const words=String(text).match(/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g)||[];
  const candidates=[...new Set(words.filter(isAddress))];
  if(official&&candidates.includes(official))return official;
  if(candidates.length>1)throw new Problem(422,'More than one address was found. Crop the screenshot to show only the full 7DayZ token CA.');
  if(!candidates.length)throw new Problem(422,'I couldn’t read a full token CA. Upload a clear screenshot with the entire address visible, not an address shortened with dots.');
  if(official)throw new Problem(422,'The address in this screenshot does not match the configured 7DayZ token CA.');
  return candidates[0];
}
let inUse=false;
export async function readScreenshot(image){
  if(inUse)throw new Problem(429,'Another screenshot is being read. Try again shortly.');
  inUse=true;
  let worker,timer;
  try{
    worker=new Worker(new URL('./screenshot-worker.mjs',import.meta.url),{workerData:new Uint8Array(image)});
    return await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(new Problem(503,'Reading the screenshot took too long. Try an image cropped to the token address.')),24000);
      worker.once('message',answer=>{
        if(typeof answer?.text==='string')resolve(answer.text);
        else reject(new Problem(422,'Couldn’t read this image. Use a clear JPG or PNG screenshot.'));
      });
      worker.once('error',()=>reject(new Problem(503,'Screenshot reading is temporarily unavailable. Try again shortly.')));
      worker.once('exit',()=>reject(new Problem(503,'Screenshot reading stopped. Try again shortly.')));
    });
  }finally{clearTimeout(timer);if(worker)await worker.terminate().catch(()=>{});inUse=false;}
}
