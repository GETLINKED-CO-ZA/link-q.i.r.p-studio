// Emails a receipt once, after Paystack has confirmed a payment.
import { put, get, del } from '@vercel/blob';
import { saveRecord } from './_shared.js';
import { labels, money, shortDate } from './_content.js';
import { pdfBuffer } from './_pdf.js';
import { emailHTML, siteURL } from './_email.js';

const ROOT='link-document-studio/';
const store=(path,data,allowOverwrite=false)=>put(path,JSON.stringify(data),{access:'private',addRandomSuffix:false,allowOverwrite,contentType:'application/json',token:process.env.BLOB_READ_WRITE_TOKEN});
// Keeps the document details so the receipt can be built later.
export const saveDetails=(payId,p)=>store(`${ROOT}pending/${payId}.json`,p);

async function brevo(mail){
  const r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':process.env.BREVO_API_KEY,'Content-Type':'application/json',accept:'application/json'},body:JSON.stringify(mail)});
  if(!r.ok)throw new Error(`Brevo: ${(await r.text()).slice(0,300)}`);
}
export async function sendReceipt(req,payId,payment){
  const token=process.env.BLOB_READ_WRITE_TOKEN,lock=`${ROOT}receipts/${payId}.json`;
  const saved=await get(`${ROOT}pending/${payId}.json`,{access:'private',token});
  if(saved?.statusCode!==200)return; // sent before automatic receipts existed
  const p=JSON.parse(await new Response(saved.stream).text());
  // Claim the receipt first: Paystack reports each payment more than once.
  try{await store(lock,{at:new Date().toISOString()})}
  catch(e){if(/already exists/i.test(e.message))return;throw e}
  const paid=new Date(payment.paid_at||Date.now()).toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
  const amount=payment.amount/100;
  const receipt={...p,type:'receipt',reference:`${p.reference}-R`,date:paid,subject:labels.receipt,payUrl:undefined,payLabel:undefined,
    notes:`Paid: ${money(amount)} on ${shortDate(paid)} via Paystack.\nPayment for: ${p.reference}\nPaystack reference: ${payment.reference}`,
    message:`Thank you, we have received your payment of ${money(amount)} for ${p.reference}. Your receipt is attached.`};
  const sender={name:'GET LINK',email:process.env.BREVO_SENDER_EMAIL||'office@getlinked.co.za'};
  let mail;
  try{
    mail={sender,subject:`${labels.receipt} | GET LINK`,htmlContent:emailHTML(receipt,siteURL(req)),attachment:[{name:`${receipt.reference}.pdf`,content:(await pdfBuffer(receipt)).toString('base64')}]};
    await brevo({...mail,to:p.recipients.map(email=>({email}))});
  }catch(e){await del(lock,{token});throw e} // release so a retry can send it
  // The client has the receipt now, so a failure below must not send it again.
  try{
    await saveRecord({reference:receipt.reference,type:'receipt',typeLabel:labels.receipt,date:paid,clientName:p.clientName||p.contactPerson,total:amount,recipients:p.recipients,status:'Sent',clientKey:String(p.clientName||p.contactPerson).toLowerCase(),sentAt:new Date().toISOString()});
    await brevo({...mail,to:[{email:'founder@getlinked.co.za',name:'GET LINK Founder'}],subject:`FOUNDER COPY | ${labels.receipt} | ${receipt.reference}`});
  }catch(e){console.error(e)}
}
