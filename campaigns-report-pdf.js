/* A real, vector PDF download of the same filtered Results snapshot. */
(function(host){
  'use strict';
  const base=typeof document==='object'?new URL('.',document.currentScript.src).href:'';
  let ready;
  function script(path,name){
    if(host[name])return Promise.resolve(host[name]);
    return new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src=new URL(path,base).href;tag.onload=()=>resolve(host[name]);tag.onerror=()=>{tag.remove();reject(new Error('PDF library could not load'));};document.head.append(tag);});
  }
  async function libraries(){
    if(!ready)ready=Promise.all([script('vendor/pdf-lib/pdf-lib-1.17.1.min.js','PDFLib'),script('vendor/pdf-lib/fontkit-1.1.1.min.js','fontkit')]).catch(error=>{ready=null;throw error;});
    const [PDFLib,fontkit]=await ready;
    return {PDFLib,fontkit};
  }
  async function create(report,options={}){
    const {PDFLib,fontkit}=options.libraries||await libraries();
    const {PDFDocument,rgb}=PDFLib,pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
    const getFont=async(weight)=>{if(options.fonts?.[weight])return options.fonts[weight];const response=await fetch(new URL('studio/fonts/Manrope-'+weight+'.ttf',base));if(!response.ok)throw new Error('Report font unavailable');return response.arrayBuffer();};
    const [regular,strong]=await Promise.all([getFont(400).then(bytes=>pdf.embedFont(bytes,{subset:true})),getFont(600).then(bytes=>pdf.embedFont(bytes,{subset:true}))]);
    const generated=options.now||new Date();
    pdf.setTitle('Campaign results - '+report.channelLabel);pdf.setAuthor('Sprouts.ai');pdf.setSubject(report.campaigns.map(c=>c.name).join(', '));pdf.setCreationDate(generated);
    const W=841.89,H=595.28,M=38,C=W-2*M;
    const color={ink:rgb(.086,.094,.114),muted:rgb(.39,.43,.49),accent:rgb(.18,.36,.91),positive:rgb(.08,.58,.40),warning:rgb(.72,.47,.03),quiet:rgb(.55,.59,.65),line:rgb(.89,.90,.93),soft:rgb(.97,.975,.985),blue:rgb(.93,.95,1)};
    let page,y;
    const line=(x1,y1,x2,y2)=>page.drawLine({start:{x:x1,y:y1},end:{x:x2,y:y2},thickness:.65,color:color.line});
    function text(value,x,top,size=10,font=regular,ink=color.ink){page.drawText(String(value??'—'),{x,y:top-size,font,size,color:ink});}
    function wrap(value,width,size=10,font=regular){
      const result=[];
      for(const paragraph of String(value??'—').split('\n')){
        let row='';for(const word of paragraph.split(/\s+/)){
          if(font.widthOfTextAtSize((row?row+' ':'')+word,size)<=width){row+=(row?' ':'')+word;continue;}
          if(row)result.push(row);row='';
          for(const char of word){if(font.widthOfTextAtSize(row+char,size)>width){result.push(row);row='';}row+=char;}
        }result.push(row);
      }return result;
    }
    function newPage(){page=pdf.addPage([W,H]);y=H-M;text('Sprouts.ai',M,y,12,strong,color.accent);text('Campaign results',W-M-130,y,11,strong,color.muted);y-=27;line(M,y,W-M,y);y-=18;}
    function ensure(height){if(y-height<M+20)newPage();}
    function paragraph(value,{size=10,font=regular,ink=color.muted,width=C}={}){for(const row of wrap(value,width,size,font)){ensure(size+6);text(row,M,y,size,font,ink);y-=size+6;}}
    function heading(title){ensure(55);y-=12;text(title,M,y,14,strong);y-=27;}
    function table(title,headers,rows,widths){
      const firstHeight=rows.length?Math.max(31,Math.max(...rows[0].map((value,i)=>wrap(value,widths[i]-20,9).length))*14+16):0;
      ensure(firstHeight+85);
      heading(title);
      function header(){ensure(32);page.drawRectangle({x:M,y:y-27,width:C,height:27,color:color.soft});let x=M+10;headers.forEach((name,i)=>{text(name,x,y-7,9,strong,color.muted);x+=widths[i];});y-=27;}
      header();
      for(const values of rows){
        const cells=values.map((value,i)=>wrap(value,widths[i]-20,9)),height=Math.max(31,Math.max(...cells.map(cell=>cell.length))*14+16);
        if(y-height<M+25){newPage();text(title+' (continued)',M,y,12,strong);y-=25;header();}
        let x=M+10;cells.forEach((rows,i)=>{rows.forEach((row,index)=>text(row,x,y-8-index*14,9,i===0?strong:regular));x+=widths[i];});y-=height;line(M,y,W-M,y);
      }y-=10;
    }
    newPage();text('Campaign results',M,y,23,strong);y-=36;
    paragraph(report.channelLabel+'  ·  '+report.campaigns.length+' '+(report.allCampaigns?'':'selected ')+(report.campaigns.length===1?'campaign':'campaigns')+'  ·  All activity',{size:10,font:strong,ink:color.ink});
    paragraph('Generated '+generated.toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}),{size:9});y-=13;
    const cell=C/report.kpis.length,kpiHeight=99;ensure(kpiHeight);
    page.drawRectangle({x:M,y:y-kpiHeight,width:C,height:kpiHeight,color:color.soft,borderColor:color.line,borderWidth:.6});
    report.kpis.forEach((k,i)=>{const x=M+i*cell+13;if(i)line(M+i*cell,y,M+i*cell,y-kpiHeight);text(k.label,x,y-12,9,strong,color.muted);text(k.display,x,y-33,25,strong,color.ink);wrap(k.help,cell-26,8).slice(0,2).forEach((row,index)=>text(row,x,y-70-index*11,8,regular,color.muted));});y-=kpiHeight+10;
    heading(report.outcomeTitle);
    const max=Math.max(1,...report.outcomes.map(row=>row[1])),track=C-205;
    for(const [label,value,tone] of report.outcomes){ensure(24);text(label,M,y-2,10);page.drawRectangle({x:M+155,y:y-14,width:track,height:8,color:color.soft});if(value)page.drawRectangle({x:M+155,y:y-14,width:track*value/max,height:8,color:color[tone]||color.accent});const v=Number(value).toLocaleString('en-US');text(v,W-M-strong.widthOfTextAtSize(v,10),y-2,10,strong);y-=25;}
    const n=value=>Number(value).toLocaleString('en-US');
    table('Channel performance',['Channel',report.activityLabel,report.engagementLabel,'Positive outcomes','Meetings'],report.channelRows.map(row=>[row.name,n(row.activities),n(row.engagements),n(row.positive),n(row.meetings)]),[C*.24,C*.19,C*.21,C*.21,C*.15]);
    table('Campaign outcomes',['Campaign','Status',report.activityLabel,report.engagementLabel,'Meetings'],report.campaigns.map(row=>[row.name,row.status,n(row.activities),n(row.engagements),n(row.meetings)]),[C*.39,C*.13,C*.16,C*.19,C*.13]);
    const pages=pdf.getPages();pages.forEach((p,i)=>{page=p;line(M,30,W-M,30);text('Sprouts.ai  ·  '+report.channelLabel,M,23,8,regular,color.muted);const value=(i+1)+' / '+pages.length;text(value,W-M-regular.widthOfTextAtSize(value,8),23,8,regular,color.muted);});
    return pdf.save();
  }
  async function download(report){
    const bytes=await create(report),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    const anchor=document.createElement('a');anchor.href=url;anchor.download='campaign-results-'+(report.channels?.map(channel=>channel.toLowerCase()).join('-')||'all')+'-'+new Date().toISOString().slice(0,10)+'.pdf';document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  const api={create,download};host.SproutsCampaignReportPDF=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
