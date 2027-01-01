import { authorised, json, getRecords, saveRecord } from './_shared.js';
import { labels } from './_content.js';
import { payLabels, payLink, newPayId } from './_pay.js';
import { saveDetails } from './_receipt.js';
import { pdfBuffer } from './_pdf.js';
import { emailHTML, siteURL } from './_email.js';
export default async function handler(req,res){if(!authorised(req))return json(res,401,{error:'Access denied.'});if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});try{const p=req.body||{};if(!labels[p.type])throw new Error('Select a valid document type.');if(!p.clientName&&!p.contactPerson)throw new Error('A client or contact name is required.');if(!p.recipients?.length)throw new Error('At least one recipient is required.');if(!process.env.BREVO_API_KEY)throw new Error('Add BREVO_API_KEY in Vercel environment variables.');const all=await getRecords();const base=p.reference.replace(/\.\d+-/,'-');const used=all.map(x=>String(x.reference||'').replace(/-R$/,'')).filter(r=>r.replace(/\.\d+-/,'-')===base).map(r=>Number(/\.(\d+)-/.exec(r)?.[1]||1));const ref=used.length?base.replace(/-(\d{2}\.\d{2}\.\d{2})$/,`.${Math.max(...used)+1}-$1`):base;p.reference=ref;
// Totals are recalculated here so the amount charged always matches the line items.
const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
p.sub=cents((p.items||[]).reduce((a,x)=>a+(Number(x.quantity)||0)*(Number(x.amount)||0),0));
p.discount=Math.max(0,Number(p.discount)||0);p.taxRate=Math.min(100,Math.max(0,Number(p.taxRate)||0));
const taxable=Math.max(0,p.sub-p.discount);p.tax=cents(taxable*p.taxRate/100);p.total=cents(taxable+p.tax);
const site=siteURL(req);let payId,payWarning;delete p.payUrl;
if(payLabels[p.type]&&p.total>0){
  if(process.env.PAYSTACK_SECRET_KEY){payId=newPayId();p.payLabel=payLabels[p.type];p.payUrl=payLink(site,{id:payId,ref,amount:p.total,email:String(p.recipients[0]).trim().toLowerCase()})}
  else payWarning='Sent WITHOUT a Pay button: add PAYSTACK_SECRET_KEY in Vercel.';
}
if(payId)await saveDetails(payId,{...p,payUrl:undefined,recipients:[...new Set(p.recipients.map(x=>String(x).trim().toLowerCase()).filter(Boolean))]});
const pdf=await pdfBuffer(p);const attachment={name:`${ref}.pdf`,content:pdf.toString('base64')};const unique=[...new Set(p.recipients.map(x=>String(x).trim().toLowerCase()).filter(Boolean))];const from={name:'GET LINK',email:process.env.BREVO_SENDER_EMAIL||'office@getlinked.co.za'};const recipients=[...unique,{email:'founder@getlinked.co.za',name:'GET LINK Founder'}];const to=unique.map(email=>({email}));const payloads=[{to,subject:p.subject||`${labels[p.type]} | GET LINK`,htmlContent:emailHTML(p,site),attachment:[attachment],sender:from},{to:[{email:'founder@getlinked.co.za',name:'GET LINK Founder'}],subject:`FOUNDER COPY | ${labels[p.type]} | ${ref}`,htmlContent:emailHTML(p,site),attachment:[attachment],sender:from}];const deliver=async mail=>{const r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':process.env.BREVO_API_KEY,'Content-Type':'application/json','accept':'application/json'},body:JSON.stringify(mail)});if(!r.ok){const t=await r.text();throw new Error(`Brevo could not send the email: ${t.slice(0,400)}`)};
};
await deliver(payloads[0]);
// The client has the email now: never report failure below, or it gets sent twice.
const problems=[];
try{await deliver(payloads[1])}catch(e){console.error(e);problems.push('the founder copy failed')}
try{const record={reference:ref,type:p.type,typeLabel:labels[p.type],date:p.date,clientName:p.clientName||p.contactPerson,total:p.total,payId,recipients:unique,status:'Sent',clientKey:String(p.clientName||p.contactPerson).toLowerCase(),sentAt:new Date().toISOString()};await saveRecord(record);}catch(e){console.error(e);problems.push('it was not saved to the register')}
if(problems.length)payWarning=[payWarning,`Sent to the client, but ${problems.join(' and ')}. Do not resend.`].filter(Boolean).join(' ');
return json(res,200,{ok:true,reference:ref,payWarning})}catch(e){return json(res,500,{error:e.message||'Unable to send document.'})}}
