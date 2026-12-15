import {parentPort,workerData} from 'node:worker_threads';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import sharp from 'sharp';
import {createWorker,OEM,PSM} from 'tesseract.js';
const require=createRequire(import.meta.url);
const langPath=join(dirname(require.resolve('@tesseract.js-data/eng/package.json')),'4.0.0_best_int');
let ocr;
try{
  const png=await sharp(Buffer.from(workerData),{limitInputPixels:8000000,failOn:'error'})
    .rotate().resize({width:1700,height:2100,fit:'inside',withoutEnlargement:true}).flatten({background:'white'}).greyscale().normalize().png().toBuffer();
  ocr=await createWorker('eng',OEM.LSTM_ONLY,{langPath,cacheMethod:'none',errorHandler:()=>{}});
  await ocr.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
  const {data:{text}}=await ocr.recognize(png);
  parentPort.postMessage({text});
}catch{parentPort.postMessage({error:true});}
finally{if(ocr)await ocr.terminate().catch(()=>{});}
