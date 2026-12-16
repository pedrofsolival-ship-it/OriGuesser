const {chromium}=require('playwright');const fs=require('fs');const D='export/';
(async()=>{const b=await chromium.launch();const p=await b.newPage();
const png=async(svg,size,out)=>{await p.setViewportSize({width:size,height:size});await p.setContent(`<html><body style="margin:0"><img src="data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(D+svg)).toString('base64')}" width="${size}" height="${size}" style="display:block"></body></html>`);await p.screenshot({path:D+out,omitBackground:true});};
await png('icons/icon-512.svg',512,'icons/icon-512.png');await png('icons/icon-512.svg',192,'icons/icon-192.png');await png('icons/icon-maskable-512.svg',512,'icons/icon-maskable-512.png');await png('icons/icon-512.svg',180,'icons/apple-touch-icon-180.png');await png('icons/favicon.svg',32,'icons/favicon-32.png');await png('icons/favicon.svg',16,'icons/favicon-16.png');
const img=f=>`<img src="data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(D+f)).toString('base64')}"`;
await p.setViewportSize({width:900,height:420});
await p.setContent(`<body style="margin:0;padding:20px;font-family:sans-serif;display:grid;grid-template-columns:1fr 1fr;gap:16px;background:#ddd">
<div style="background:#fff;padding:20px">${img('logo/origuesser-principal-claro.svg')} height="48"></div><div style="background:#0F0F0E;padding:20px">${img('logo/origuesser-principal-escuro.svg')} height="48"></div>
<div style="background:#fff;padding:20px">${img('logo/origuesser-mono-preto.svg')} height="48"></div><div style="background:#111;padding:20px">${img('logo/origuesser-mono-branco.svg')} height="48"></div>
<div style="background:#fff;padding:20px;display:flex;gap:16px;align-items:center">${img('icons/favicon.svg')} width="16">${img('icons/favicon.svg')} width="32">${img('logo/origuesser-simbolo.svg')} width="64"></div>
<div style="padding:10px;display:flex;gap:16px;align-items:center">${img('icons/icon-512.svg')} width="120">${img('icons/icon-maskable-512.svg')} width="120" style="border-radius:50%"></div></body>`);
await p.screenshot({path:'preview.png'});await b.close();})();
