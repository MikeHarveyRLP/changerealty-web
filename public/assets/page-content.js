(() => {
 'use strict';
 const key=document.body.dataset.editorPage;
 if(!key)return;
 const fonts={manrope:'Manrope, Arial, sans-serif','dm-sans':'"DM Sans", Arial, sans-serif',georgia:'Georgia, serif',arial:'Arial, sans-serif'};
 const baseline=new Map();let previewActive=false;
 const image=document.querySelector('[data-page-image="portrait"]'),originalImage=image?.getAttribute('src');
 function render(c){
  if(!c||typeof c!=='object')return;
  document.querySelectorAll('[data-page-copy]').forEach(el=>{
   if(!baseline.has(el))baseline.set(el,el.innerHTML);
   const value=c.copy?.[el.dataset.pageCopy];
   if(typeof value==='string'&&value.trim()&&value.length<=6000)el.textContent=value.replace(/[↗→←]/g,'').trim();
   else el.innerHTML=baseline.get(el);
  });
  for(const [name,field]of [['--page-heading-font','headingFont'],['--page-body-font','bodyFont']]){
   if(fonts[c[field]])document.documentElement.style.setProperty(name,fonts[c[field]]);
   else document.documentElement.style.removeProperty(name);
  }
  for(const [name,field,min,max]of [['--page-heading-size','headingSize',26,64],['--page-body-size','bodySize',13,22]]){
   if(Number.isFinite(c[field])&&c[field]>=min&&c[field]<=max)document.documentElement.style.setProperty(name,c[field]+'px');
   else document.documentElement.style.removeProperty(name);
  }
  document.documentElement.classList.toggle('cms-page-heading-size',Number.isFinite(c.headingSize)&&c.headingSize>=26&&c.headingSize<=64);
  document.documentElement.classList.toggle('cms-page-body-size',Number.isFinite(c.bodySize)&&c.bodySize>=13&&c.bodySize<=22);
  document.documentElement.classList.toggle('cms-page-heading-font',Boolean(fonts[c.headingFont]));
  document.documentElement.classList.toggle('cms-page-body-font',Boolean(fonts[c.bodyFont]));
  if(image){let next=originalImage;try{const u=new URL(c.portraitUrl);if(u.protocol==='https:'&&u.hostname==='cdn.sanity.io')next=u.href}catch{}image.src=next;}
  for(const [field,css]of [['sectionHeadingSize','--page-h2-size'],['subheadingSize','--page-h3-size'],['labelSize','--page-label-size']]){const n=c[field];if(Number.isFinite(n)&&n>=10&&n<=56)document.documentElement.style.setProperty(css,n+'px');else document.documentElement.style.removeProperty(css)}
  for(const [field,cls]of [['sectionHeadingSize','cms-page-h2-size'],['subheadingSize','cms-page-h3-size'],['labelSize','cms-page-label-size']])document.documentElement.classList.toggle(cls,Number.isFinite(c[field])&&c[field]>=10&&c[field]<=56);
  document.querySelectorAll('main :is(h1,h2,h3)[data-page-copy]').forEach(el=>{const n=c.textSizes?.[el.dataset.pageCopy];const valid=Number.isFinite(n)&&n>=14&&n<=72;el.classList.toggle('cms-individual-heading-size',valid);if(valid)el.style.setProperty('--individual-heading-size',n+'px');else el.style.removeProperty('--individual-heading-size')});
  for(const name of ['additionalPhoto1','additionalPhoto2']){const el=document.querySelector('[data-page-image="'+name+'"]');if(!el)continue;let url=null;try{const u=new URL(c[name+'Url']);if(u.protocol==='https:'&&u.hostname==='cdn.sanity.io')url=u.href}catch{}if(url){el.src=url;el.alt=String(c[name+'Alt']||'');el.hidden=false}else{el.hidden=true;el.removeAttribute('src')}}
  document.querySelectorAll('main h1,main h2,main h3').forEach(el=>{const v=c.textBold?.[el.dataset.pageCopy]??c.headingBold;if(typeof v==='boolean')el.style.fontWeight=v?'700':'400';else el.style.removeProperty('font-weight')});document.querySelectorAll('main p[data-page-copy]').forEach(el=>{if(typeof c.bodyBold==='boolean')el.style.fontWeight=c.bodyBold?'700':'400';else el.style.removeProperty('font-weight')});
  document.documentElement.classList.add('cms-page-active');
 }
 if(new URLSearchParams(location.search).get('editorPreview')==='1'){
  const origin=window.APP_CONFIG?.SANITY_STUDIO_ORIGIN||location.origin;
  window.addEventListener('message',e=>{if(e.origin!==origin||e.source!==parent||e.data?.type!=='changerealty-page-preview'||e.data?.page!==key)return;previewActive=true;render(e.data.content)});
 }
 fetch('/api/content/pages/'+encodeURIComponent(key),{signal:AbortSignal.timeout(5000)}).then(r=>r.ok?r.json():null).then(j=>{if(!previewActive&&j?.content)render(j.content)}).catch(()=>{});
})();
