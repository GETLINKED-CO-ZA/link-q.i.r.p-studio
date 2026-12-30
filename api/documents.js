import { del } from '@vercel/blob';
import { authorised, json, getRecords } from './_shared.js';
// Only files inside the register can be deleted through this endpoint.
const isRecord=id=>typeof id==='string'&&id.startsWith('link-document-studio/records/')&&id.endsWith('.json')&&!id.includes('..');
export default async function handler(req,res){
  if(!authorised(req))return json(res,401,{error:'Access denied.'});
  try{
    if(req.method==='GET')return json(res,200,{documents:await getRecords()});
    if(req.method==='DELETE'){
      const ids=req.body?.ids;
      if(!Array.isArray(ids)||!ids.length||!ids.every(isRecord))return json(res,400,{error:'Select at least one document to delete.'});
      await del(ids,{token:process.env.BLOB_READ_WRITE_TOKEN});
      return json(res,200,{ok:true,deleted:ids.length});
    }
    return json(res,405,{error:'Method not allowed.'});
  }catch(e){return json(res,500,{error:e.message||'Could not reach the document register.'})}
}
