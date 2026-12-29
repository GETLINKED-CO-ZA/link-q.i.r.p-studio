// GET ?t=…          client clicked a Pay button
// GET ?reference=…  Paystack sends the client back after checkout
// POST              Paystack webhook (records payment even if the client closes the page)
import { put, list } from '@vercel/blob';
import { sendReceipt } from './_receipt.js';
import { readToken } from './_pay.js';
import { siteURL } from './_email.js';
import { money, esc } from './_content.js';

const PAID='link-document-studio/paid/';
const token=()=>process.env.BLOB_READ_WRITE_TOKEN;
async function paystack(path,body){
  const r=await fetch(`https://api.paystack.co${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  const j=await r.json();if(!r.ok||!j.status)throw new Error(j.message||'Paystack request failed');return j.data;
}
// Never trust the browser or webhook body: ask Paystack whether the money arrived.
async function confirm(req,reference){
  const t=await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
  const meta=typeof t.metadata==='string'?JSON.parse(t.metadata||'{}'):t.metadata||{};
  if(t.status!=='success'||t.currency!=='ZAR'||!meta.payId)return null;
  await put(`${PAID}${meta.payId}.json`,JSON.stringify({reference,amount:t.amount/100,paidAt:t.paid_at}),{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/json',token:token()});
  // The webhook fails on error so Paystack retries; the client's thank-you page still shows.
  try{await sendReceipt(req,meta.payId,t)}catch(e){if(req.method==='POST')throw e;console.error(e)}
  return {ref:meta.docRef,amount:t.amount/100};
}
const page=(res,code,title,text)=>res.status(code).setHeader('Content-Type','text/html; charset=utf-8').send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GET LINK</title><body style="font-family:Arial,sans-serif;background:#f7f6f3;color:#252525;text-align:center;padding:60px 20px"><h1 style="font-family:Georgia,serif;color:#7b1c1c">${esc(title)}</h1><p>${esc(text)}</p><p style="font-size:12px;color:#6f6963">GET LINK (PTY) LTD • office@getlinked.co.za • +27 74 571 8332</p>`);

export default async function handler(req,res){
  try{
    if(!process.env.PAYSTACK_SECRET_KEY||!token())return page(res,503,'Payments unavailable','Please contact LINK.');
    if(req.method==='POST'){
      if(req.body?.event==='charge.success')await confirm(req,req.body.data.reference);
      return res.status(200).send('ok');
    }
    const {t,reference}=req.query;
    if(reference){
      const done=await confirm(req,reference);
      return done?page(res,200,'Thank you, payment received',`${money(done.amount)} for ${done.ref}.`)
        :page(res,200,'Payment not completed','No successful payment was found. You can use the Pay button again.');
    }
    const d=t&&readToken(t);
    if(!d)return page(res,400,'This payment link is not valid','Please contact LINK for a new one.');
    const {blobs}=await list({prefix:`${PAID}${d.id}`,token:token()});
    if(blobs.length)return page(res,200,'Already paid',`${d.ref} has been paid. Thank you.`);
    const tx=await paystack('/transaction/initialize',{email:d.email,amount:Math.round(d.amount*100),currency:'ZAR',
      reference:`${d.ref.replace(/[^A-Za-z0-9.=-]/g,'-')}-${d.id}-${Date.now()}`,
      callback_url:`${siteURL(req)}/api/pay`,metadata:{payId:d.id,docRef:d.ref}});
    res.writeHead(302,{Location:tx.authorization_url});res.end();
  }catch(e){console.error(e);page(res,500,'Something went wrong','Please try again in a moment, or contact LINK.')}
}
