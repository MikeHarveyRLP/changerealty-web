'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=function installSharedPages(app){
 const root=__dirname,publicRoot=path.join(root,'public');
 const header=fs.readFileSync(path.join(root,'templates/header.html'),'utf8');
 const footer=fs.readFileSync(path.join(root,'templates/footer.html'),'utf8');
 const files=new Set(fs.readdirSync(publicRoot).filter(f=>f.endsWith('.html')));
 function render(file,status,req,res){
  let nav=header;
  const current=req.path==='/'?'/':req.path==='/map.html'?'/map':req.path;
  nav=nav.replace(/<a href="([^"]+)">/g,(all,href)=>href===current?`<a href="${href}" aria-current="page">`:all);
  const page=fs.readFileSync(path.join(publicRoot,file),'utf8').replace('<!--SITE_HEADER-->',nav).replace('<!--SITE_FOOTER-->',footer);
  res.status(status).type('html').send(page);
 }
 app.use((req,res,next)=>{
  if(!['GET','HEAD'].includes(req.method))return next();
  const file=req.path==='/'?'index.html':req.path==='/map'?'map.html':req.path.slice(1);
  if(!files.has(file))return next();
  return render(file,file==='notfound.html'?404:200,req,res);
 });
 return (req,res)=>render('notfound.html',404,req,res);
};
