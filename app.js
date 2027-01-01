const $=id=>document.getElementById(id);let pass=sessionStorage.getItem('linkStudioPass')||'';let currentRef='';let records=[];
const help={quotation:'This quotation shows the calculated price of your booking. Confirm your booking within 3 days online or on WhatsApp. Prices are subject to change.',invoice:'Use the EFT bank details to secure your booking: pay within 3 days online or by EFT. Prices are subject to change. Send proof of payment via WhatsApp or email.',receipt:'This is proof that LINK has received your payment. Keep this document for your books or record keeping.', 'agent-payout':'This statement records the agent payout for the work or services listed. Please review the line items and contact LINK if any detail needs clarification.','green-fever-payout':'This statement records the Green Fever project worker payout for the work listed. Please review the details and contact LINK if any information needs correction.','payment-reminder':'This is a friendly reminder that the payment shown remains outstanding. If payment has already been made, please send proof of payment so that our records can be updated.'};
const titles={quotation:'QUOTATION',invoice:'INVOICE',receipt:'RECEIPT','agent-payout':'AGENT PAYOUT','green-fever-payout':'GREEN FEVER WORKER PAYOUT','payment-reminder':'PAYMENT REMINDER'};
const payText={quotation:'Confirm & Pay',invoice:'Pay now','payment-reminder':'Pay now'};
const bank=[['Bank','FNB'],['Account type','Business / Savings'],['Account name','LINK (pty) LTD'],['Account number','63188345079'],['Branch code','256405'],['SWIFT code','FIRNZAJJ']];
function money(n){return 'R '+(Number(n)||0).toLocaleString('en-ZA',{minimumFractionDigits:2,maximumFractionDigits:2})}
function dateISO(d){return d?new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'2-digit'}).replaceAll('/','.'):''}
function csvNumber(v){let t=String(v??'').replace(/[^0-9.,]/g,'');const c=t.lastIndexOf(','),d=t.lastIndexOf('.');const commaDecimal=c>d&&(d>=0||/^\d*,\d{1,2}$/.test(t));t=commaDecimal?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'');return Number(t)||0}
function getRows(){return [...$('products').querySelectorAll('.product-row')].map(r=>({description:r.querySelector('.desc').value,quantity:Number(r.querySelector('.qty').value)||0,amount:Number(r.querySelector('.amount').value)||0,notes:r.querySelector('.pnotes').value})).filter(x=>x.description||x.quantity||x.amount)}
function totals(){let sub=getRows().reduce((a,x)=>a+x.quantity*x.amount,0),discount=Number($('discount').value)||0,taxRate=Math.min(100,Math.max(0,Number($('tax').value)||0)),taxable=Math.max(0,sub-discount),cents=n=>Math.round((n+Number.EPSILON)*100)/100,tax=cents(taxable*taxRate/100);return{sub,discount,taxRate,tax,total:cents(taxable+tax)}}
function addRow(v={}){let r=document.createElement('div');r.className='product product-row';r.innerHTML='<input class="desc" placeholder="Description"><input class="qty" type="number" min="0" step="1" placeholder="1"><input class="amount" type="number" min="0" step="0.01" placeholder="0.00"><input class="pnotes" placeholder="Optional"><button class="remove" title="Remove">×</button>';r.querySelector('.desc').value=v.description||'';r.querySelector('.qty').value=v.quantity??1;r.querySelector('.amount').value=v.amount??'';r.querySelector('.pnotes').value=v.notes||'';r.querySelectorAll('input').forEach(i=>i.addEventListener('input',updateTotal));r.querySelector('button').onclick=()=>{r.remove();updateTotal()};$('products').append(r)}
function updateTotal(){const t=totals();$('runningTotal').textContent=(t.taxRate?`VAT ${money(t.tax)}  •  `:'')+'Total: '+money(t.total)}
function setStep(n){['typePanel','detailsPanel','emailPanel','previewPanel'].forEach((id,i)=>$(id).classList.toggle('hidden',i!==n-1));['s1','s2','s3','s4'].forEach((id,i)=>$(id).classList.toggle('active',i===n-1));}
function payload(){return{type:$('docType').value,date:$('docDate').value,clientType:$('clientType').value,clientName:$('clientName').value.trim(),contactPerson:$('contactPerson').value.trim(),contactNumber:$('contactNumber').value.trim(),clientEmail:$('clientEmail').value.trim(),paymentType:$('paymentType').value,serviceName:$('serviceName').value.trim(),serviceDate:$('serviceDate').value,serviceTime:$('serviceTime').value,serviceLocation:$('serviceLocation').value.trim(),notes:$('notes').value.trim(),items:getRows(),...totals(),recipients:[...emails],subject:$('emailSubject').value.trim(),message:$('emailMessage').value.trim()}}
function refCode(p){let name=(p.clientName||p.contactPerson||'CLIENT').replace(/[^a-zA-Z0-9 ]/g,' ').trim().split(/\s+/);let code=(name.length>1?name.map(x=>x[0]).join(''):name[0].slice(0,3)).toUpperCase().slice(0,3);let base=`LINK-${code}-${dateISO(p.date)}`;let used=records.map(x=>String(x.reference||'').replace(/-R$/,'')).filter(r=>r.replace(/\.\d+-/,'-')===base).map(r=>Number(/\.(\d+)-/.exec(r)?.[1]||1));return used.length?base.replace(/-(\d{2}\.\d{2}\.\d{2})$/,`.${Math.max(...used)+1}-$1`):base}
function previewHTML(p,ref){let rows=p.items.map(x=>`<tr><td>${esc(x.description)}</td><td class="num">${x.quantity}</td><td class="num">${money(x.amount)}</td><td>${esc(x.notes)}</td><td class="num">${money(x.quantity*x.amount)}</td></tr>`).join('');
const fields=[[p.clientType==='company'?'COMPANY':'CLIENT',p.clientName],['CONTACT PERSON',p.contactPerson],['CONTACT NUMBER',p.contactNumber],['SERVICE / PROJECT',p.serviceName],['SERVICE START',`${dateISO(p.serviceDate)} ${p.serviceTime}`.trim()],['LOCATION',p.serviceLocation],['PAYMENT TYPE',p.paymentType==='monthly'?'Monthly':'Once-off']];
return `<div class="dochead"><div class="lockup"><img src="/assets/link-logo.png" alt="GET LINK"><div><h2>${titles[p.type]}</h2><div class="docbrand">We’re the LINK</div><div class="docreg">Reg. no: 2025/963346/07</div></div></div><div class="docref"><small>REFERENCE</small><b>${esc(ref)}</b><small>DATE</small>${dateISO(p.date)}</div></div>
<div class="docmeta">${fields.map(([k,v])=>`<div><b>${k}</b>${esc(v||'-')}</div>`).join('')}</div>
<table><thead><tr><th>DESCRIPTION</th><th class="num">QTY</th><th class="num">UNIT AMOUNT</th><th>NOTES</th><th class="num">TOTAL</th></tr></thead><tbody>${rows||'<tr><td colspan="5">No line items</td></tr>'}</tbody></table>
<div class="totals"><div><span>Subtotal</span><span>${money(p.sub)}</span></div><div><span>Discount</span><span>${money(p.discount)}</span></div>${p.taxRate?`<div><span>VAT (${p.taxRate}%)</span><span>${money(p.tax)}</span></div>`:''}<div class="sum"><span>TOTAL</span><span>${money(p.total)}</span></div></div>
${payText[p.type]&&p.total>0?`<div class="paybtn">${esc(payText[p.type])}</div>`:''}
${p.notes?`<p class="docnotes"><b>ADDITIONAL NOTES</b>${esc(p.notes)}</p>`:''}${payText[p.type]?`<p class="docnotes"><b>EFT BANK DETAILS</b>${bank.map(([k,v])=>`${k}: ${v}`).join('\n')}\nPayment reference: ${esc(ref)}</p>`:''}<div class="docnotice">${esc(help[p.type])}</div>
<div class="docfoot">LINK is a ecosystem connected through projects, media, community, and impact.<br>A civic moment that advances other.<strong>Contact LINK</strong>office@getlinked.co.za &nbsp;•&nbsp; www.getlinked.co.za &nbsp;•&nbsp; +27 74 571 8332<span>GET LINK (PTY) LTD</span></div>`}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function api(path,opts={}){let r=await fetch(path,{...opts,headers:{'Content-Type':'application/json','x-link-studio-password':pass,...opts.headers}});let j=await r.json().catch(()=>({error:'Unexpected server response'}));if(!r.ok)throw Error(j.error||'Request failed');return j}
$('loginBtn').onclick=async()=>{pass=$('password').value;try{await api('/api/documents');sessionStorage.setItem('linkStudioPass',pass);$('loginView').classList.add('hidden');$('app').classList.remove('hidden');$('adminBtn').classList.remove('hidden');$('docDate').value=new Date().toISOString().slice(0,10);addRow();await loadHistory();showPage()}catch(e){$('loginError').textContent='Password not accepted or server is not configured yet.'}};
if(pass){$('password').value=pass;$('loginBtn').click()}
$('docType').onchange=()=>{$('typeHelp').textContent=help[$('docType').value];$('emailSubject').value=`${titles[$('docType').value]} | GET LINK`;$('emailMessage').value=help[$('docType').value]};
$('toDetails').onclick=()=>{if(!$('docDate').value)return alert('Please select a document date.');$('typeHelp').textContent=help[$('docType').value];$('emailSubject').value=`${titles[$('docType').value]} | GET LINK`;$('emailMessage').value=help[$('docType').value];setStep(2)};
$('addProduct').onclick=()=>addRow();$('discount').oninput=updateTotal;$('tax').oninput=updateTotal;
$('csvButton').onclick=()=>$('csvFile').click();
$('csvFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;const txt=await f.text();const lines=txt.split(/\r?\n/).filter(x=>x.trim());const sep=(lines[0].match(/;/g)||[]).length>(lines[0].match(/,/g)||[]).length?';':',';const cells=line=>{let a=[],v='',q=false;for(let i=0;i<line.length;i++){let c=line[i];if(c==='"'&&line[i+1]==='"'&&q){v+='"';i++}else if(c==='"')q=!q;else if(c===sep&&!q){a.push(v.trim());v=''}else v+=c}a.push(v.trim());return a};const head=cells(lines.shift()).map(x=>x.toLowerCase().replace(/[^a-z]/g,''));const idx=(names,def)=>{let i=head.findIndex(x=>names.includes(x));return i<0?def:i};const di=idx(['description','product','service','item'],0),qi=idx(['quantity','qty'],1),ai=idx(['amount','price','unitprice'],2),ni=idx(['notes','note'],3);$('products').innerHTML='';for(const line of lines){const c=cells(line);if(c.every(x=>!x))continue;addRow({description:c[di]||'',quantity:csvNumber(c[qi])||1,amount:csvNumber(c[ai]),notes:c[ni]||''})}updateTotal();e.target.value='';};
$('backType').onclick=()=>setStep(1);$('toEmail').onclick=()=>{if(!$('clientName').value.trim()&&!$('contactPerson').value.trim())return alert('Please enter a company or client name.');setStep(3)};$('backDetails').onclick=()=>setStep(2);
$('toPreview').onclick=()=>{let p=payload();if(!p.recipients.length)return alert('Please enter at least one client email address.');if(p.recipients.some(x=>!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)))return alert('Please check the email addresses.');currentRef=refCode(p);$('preview').innerHTML=previewHTML(p,currentRef);$('sendStatus').innerHTML='';$('sendBtn').disabled=false;$('sendBtn').textContent='Send document';setStep(4)};$('backEmail').onclick=()=>setStep(3);$('printBtn').onclick=()=>window.print();
$('sendBtn').onclick=async()=>{let p=payload();$('sendBtn').disabled=true;$('sendBtn').textContent='Sending…';$('sendStatus').innerHTML='<div class="notice">Preparing your PDF and sending the email copies.</div>';try{let out=await api('/api/send',{method:'POST',body:JSON.stringify({...p,reference:currentRef})});$('sendStatus').innerHTML=`<div class="status success">Document sent successfully. Reference: <b>${esc(out.reference)}</b>. Founder copy and PDF attachment included.</div>${out.payWarning?`<div class="status error">${esc(out.payWarning)}</div>`:''}`;$('sendBtn').textContent='Sent';await loadHistory()}catch(e){$('sendStatus').innerHTML=`<div class="status error">${esc(e.message)}</div>`;$('sendBtn').disabled=false;$('sendBtn').textContent='Try again'}};
const selected=new Set();
function renderHistory(){
  for(const id of selected)if(!records.some(x=>x.id===id))selected.delete(id);
  const newest=records.slice().sort((a,b)=>String(b.sentAt).localeCompare(String(a.sentAt)));
  $('history').innerHTML=newest.length?newest.map(x=>`<label class="record"><input type="checkbox" value="${esc(x.id)}"${selected.has(x.id)?' checked':''}><span><b>${esc(x.reference)}</b><br>${esc(x.typeLabel||x.type)}</span><span>${esc(x.clientName)}<br>${esc(x.recipients?.join(', '))}</span><span>${dateISO(x.date)}<br>${money(x.total)}</span><span>${esc(x.status||'Sent')}</span></label>`).join(''):'<p class="muted">No documents have been sent yet.</p>';
  updateSelection()}
