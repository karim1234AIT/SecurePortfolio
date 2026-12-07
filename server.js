'use strict';
const express = require('express');
const path = require('path');
const multer = require('multer');
require('dotenv').config();
const app = express();
const PORT = 3000;
const LIMIT = 25 * 1024 * 1024;
const contract = '0xff40c0d8f0d78df78c5e9da12e9a0af2f3da3b1e';
const validCID = c => /^(b[a-z2-7]{20,120}|Qm[1-9A-HJ-NP-Za-km-z]{44})$/.test(c);
const upload = multer({ storage: multer.memoryStorage(), limits:{fileSize:LIMIT,files:1,fields:0,parts:2} });
app.disable('x-powered-by');
app.use((req,res,next)=>{
  if (!['localhost:3000','127.0.0.1:3000'].includes(req.get('host'))) return res.status(403).send('Localhost only');
  if(req.method==='POST' && !['http://localhost:3000','http://127.0.0.1:3000'].includes(req.get('origin'))) return res.status(403).json({error:'Origine non autorisée.'});
  res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','no-referrer');next();
});
app.use(express.static(path.join(__dirname,'public')));
app.get('/vendor/ethers.js',(req,res)=>res.sendFile(path.join(__dirname,'node_modules/ethers/dist/ethers.umd.min.js')));
app.get('/vendor/jszip.js',(req,res)=>res.sendFile(path.join(__dirname,'node_modules/jszip/dist/jszip.min.js')));
app.get('/api/status',(req,res)=>res.json({application:'SecurePortfolio',status:'online',blockchain:'zkSync Era Sepolia',chainId:300,contract,pinataConfigured:!!process.env.PINATA_JWT,version:2}));
app.post('/api/ipfs/upload',upload.single('file'),async(req,res)=>{
  if(!process.env.PINATA_JWT) return res.status(503).json({error:'PINATA_JWT absent du fichier .env.'});
  if(!req.file || req.file.originalname!=='candidate-dossier.enc' || req.file.size<29) return res.status(400).json({error:'Fichier .enc requis.'});
  try{
    const form = new FormData();form.append('network','public');form.append('file',new Blob([req.file.buffer],{type:'application/octet-stream'}),'candidate-dossier.enc');
    const upstream=await fetch('https://uploads.pinata.cloud/v3/files',{method:'POST',headers:{Authorization:'Bearer '+process.env.PINATA_JWT},body:form,signal:AbortSignal.timeout(60000)});
    if(!upstream.ok) return res.status(502).json({error:'Pinata : HTTP '+upstream.status+'. Vérifiez le JWT et les permissions.'});
    const body=await upstream.json();const cid=body?.data?.cid;
    if(!validCID(cid||'')) throw new Error('CID absent');
    res.json({cid,size:req.file.size});
  }catch(e){res.status(502).json({error:'Upload Pinata non confirmé. Vérifiez la connexion et le tableau de bord.'});}
});
app.get('/api/ipfs/:cid',async(req,res)=>{
  const cid=req.params.cid;if(!validCID(cid))return res.status(400).json({error:'CID invalide.'});
  const domain=process.env.PINATA_GATEWAY||'gateway.pinata.cloud';
  if(!/^(gateway\.pinata\.cloud|[a-z0-9-]+\.mypinata\.cloud)$/.test(domain)) return res.status(500).json({error:'Domaine de passerelle invalide.'});
  try{
    const upstream=await fetch('https://'+domain+'/ipfs/'+cid,{signal:AbortSignal.timeout(60000),redirect:'error'});
    if(!upstream.ok||!upstream.body) return res.status(502).json({error:'Passerelle IPFS : HTTP '+upstream.status});
    const reader=upstream.body.getReader();let total=0;const chunks=[];
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>LIMIT){await reader.cancel();return res.status(413).json({error:'Fichier trop volumineux.'});}chunks.push(Buffer.from(value));}
    res.set('Cache-Control','no-store');res.type('application/octet-stream').send(Buffer.concat(chunks));
  }catch(e){res.status(502).json({error:'Récupération IPFS impossible. Vérifiez la passerelle.'});}
});
app.use((err,req,res,next)=>res.status(400).json({error:err instanceof multer.MulterError?'Fichier invalide ou supérieur à 25 Mio.':'Requête invalide.'}));
app.listen(PORT,'127.0.0.1',()=>console.log('SecurePortfolio V2 — http://localhost:3000 — zkSync Sepolia (300)'));
