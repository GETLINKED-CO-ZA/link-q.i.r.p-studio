import { labels, bank, money, shortDate, esc } from './_content.js';

// Email apps block embedded images, so the logo is loaded from the deployed site.
export function siteURL(req){
  const host=process.env.PUBLIC_SITE_URL||process.env.VERCEL_PROJECT_PRODUCTION_URL||req.headers.host||'';
  return host&&(/^https?:\/\//.test(host)?host:`https://${host}`).replace(/\/+$/,'');
}

export function emailHTML(p,site){
  const logo=site?`<td width="72" style="padding-right:16px"><img src="${esc(site)}/assets/link-logo-email.png" width="72" height="72" alt="GET LINK" style="display:block;border:0"></td>`:'';
  const row=(k,v,big)=>`<tr><td style="padding:7px 18px;font-size:12px;color:#6f6963">${k}</td><td align="right" style="padding:7px 18px;font-size:${big?'19px;font-family:Georgia,serif;color:#7b1c1c':'12px;color:#252525'};font-weight:bold">${esc(v)}</td></tr>`;
  return `<div style="background:#f7f6f3;padding:24px 10px;font-family:Arial,Helvetica,sans-serif;color:#252525">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e9e3da;border-collapse:collapse">
<tr><td style="background:#7b1c1c;border-bottom:4px solid #d4af37;padding:22px 30px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>${logo}<td><div style="font:25px Georgia,serif;color:#ffffff;letter-spacing:2px">GET LINK</div><div style="font-size:10px;letter-spacing:2px;color:#f1dfa4;padding-top:5px">CONNECT. GROW. MOVE FORWARD.</div></td></tr></table></td></tr>
<tr><td style="padding:30px">
<div style="font-size:11px;font-weight:bold;letter-spacing:1.5px;color:#1b7b61">${labels[p.type]}</div>
<h2 style="font:24px Georgia,serif;color:#7b1c1c;margin:10px 0 16px">Hello ${esc(p.contactPerson||p.clientName||'there')},</h2>
<p style="font-size:14px;line-height:1.7;margin:0 0 22px">${esc(p.message||'Please find your LINK document attached.').replace(/\r?\n/g,'<br>')}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f5ef;border-left:4px solid #d4af37;border-collapse:collapse">${row('Reference',p.reference)}${row('Date',shortDate(p.date))}${p.taxRate?row(`VAT (${p.taxRate}%)`,money(p.tax)):''}${row('Total',money(p.total),true)}</table>
${p.payUrl?`<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto 0"><tr><td align="center" bgcolor="#1b7b61" style="border-radius:7px"><a href="${esc(p.payUrl)}" style="display:inline-block;padding:14px 40px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none">${esc(p.payLabel)}</a></td></tr></table><div style="text-align:center;font-size:11px;color:#6f6963;padding-top:8px">Secure payment via Paystack</div>`:''}
${['quotation','invoice','payment-reminder'].includes(p.type)?`<p style="font-size:13px;line-height:1.7;margin:22px 0 0"><b style="color:#1b7b61">EFT BANK DETAILS</b><br>${bank.map(([k,v])=>`${k}: <b>${esc(v)}</b>`).join('<br>')}<br>Payment reference: <b>${esc(p.reference)}</b></p>`:''}
<p style="font-size:13px;line-height:1.7;margin:22px 0 0">The PDF document is attached for your records. If you have any questions or need assistance, please contact LINK.</p>
</td></tr>
<tr><td align="center" style="border-top:1px solid #d4af37;padding:20px 30px;font-size:11px;line-height:1.9;color:#6f6963">office@getlinked.co.za &nbsp;•&nbsp; www.getlinked.co.za &nbsp;•&nbsp; +27 74 571 8332<br><b style="color:#7b1c1c">GET LINK (PTY) LTD</b></td></tr>
</table></div>`;
}
