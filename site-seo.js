'use strict';
const SITE_ORIGIN='https://www.changerealty.ca';
const PAGE_PATHS=['/','/about.html','/buying.html','/selling.html','/mortgage-calculator.html','/home-evaluation.html','/heretohelp.html','/waste-calendar.html','/map','/contact.html','/privacy.html'];
function installSeo(app){
 app.use((req,res,next)=>{
  const host=String(req.hostname||'').toLowerCase();
  if(host==='changerealty.ca'&&(req.method==='GET'||req.method==='HEAD'))return res.redirect(301,SITE_ORIGIN+req.originalUrl);
  const path=req.path.toLowerCase();
  const editorOrApi=/^\/(studio|api)(\/|$)/.test(path);
  const filteredSearch=['/map','/map.html'].includes(path)&&Boolean(req.originalUrl.includes('?'));
  const previewQuery=Object.prototype.hasOwnProperty.call(req.query||{},'editorPreview');
  if(host!=='www.changerealty.ca'||editorOrApi||path==='/listing.html'||path==='/account.html'||path==='/notfound.html'||filteredSearch||previewQuery)res.setHeader('X-Robots-Tag','noindex, follow');
  next();
 });
 app.get('/robots.txt',(req,res)=>res.type('text/plain').send('User-agent: *\nAllow: /\nDisallow: /studio/\nDisallow: /api/\nSitemap: '+SITE_ORIGIN+'/sitemap.xml\n'));
 app.get('/sitemap.xml',(req,res)=>{
  res.setHeader('Cache-Control','public, max-age=3600');
  res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+PAGE_PATHS.map(path=>'  <url><loc>'+SITE_ORIGIN+path+'</loc></url>').join('\n')+'\n</urlset>\n');
 });
}
module.exports={installSeo,SITE_ORIGIN,PAGE_PATHS};
