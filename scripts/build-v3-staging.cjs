// Build a separate, static staging bundle without modifying source files.
// Usage: node scripts/build-v3-staging.cjs
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'dist','v3-staging');
const ignored=new Set(['.git','.github','node_modules','dist','tests','docs','scripts','supabase']);
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
// Publish only browser-deliverable assets, not repository source or SQL.
const allowed=new Set(['.html','.css','.js','.mjs','.json','.svg','.png','.jpg','.jpeg','.gif','.webp','.ico','.woff','.woff2','.ttf','.otf','.webmanifest','.txt','.xml','.wasm','.mp3','.mp4','.webm','.pdf']);
const excludedNames=new Set(['staging-public-config.js','package.json','package-lock.json','tsconfig.json','wrangler.toml','wrangler.json','wrangler.jsonc']);
const cloudflareMetadataNames=new Set(['_headers']);
function copyStatic(src,dest,topLevel=false){
 for(const item of fs.readdirSync(src,{withFileTypes:true})){
  const name=item.name;
  if(name.startsWith('.')||excludedNames.has(name)||(topLevel&&ignored.has(name)))continue;
  const from=path.join(src,name),to=path.join(dest,name);
  if(item.isDirectory()){
   // Never publish migration files, tooling, or private directories.
   if(['supabase','migrations','sql','tests','docs','scripts','node_modules','src','types'].includes(name.toLowerCase()))continue;
   fs.mkdirSync(to,{recursive:true});copyStatic(from,to);
  }else if(item.isFile()&&(allowed.has(path.extname(name).toLowerCase())||cloudflareMetadataNames.has(name))){
   fs.copyFileSync(from,to);
  }
 }
}
copyStatic(root,out,true);
const stage=fs.readFileSync(path.join(root,'staging-public-config.js'),'utf8');
if(!stage.includes('SUPABASE_URL')||!stage.includes('SUPABASE_PUBLISHABLE_KEY'))throw Error('Staging configuration missing');
fs.writeFileSync(path.join(out,'public-config.js'),stage);
// Prevent staging from registering a production-style PWA service worker.
// This bundle must be served from a SEPARATE origin (not chat.tichor.com).
const chatPath=path.join(out,'chat.html');
let chat=fs.readFileSync(chatPath,'utf8');
const needle="navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})";
if(!chat.includes(needle))throw Error('Service worker registration marker changed; review before building');
chat=chat.replace(needle,"Promise.reject(new Error('Service worker disabled in V3 staging'))");
chat=chat.replace(/storageKey:'tichor-auth-session'/g,"storageKey:'tichor-v3-staging-auth-session'");
// Load the V3-only titanium/glass visual layer after existing inline styles.
if(!fs.existsSync(path.join(out,'v3-titanium-glass.css')))throw Error('V3 titanium glass stylesheet missing');
if(!chat.includes('</head>'))throw Error('Chat document head marker missing');
chat=chat.replace('</head>','<script>document.documentElement.setAttribute("data-v3-titanium","");</script><link rel="stylesheet" href="v3-titanium-glass.css?v=8"></head>');
if(!fs.existsSync(path.join(out,'v3-chat-mobile-polish.css'))||!fs.existsSync(path.join(out,'v3-chat-message-menu.js')))throw Error('V3 mobile chat assets missing');
chat=chat.replace('</head>','<link rel="stylesheet" href="v3-chat-mobile-polish.css?v=1"></head>');
chat=chat.replace('</body>','<script src="v3-chat-message-menu.js?v=1" defer></script></body>');
if(!fs.existsSync(path.join(out,'v3-chat-compose-tools.css'))||!fs.existsSync(path.join(out,'v3-chat-compose-tools.js')))throw Error('V3 composer tools assets missing');
chat=chat.replace('</head>','<link rel="stylesheet" href="v3-chat-compose-tools.css?v=1"></head>');
chat=chat.replace('</body>','<script src="v3-chat-compose-tools.js?v=1" defer></script></body>');
fs.writeFileSync(chatPath,chat);
// No service worker in staging output; avoid stale browser cache and cross-app scope.
fs.rmSync(path.join(out,'sw.js'),{force:true});
fs.rmSync(path.join(out,'manifest.webmanifest'),{force:true});
// Prevent production PWA metadata from being advertised by the staging bundle.
for(const html of fs.readdirSync(out).filter(x=>x.endsWith('.html'))){
 const p=path.join(out,html);
 let content=fs.readFileSync(p,'utf8');
 content=content.replace(/<link[^>]*rel=[\"']manifest[\"'][^>]*>/gi,'');
 fs.writeFileSync(p,content);
}

// Gate education pages before their application scripts execute. Static HTML remains public source, not a server authorization boundary.
const protectedPages=["academic-studio.html","ai-architect.html","aircrew-aptitude.html","discovery-lab.html","grade1-brain-academy.html","grade1-math.html","grade5-brain-games.html","grade5-comprehension.html","grade5-math.html","grade5.html","grade56-3d-lab.html","grade56-brain-arena.html","junior-cognitive-academy.html","junior-engineering-studio.html","kindergarten-brain-games.html","kindergarten-math.html","mcat-biochemistry.html","mcat-cars.html","mcat-exam.html","mcat-psychology.html","mcat-simulation-arena.html","mcat-studio.html","mcat-visual-centre.html","phonics-academy.html","puzzle-arcade.html","python-academy.html","python-terminal.html","r-academy.html","r-studio.html","r-workbench.html","sql-academy.html","sql-lab.html","study-studio.html","visual-science-lab.html","web-studio.html"];
for(const name of protectedPages){
 const p=path.join(out,name);let html=fs.readFileSync(p,'utf8');
 html=html.replace(/(['"])tichor-auth-session\1/g,"'tichor-v3-staging-auth-session'").replace(/\.\/staging-public-config\.js/g,'./public-config.js');
 const payload=JSON.stringify(html).replace(/</g,'\\u003c');
 fs.writeFileSync(p,'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tichor | Authentication</title></head><body style="background:#101820;color:#effcff;font:16px system-ui;padding:40px"><h1>Tichor Discovery Lab</h1><p id="gate-status">Verifying your Tichor account…</p><a style="color:#76e4ca" href="/chat.html">Sign in to Tichor</a> · <a style="color:#76e4ca" href="">Retry</a><script type="application/json" id="tichor-protected-page">'+payload+'</script><script type="module" src="/discovery-auth.js"></script></body></html>');
}
const config=fs.readFileSync(path.join(out,'public-config.js'),'utf8');
if(config.includes('gblbxcrqumiraaxknwpc'))throw Error('Production Supabase URL detected in staging config');
console.log('V3 staging static bundle built at dist/v3-staging. Deploy only to a separate staging origin.');