function updateSelection(){const n=selected.size;$('deleteSelected').disabled=!n;$('deleteSelected').textContent=n?`Delete selected (${n})`:'Delete selected';$('selectAll').checked=!!n&&n===records.length;$('selectAll').indeterminate=n>0&&n<records.length}
async function loadHistory(){try{let r=await api('/api/documents');records=r.documents||[];renderHistory()}catch(e){$('history').innerHTML=`<p class="muted">${esc(e.message)}</p>`}}
$('history').onchange=e=>{if(e.target.type!=='checkbox')return;e.target.checked?selected.add(e.target.value):selected.delete(e.target.value);updateSelection()};
$('selectAll').onchange=e=>{selected.clear();if(e.target.checked)records.forEach(x=>selected.add(x.id));renderHistory()};
$('deleteSelected').onclick=async()=>{
  const ids=[...selected];
  if(!confirm(`Permanently delete ${ids.length} document(s) from the register? Emails already sent cannot be recalled.`))return;
  $('deleteSelected').disabled=true;$('adminStatus').innerHTML='';
  try{await api('/api/documents',{method:'DELETE',body:JSON.stringify({ids})});records=records.filter(x=>!selected.has(x.id));selected.clear();$('adminStatus').innerHTML=`<div class="status success">Deleted ${ids.length} document(s).</div>`}
  catch(e){$('adminStatus').innerHTML=`<div class="status error">${esc(e.message)}</div>`}
  renderHistory()};
