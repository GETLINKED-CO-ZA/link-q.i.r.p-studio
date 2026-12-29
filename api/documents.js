import { authorised, json, getRecords } from './_shared.js';
export default async function handler(req,res){if(!authorised(req))return json(res,401,{error:'Access denied.'});if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});try{return json(res,200,{documents:await getRecords()})}catch(e){return json(res,500,{error:e.message||'Could not load document register.'})}}
