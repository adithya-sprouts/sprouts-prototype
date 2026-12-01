window.SproutsDialerIdentity=window.parent!==window && window.parent.SproutsDialerIdentity || (()=>{
  const root=new URL('../',document.currentScript.src);
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const logos=new Map((typeof REAL_CO==='undefined'?[]:REAL_CO).map(([name,,file])=>[name.toLowerCase(),'assets/company-logos/'+file]));
  logos.set('notion','assets/connectors/notion.png');
  // Official company marks from linear.app/brand and vercel.com/geist/brands.
  logos.set('linear','assets/company-logos/linear.svg');
  logos.set('vercel','assets/company-logos/vercel.svg');
  const edgeToEdge=new Set(['gusto','carta','navan','checkout.com','marqeta','mollie','paddle','nubank','monzo','remitly','avidxchange','notion']);
  function company(name){
    if(!name)return '';
    const src=logos.get(String(name).trim().toLowerCase()), initials=String(name).trim().slice(0,2).toUpperCase();
    const normalized=String(name).trim().toLowerCase();
    const fit=normalized==='linear'?'tile':normalized==='vercel'?'symbol':edgeToEdge.has(normalized)?'edge':['razorpay','freshworks'].includes(normalized)?'inset':'padded';
    return '<span class="sl-company"><span class="sl-logo" data-fit="'+fit+'" aria-hidden="true">'+safe(initials)+(src?'<img alt="" src="'+safe(new URL(src,root).href)+'" onerror="this.remove()">':'')+'</span><span>'+safe(name)+'</span></span>';
  }
  function roleCompany(role,name){
    return '<span class="sl-role-company">'+(role?'<span>'+safe(role)+'</span>':'')+(role&&name?'<span aria-hidden="true">·</span>':'')+company(name)+'</span>';
  }
  return {company,roleCompany};
})();