// The admin page lives at #admin, so the browser's Back button works too.
function showPage(){
  if($('loginView').classList.contains('hidden')){
    const admin=location.hash==='#admin';
    $('app').classList.toggle('hidden',admin);$('adminView').classList.toggle('hidden',!admin);
    $('adminBtn').classList.toggle('hidden',admin);
    $('adminStatus').innerHTML='';selected.clear();window.scrollTo(0,0);
    if(admin){renderHistory();loadHistory()}
  }}
window.addEventListener('hashchange',showPage);
$('adminBtn').onclick=()=>{location.hash='admin'};
$('backStudio').onclick=()=>{location.hash=''};
$('refreshHistory').onclick=loadHistory;$('exportHistory').onclick=()=>{let rows=[['Reference','Type','Date','Client','Total','Recipient','Status'],...records.map(x=>[x.reference,x.typeLabel||x.type,x.date,x.clientName,x.total,x.recipients?.join('; '),x.status])];let csv=rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='LINK-document-register.csv';a.click();URL.revokeObjectURL(a.href)};

// Email tags: the contact email is added automatically.
var emails=[],autoEmail='';
const splitEmails=s=>String(s).split(/[;,\s]+/).filter(Boolean);
function renderEmails(){$('chips').innerHTML='';emails.forEach(e=>{const c=document.createElement('span');c.style.cssText='background:#f3f0eb;border-radius:20px;padding:6px 8px 6px 14px;font-size:13px';c.textContent=e;const x=document.createElement('button');x.className='remove';x.textContent='×';x.setAttribute('aria-label','Remove '+e);x.onclick=()=>{emails=emails.filter(v=>v!==e);renderEmails()};c.append(' ',x);$('chips').append(c)})}
function addEmails(s){for(const e of splitEmails(s))if(!emails.some(v=>v.toLowerCase()===e.toLowerCase()))emails.push(e);renderEmails()}
function syncEmail(){const v=$('clientEmail').value.trim();if(v===autoEmail)return;emails=emails.filter(e=>e!==autoEmail);autoEmail=v;addEmails(v)}
$('clientEmail').addEventListener('change',syncEmail);
$('toEmail').addEventListener('click',syncEmail);
const takeNewEmail=()=>{addEmails($('newEmail').value);$('newEmail').value=''};
$('addEmail').onclick=takeNewEmail;
$('newEmail').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();takeNewEmail()}};
const showPreview=$('toPreview').onclick;$('toPreview').onclick=()=>{takeNewEmail();showPreview()};

