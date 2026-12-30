import PDFDocument from 'pdfkit';
import { readFileSync } from 'node:fs';
import { labels, help, bank, money, shortDate, regNo } from './_content.js';

const asset=name=>readFileSync(new URL(`../assets/${name}`,import.meta.url));
const C={wine:'#7b1c1c',teal:'#1b7b61',gold:'#d4af37',ink:'#252525',muted:'#6f6963',ivory:'#f8f5ef',line:'#e9e3da',white:'#ffffff'};
const PAGE_W=595.28,PAGE_H=841.89,L=42,R=PAGE_W-42,W=R-L;
const BOTTOM=PAGE_H-118; // content stops here; the footer sits below
const SANS='Helvetica',BOLD='Helvetica-Bold';
// x = left edge, w = width of each table column
const COLS=[
  {title:'DESCRIPTION',x:L+10,w:163},
  {title:'QTY',x:L+181,w:30,align:'right'},
  {title:'UNIT AMOUNT',x:L+219,w:78,align:'right'},
  {title:'NOTES',x:L+311,w:100},
  {title:'TOTAL',x:L+419,w:W-429,align:'right'}
];

export function pdfBuffer(p){
  return new Promise((resolve,reject)=>{
    try{
      const d=new PDFDocument({size:'A4',margins:{top:42,left:L,right:42,bottom:PAGE_H-BOTTOM},bufferPages:true,
        info:{Title:`${labels[p.type]} ${p.reference}`,Author:'GET LINK (PTY) LTD'}});
      const chunks=[];d.on('data',x=>chunks.push(x));d.on('end',()=>resolve(Buffer.concat(chunks)));d.on('error',reject);
      d.registerFont('Serif',asset('fonts/gelasio-400.ttf'));
      d.registerFont('SerifBold',asset('fonts/gelasio-700.ttf'));
      const logo=d.openImage(asset('link-logo.png'));

      const text=(s,x,y,{font=SANS,size=9,color=C.ink,...o}={})=>d.font(font).fontSize(size).fillColor(color).text(String(s??''),x,y,o);
      const height=(s,width,{font=SANS,size=9,...o}={})=>d.font(font).fontSize(size).heightOfString(String(s||' '),{width,...o});
      const rule=(y,color,weight=1,x1=L,x2=R)=>d.moveTo(x1,y).lineTo(x2,y).lineWidth(weight).strokeColor(color).stroke();
      const box=(x,y,w,h,color,r=6)=>d.roundedRect(x,y,w,h,r).fill(color);
      const topBand=()=>{d.rect(0,0,PAGE_W,9).fill(C.wine);d.rect(0,9,PAGE_W,2.5).fill(C.gold)};
      let y;
      const newPage=()=>{d.addPage();topBand();
        text(`${labels[p.type]}  |  ${p.reference}`,L,28,{font:BOLD,size:8,color:C.muted,width:W,align:'right',lineBreak:false});y=52};
      const ensure=h=>{if(y+h>BOTTOM){newPage();return true}return false};

      // Header
      topBand();
      d.image(logo,L,32,{width:66});
      const title=labels[p.type]||'LINK DOCUMENT';
      let size=23;while(size>13&&d.font('SerifBold').fontSize(size).widthOfString(title)>270)size--;
      text(title,L+80,63-size,{font:'SerifBold',size,color:C.wine,lineBreak:false});
      text('We’re the LINK',L+80,72,{font:'Serif',size:11,color:C.teal,lineBreak:false});
      text(`Reg. no: ${regNo}`,L+80,89,{size:8,color:C.muted,lineBreak:false});
      text('REFERENCE',R-160,35,{font:BOLD,size:7,color:C.muted,width:160,align:'right',characterSpacing:1});
      text(p.reference,R-160,46,{font:BOLD,size:10,width:160,align:'right'});
      text('DATE',R-160,69,{font:BOLD,size:7,color:C.muted,width:160,align:'right',characterSpacing:1});
      text(shortDate(p.date),R-160,80,{size:10,width:160,align:'right'});
      rule(112,C.wine,1.5);

      // Client and service details
      const fields=[
        [p.clientType==='company'?'COMPANY':'CLIENT',p.clientName],['CONTACT PERSON',p.contactPerson],
        ['CONTACT NUMBER',p.contactNumber],['SERVICE / PROJECT',p.serviceName],
        ['SERVICE START',`${shortDate(p.serviceDate)} ${p.serviceTime||''}`.trim()],['LOCATION',p.serviceLocation],
        ['PAYMENT TYPE',p.paymentType==='monthly'?'Monthly':'Once-off']
      ];
      const colW=(W-52)/2,rows=[];
      for(let i=0;i<fields.length;i+=2){const pair=fields.slice(i,i+2);
        rows.push({pair,h:Math.max(...pair.map(f=>height(f[1],colW,{size:10})))+22})}
      const cardH=rows.reduce((a,r)=>a+r.h,0)+18;
      y=128;box(L,y,W,cardH,C.ivory,8);
      let fy=y+14;
      for(const row of rows){
        row.pair.forEach(([label,value],i)=>{const x=L+18+i*(colW+16);
          text(label,x,fy,{font:BOLD,size:7,color:C.teal,characterSpacing:.8,width:colW});
          text(value||'-',x,fy+11,{size:10,width:colW})});
        fy+=row.h;
      }
      y+=cardH+20;

      // Line items
      const tableHead=()=>{box(L,y,W,25,C.wine,4);
        for(const c of COLS)text(c.title,c.x,y+9,{font:BOLD,size:7.5,color:C.white,width:c.w,align:c.align,characterSpacing:.5,lineBreak:false});
        y+=25};
      ensure(70);tableHead();
      const items=p.items?.length?p.items:[{description:'No line items',empty:true}];
      items.forEach((it,n)=>{
        const qty=Number(it.quantity)||0,amount=Number(it.amount)||0;
        const values=it.empty?[it.description]:[it.description,qty,money(amount),it.notes,money(qty*amount)];
        const h=Math.min(380,Math.max(...values.map((v,i)=>height(v,COLS[i].w))))+17;
        if(ensure(h))tableHead();
        if(n%2)d.rect(L,y,W,h).fill(C.ivory);
        values.forEach((v,i)=>text(v,COLS[i].x,y+9,{width:COLS[i].w,align:COLS[i].align,height:h-12,ellipsis:true,font:i===4?BOLD:SANS}));
        y+=h;rule(y,C.line,.7);
      });

      // Totals
      y+=14;ensure(105);
      const tx=R-230;
      for(const [label,value] of [['Subtotal',p.sub],['Discount',p.discount],...(p.taxRate?[[`VAT (${p.taxRate}%)`,p.tax]]:[])]){
        text(label,tx+14,y,{color:C.muted,lineBreak:false});
        text(money(value),tx,y,{width:216,align:'right'});y+=16;
      }
      y+=6;box(tx,y,230,42,C.wine);
      text('TOTAL',tx+14,y+17,{font:BOLD,size:9,color:C.gold,characterSpacing:1.5,lineBreak:false});
      let ts=18;while(ts>10&&d.font('SerifBold').fontSize(ts).widthOfString(money(p.total))>150)ts--;
      text(money(p.total),tx+60,y+22-ts*.62,{font:'SerifBold',size:ts,color:C.white,width:156,align:'right',features:['lnum'],lineBreak:false});
      y+=54;
      if(p.payUrl){
        ensure(58);box(tx,y,230,32,C.teal);
        text(p.payLabel,tx,y+10,{font:BOLD,size:11,color:C.white,width:230,align:'center',lineBreak:false});
        d.link(tx,y,230,32,p.payUrl);
        text('Secure payment via Paystack',tx,y+37,{size:7.5,color:C.muted,width:230,align:'center',lineBreak:false});
        y+=50;
      }
      y+=8;

      // Notes
      if(p.notes){
        ensure(Math.min(height(p.notes,W,{lineGap:2})+20,200));
        text('ADDITIONAL NOTES',L,y,{font:BOLD,size:7.5,color:C.teal,characterSpacing:.8});
        const before=d.bufferedPageRange().count;
        text(p.notes,L,y+13,{width:W,lineGap:2});
        if(d.bufferedPageRange().count>before)topBand();
        y=d.y+16;
      }

      // EFT details, three per row
      if(['quotation','invoice','payment-reminder'].includes(p.type)){
        ensure(92);text('EFT BANK DETAILS',L,y,{font:BOLD,size:7.5,color:C.teal,characterSpacing:.8});
        [...bank,['Payment reference',p.reference]].forEach(([k,v],i)=>{const x=L+(i%3)*(W/3),yy=y+14+Math.floor(i/3)*24;
          text(k,x,yy,{size:7.5,color:C.muted,lineBreak:false});text(v,x,yy+10,{font:BOLD,size:9,width:W/3-8})});
        y+=92;
      }

      // Instructions for this document type
      if(help[p.type]){
        const h=height(help[p.type],W-34,{lineGap:2})+22;ensure(h);
        d.rect(L,y,W,h).fill(C.ivory);d.rect(L,y,3.5,h).fill(C.gold);
        text(help[p.type],L+18,y+11,{width:W-34,lineGap:2});
      }

      // Footer on every page
      const pages=d.bufferedPageRange();
      for(let i=0;i<pages.count;i++){
        d.switchToPage(i);d.page.margins.bottom=0;
        const top=PAGE_H-102,line={width:W,align:'center',lineBreak:false};
        rule(top,C.gold,1);
        text('LINK is a ecosystem connected through projects, media, community, and impact.',L,top+12,{size:8,color:C.muted,...line});
        text('A civic moment that advances other.',L,top+23,{size:8,color:C.muted,...line});
        text('Contact LINK',L,top+40,{font:BOLD,size:8.5,color:C.teal,...line});
        text('office@getlinked.co.za  •  www.getlinked.co.za  •  +27 74 571 8332',L,top+53,{size:8,...line});
        text('GET LINK (PTY) LTD',L,top+66,{font:BOLD,size:7.5,color:C.wine,characterSpacing:.8,...line});
        if(pages.count>1)text(`Page ${i+1} of ${pages.count}`,L,top+66,{size:7.5,color:C.muted,width:W,align:'right',lineBreak:false});
        d.rect(0,PAGE_H-9,PAGE_W,9).fill(C.wine);
      }
      d.end();
    }catch(e){reject(e)}
  });
}
