// Signed pay links: the amount is locked in, so a client cannot change it.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
export const payLabels={quotation:'Confirm & Pay',invoice:'Pay now','payment-reminder':'Pay now'};
const sign=body=>createHmac('sha256',process.env.PAYSTACK_SECRET_KEY).update(body).digest('base64url');
export const newPayId=()=>randomBytes(6).toString('hex');
export function payLink(site,data){const body=Buffer.from(JSON.stringify(data)).toString('base64url');return `${site}/api/pay?t=${body}.${sign(body)}`}
export function readToken(token){const [body,sig]=String(token).split('.');if(!body||!sig)return null;const a=Buffer.from(sig),b=Buffer.from(sign(body));return a.length===b.length&&timingSafeEqual(a,b)?JSON.parse(Buffer.from(body,'base64url').toString()):null}