// Fill the whole form from pasted spreadsheet cells or a CSV file.
const COLUMNS={clientName:['client','clientname','company','companyname'],clientType:['clienttype'],contactPerson:['contactperson','contact','contactname'],contactNumber:['contactnumber','phone','cell'],clientEmail:['email','clientemail','emailaddress'],paymentType:['paymenttype'],serviceName:['service','servicename','project'],serviceDate:['servicedate','startdate'],serviceTime:['servicetime','starttime'],serviceLocation:['location','servicelocation','venue'],notes:['notes','instructions'],discount:['discount'],tax:['vat','tax'],description:['description','product','item'],quantity:['quantity','qty'],amount:['amount','price','unitprice'],itemNotes:['itemnotes','productnotes']};
function parseTable(text){const first=text.split('\n')[0];const sep=first.includes('\t')?'\t':first.split(';').length>first.split(',').length?';':',';const rows=[[]];let v='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'&&text[i+1]==='"'){v+='"';i++}else if(c==='"')q=false;else v+=c}else if(c==='"'&&!v)q=true;else if(c===sep){rows.at(-1).push(v.trim());v=''}else if(c==='\n'){rows.at(-1).push(v.trim());v='';rows.push([])}else if(c!=='\r')v+=c}rows.at(-1).push(v.trim());return rows.filter(r=>r.some(Boolean))}
const toDate=s=>{let m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s),y,mo,d;if(m)[,y,mo,d]=m;else if(m=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(s))[,d,mo,y]=m;else return'';if(y.length===2)y='20'+y;return`${y}-${mo.padStart(2,'0')}-${d.padStart(2,'0')}`};
function fillClient(rows){
  const get=k=>rows.map(r=>r[k]).find(Boolean)||'';
  for(const id of ['clientName','contactPerson','contactNumber','serviceName','serviceLocation','notes','tax'])$(id).value=id==='tax'?(csvNumber(get(id))||''):get(id);
  $('discount').value=csvNumber(get('discount'));
  $('paymentType').value=/month/i.test(get('paymentType'))?'monthly':'once-off';
  const type=get('clientType').toLowerCase(),opt=[...$('clientType').options].find(o=>o.value===type);if(opt)$('clientType').value=type;
  $('serviceDate').value=toDate(get('serviceDate'));
  const t=/^(\d{1,2})[:h](\d{2})/.exec(get('serviceTime'));$('serviceTime').value=t?`${t[1].padStart(2,'0')}:${t[2]}`:'';
  const list=splitEmails(get('clientEmail'));emails=[];autoEmail=list[0]||'';$('clientEmail').value=autoEmail;addEmails(list.join(';'));
  $('products').innerHTML='';
  rows.filter(r=>r.description||r.amount).forEach(r=>addRow({description:r.description,quantity:csvNumber(r.quantity)||1,amount:csvNumber(r.amount),notes:r.itemNotes}));
  if(!$('products').children.length)addRow();
  updateTotal();
  const missed=get('serviceDate')&&!$('serviceDate').value?' Please check the service date.':'';
  $('pasteStatus').textContent=`Filled ${get('clientName')||get('contactPerson')}. Please check the details before continuing.${missed}`;
}
function importTable(text){
  const table=parseTable(text.replace(/^\uFEFF/,''));
  let [head,...body]=table;
  let keys=(head||[]).map(h=>{const n=h.toLowerCase().replace(/[^a-z]/g,'');return Object.keys(COLUMNS).find(k=>COLUMNS[k].includes(n))});
  // No heading row: read the cells in the template's column order.
  if(keys.filter(Boolean).length<3){
    if(!table.length||table[0].length<14){$('pasteStatus').textContent='Copy the whole row, from the Client column through to Amount.';return}
    keys=Object.keys(COLUMNS);body=table;
  }
  if(!body.length||!(keys.includes('clientName')||keys.includes('contactPerson'))){$('pasteStatus').textContent='No client found. Copy from the row that has the client name.';return}
  // A row with no client name belongs to the client above it.
  const groups=new Map();let current='';
  for(const cells of body){const r={};keys.forEach((k,i)=>{if(k&&cells[i])r[k]=cells[i]});current=r.clientName||r.contactPerson||current;if(!groups.has(current))groups.set(current,[]);groups.get(current).push(r)}
  const names=[...groups.keys()],pick=$('clientPick');
  pick.classList.toggle('hidden',names.length<2);
  pick.innerHTML='<option value="">Choose a client…</option>'+names.map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('');
  pick.onchange=()=>{if(pick.value!=='')fillClient(groups.get(names[pick.value]))};
  if(names.length<2)fillClient(groups.get(names[0]));else $('pasteStatus').textContent=`${names.length} clients found. Choose one above.`;
}
$('pasteData').addEventListener('paste',()=>setTimeout(()=>importTable($('pasteData').value)));
$('fillPaste').onclick=()=>importTable($('pasteData').value);
$('fullCsvButton').onclick=()=>$('fullCsvFile').click();
$('fullCsvFile').onchange=async e=>{const f=e.target.files[0];if(f)importTable(await f.text());e.target.value=''};
$('csvTemplate').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['Client,Contact Person,Contact Number,Email,Payment Type,Service,Service Date,Service Time,Location,Notes,Discount,VAT,Description,Quantity,Amount,Item Notes\r\n'],{type:'text/csv'}));a.download='LINK-client-template.csv';a.click();URL.revokeObjectURL(a.href)};
