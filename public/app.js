'use strict';
const $ = id => document.getElementById(id);
const CHAIN = 300n;
const ADDRESS = '0xff40c0d8f0d78df78c5e9da12e9a0af2f3da3b1e';
const DEMO_CID = 'bafybeienjxzg2hmgy3mn55grykqo5uuckuvu4efvsxeou2c3r576qmuqce';
const DEMO_HASH = '0xc77c859354687537eff3b7eb29fe7e8bb563f4d4ba4115281c46ee3a6a7daa3a';
let abi, wallet, ready = false, busy = false, generation = 0;
function notice(message, kind = '') { $('notice').textContent = message; $('notice').className = 'notice ' + kind; }
function log(message, data) { $('output').textContent = message + (data === undefined ? '' : '\n\n' + JSON.stringify(data, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2)); }
function buttons(){ document.querySelectorAll('.action').forEach(b => b.disabled = !ready || busy); $('connect').disabled = busy; }
function reset(message){ generation++; ready = false; $('account').textContent = 'Non connecté'; $('account-hint').textContent = 'Wallet de test requis'; $('network').textContent = 'Réseau non vérifié'; $('network').className='pill'; $('contract-state').textContent='Non vérifié'; $('connect').textContent='Connecter MetaMask'; log('Session réinitialisée.'); notice(message); buttons(); }
function getWallet(){ const injected=window.ethereum; if(!injected) throw new Error('MetaMask indisponible. Ouvrez cette page dans le navigateur contenant votre extension.'); return injected.providers?.find(p=>p.isMetaMask) || injected; }
async function context(interactive=false){
  if(!window.ethers) throw new Error('Ethers.js absent. Vérifiez /vendor/ethers.js.');
  if(!abi){ const response=await fetch('/abi.json'); if(!response.ok) throw new Error('public/abi.json introuvable.'); abi=await response.json(); }
  const w=getWallet();
  if(interactive) await w.request({method:'eth_requestAccounts'});
  const chain=BigInt(await w.request({method:'eth_chainId'}));
  if(chain!==CHAIN) throw new Error('Réseau incorrect. Sélectionnez zkSync Sepolia (Chain ID 300) dans MetaMask.');
  const accounts=await w.request({method:'eth_accounts'});
  if(!accounts.length) throw new Error('Connectez un compte de test.');
  const provider=new ethers.BrowserProvider(w);
  const signer=await provider.getSigner(accounts[0]);
  const account=await signer.getAddress();
  if(await provider.getCode(ADDRESS)==='0x') throw new Error('Aucun bytecode à cette adresse sur le réseau 300.');
  if(BigInt(await w.request({method:'eth_chainId'}))!==CHAIN) throw new Error('Réseau modifié. Reconnectez-vous.');
  return {wallet:w, provider, signer, account, contract:new ethers.Contract(ADDRESS,abi,signer)};
}
async function connect(){
  if(busy)return; busy=true; buttons();
  try{ const g=generation; const ctx=await context(true); if(g!==generation) throw new Error('Compte ou réseau changé. Reconnectez-vous.');
    if(wallet!==ctx.wallet){ wallet=ctx.wallet; wallet.on?.('accountsChanged',()=>reset('Compte changé. Reconnectez le nouveau compte de test.')); wallet.on?.('chainChanged',()=>reset('Réseau changé. Reconnectez-vous sur le réseau 300.')); wallet.on?.('disconnect',()=>reset('Wallet déconnecté.')); }
    ready=true; $('account').textContent=ctx.account.slice(0,8)+'…'+ctx.account.slice(-5); $('account-hint').textContent=ctx.account; $('network').textContent='zkSync Sepolia · 300'; $('network').className='pill ok'; $('contract-state').textContent='Bytecode détecté'; $('connect').textContent='Reconnecter'; notice('Connexion vérifiée : compte de test et contrat présents sur le réseau 300.','ok'); log('Connexion blockchain réussie.', {account:ctx.account,contract:ADDRESS,chainId:300});
  }catch(e){ready=false;$('network').className='pill bad';$('network').textContent='Connexion à vérifier';notice(errorText(e),'bad');}finally{busy=false;buttons();}
}
function errorText(e){return e?.reason || e?.revert?.args?.[0] || e?.shortMessage || e?.message || String(e);}
function address(id){const x=$(id).value.trim();if(!ethers.isAddress(x))throw new Error('Adresse Ethereum invalide.');return ethers.getAddress(x);}
function hash(id){const x=$(id).value.trim();if(!/^0x[0-9a-fA-F]{64}$/.test(x))throw new Error('Hash bytes32 invalide.');return x;}
function cid(){const x=$('cid').value.trim();if(!/^b[a-z2-7]{20,120}$/.test(x) && !/^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(x))throw new Error('Format CID inattendu. Vérifiez la référence Pinata.');return x;}
function details(p){return {CID:p.ipfsCID,hash:p.portfolioHash,createdAt:p.createdAt,updatedAt:p.updatedAt,version:p.version,exists:p.exists};}
async function tx(ctx,fn,args){
  if(BigInt(await ctx.wallet.request({method:'eth_chainId'}))!==CHAIN) throw new Error('Réseau incorrect.');
  const a=await ctx.wallet.request({method:'eth_accounts'});if(a[0]?.toLowerCase()!==ctx.account.toLowerCase())throw new Error('Compte changé. Reconnectez-vous.');
  notice('Vérifiez la demande MetaMask : zkSync Sepolia, compte de test et fonction '+fn+'.');
  const sent=await ctx.contract[fn](...args);log('Transaction envoyée : '+sent.hash);notice('Transaction en attente de confirmation…');const receipt=await sent.wait();if(!receipt || receipt.status!==1)throw new Error('Transaction non confirmée.');return {function:fn,hash:sent.hash,block:receipt.blockNumber,gasUsed:receipt.gasUsed,status:'Confirmed'};
}
function action(id,operation){$(id).addEventListener('click',async()=>{if(!ready||busy)return;busy=true;buttons();const g=generation;try{const ctx=await context();if(g!==generation)throw new Error('Session changée.');const result=await operation(ctx);if(g===generation){log('Résultat — '+id,result);notice('Opération terminée. Consultez le journal.','ok');}}catch(e){if(g===generation){log('Échec — '+id,errorText(e));notice(errorText(e),'bad');}}finally{busy=false;buttons();}});}
$('connect').addEventListener('click',connect);
$('demo').addEventListener('click',()=>{$('cid').value=DEMO_CID;$('hash').value=DEMO_HASH;notice('Références de votre fichier chiffré chargées. Aucun enregistrement effectué.');});
$('clear').addEventListener('click',()=>log('Journal effacé.'));
action('create',c=>tx(c,'createPortfolio',[cid(),hash('hash')]));
action('update',c=>tx(c,'updatePortfolio',[cid(),hash('hash')]));
action('myPortfolio',async c=>{const g=generation;const p=await c.contract.getPortfolio(c.account);assertSession(g);summary('owner-summary',p);return details(p);});
action('authorize',c=>tx(c,'authorizeRecruiter',[address('recruiter-address')]));
action('revoke',c=>tx(c,'revokeRecruiter',[address('recruiter-address')]));
action('permission',async c=>({authorized:await c.contract.isRecruiterAuthorized(c.account,address('recruiter-address'))}));
action('request',c=>tx(c,'requestAccess',[address('candidate-address')]));
action('read',async c=>{const g=generation;clearResult();const p=await c.contract.getPortfolio(address('candidate-address'));assertSession(g);summary('recruit-summary',p);return details(p);});
action('history',async c=>(await c.contract.getPortfolioHistory(address('candidate-address'))).map(details));
action('checkAccess',async c=>({authorized:await c.contract.isRecruiterAuthorized(address('candidate-address'),c.account)}));
action('verify',async c=>({valid:await c.contract.isPortfolioHashValid(address('verify-candidate'),hash('verify-hash'))}));
$('calculate').addEventListener('click',async()=>{try{if(!window.ethers)throw new Error('Ethers.js indisponible.');const f=$('file').files[0];if(!f)throw new Error('Sélectionnez le fichier .enc.');if(f.size>50*1024*1024)throw new Error('Limite de démonstration : 50 Mo.');$('verify-hash').value=ethers.keccak256(new Uint8Array(await f.arrayBuffer()));log('Empreinte calculée localement.',{name:f.name,size:f.size,hash:$('verify-hash').value});notice('Calcul local terminé. Le fichier n’a pas été envoyé.','ok');}catch(e){notice(errorText(e),'bad');}});
const views={candidate:['Candidat','Votre portfolio.','Votre contrôle.','Enregistrez les références de vos documents chiffrés et gérez les autorisations de consultation.'],recruiter:['Recruteur','Consulter les dossiers.','Respecter les accès.','Demandez l’accès à un portfolio et consultez les références autorisées.'],verification:['Vérification','Une empreinte.','Une preuve d’intégrité.','Comparez le fichier chiffré à la référence enregistrée sur la blockchain.']};
function view(name){if(!views[name])name='candidate';document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==name);document.querySelectorAll('.nav').forEach(x=>{x.classList.toggle('active',x.dataset.view===name);x.setAttribute('aria-current',x.dataset.view===name?'page':'false');});const v=views[name];$('breadcrumb').textContent=v[0];$('heading').replaceChildren(document.createTextNode(v[1]),document.createElement('br'),Object.assign(document.createElement('span'),{textContent:v[2]}));$('subtitle').textContent=v[3];}
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>{location.hash=b.dataset.view;}));window.addEventListener('hashchange',()=>view(location.hash.slice(1)));view(location.hash.slice(1));buttons();

// V2 — cryptographie locale, IPFS et consultation du dossier.
let prepared=null, rsaPair=null, retrieved=null, openedZip=null;
const MAX_FILE=25*1024*1024;
const encode=new TextEncoder(), decode=new TextDecoder();
function joinBytes(...parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let pos=0;for(const p of parts){out.set(p,pos);pos+=p.length;}return out;}
function saveFile(content,name,type='application/octet-stream'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function saveJSON(obj,name){saveFile(JSON.stringify(obj,null,2),name,'application/json');}
function localFile(id){const f=$(id).files[0];if(!f)throw new Error('Sélectionnez le fichier requis : '+$(id).previousElementSibling?.textContent);return f;}
async function jsonFile(id){const f=localFile(id);if(f.size>65536)throw new Error('Fichier de clé trop volumineux.');return JSON.parse(await f.text());}
function sameAddress(a,b){return typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();}
function assertSession(g){if(g!==generation||!ready)throw new Error('Session changée. Reconnectez le compte.');}
function clearResult(){retrieved=null;openedZip=null;$('doc-list').replaceChildren();$('doc-list').hidden=true;$('download-zip').hidden=true;$('recruit-summary').hidden=true;$('recruit-summary').replaceChildren();$('fetch-status').textContent='Une autorisation blockchain n’est pas une clé de déchiffrement.';}
function clearSensitive(){prepared=null;rsaPair=null;clearResult();for(const id of ['save-key','save-enc','save-public','save-private'])$(id).disabled=true;for(const id of ['pdfs','recipient-pub','owner-key','recruit-private','key-envelope'])$(id).value='';$('files-summary').textContent='Aucun PDF sélectionné · 20 Mio maximum au total';$('build-status').textContent='Préparez un dossier fictif. Les clés restent locales.';$('rsa-fingerprint').textContent='Conservez la clé privée localement.';$('owner-summary').hidden=true;$('owner-summary').replaceChildren();$('cid').value='';$('hash').value='';}
const baseReset=reset;reset=function(message){clearSensitive();baseReset(message);};

function summary(id,p){const box=$(id);box.replaceChildren();for(const [label,value] of [['Version',p.version.toString()],['CID IPFS',p.ipfsCID],['Empreinte',p.portfolioHash],['Créé le',new Date(Number(p.createdAt)*1000).toLocaleString('fr-FR')],['Mis à jour',new Date(Number(p.updatedAt)*1000).toLocaleString('fr-FR')]]){const row=document.createElement('div');const strong=document.createElement('strong');strong.textContent=label+' : ';row.append(strong,document.createTextNode(value));box.append(row);}box.hidden=false;}
async function apiError(r){let j;try{j=await r.json();}catch{}return new Error(j?.error||'Erreur HTTP '+r.status);}
function b64(b){return ethers.encodeBase64(b);}
function unb64(s){return ethers.decodeBase64(s);}
function keyLabel(candidate,recruiter,p){return encode.encode(JSON.stringify(['SecurePortfolio-v2',candidate.toLowerCase(),recruiter.toLowerCase(),p.ipfsCID,p.portfolioHash.toLowerCase()]));}
async function publicFingerprint(jwk){const pub=await crypto.subtle.importKey('jwk',jwk,{name:'RSA-OAEP',hash:'SHA-256'},true,['encrypt']);const spki=await crypto.subtle.exportKey('spki',pub);return {pub,fingerprint:ethers.keccak256(new Uint8Array(spki))};}
$('pdfs').addEventListener('change',()=>{const f=[...$('pdfs').files];$('files-summary').textContent=f.length+' PDF · '+(f.reduce((n,x)=>n+x.size,0)/1048576).toFixed(2)+' Mio';});
action('prepare',async c=>{
  const g=generation;const files=[...$('pdfs').files];if(!files.length||files.length>30)throw new Error('Sélectionnez de 1 à 30 PDF fictifs.');if(files.reduce((n,f)=>n+f.size,0)>20*1048576)throw new Error('Limite totale : 20 Mio.');
  if(!window.JSZip||!crypto.subtle)throw new Error('JSZip ou Web Crypto indisponible. Utilisez localhost.');
  const name=$('full-name').value.trim();if(!name)throw new Error('Indiquez un nom fictif.');
  const zip=new JSZip(), names=[];let i=0;
  for(const f of files){if(!/\.pdf$/i.test(f.name))throw new Error('Seuls les PDF sont acceptés.');const data=new Uint8Array(await f.arrayBuffer());if(decode.decode(data.slice(0,5))!=='%PDF-')throw new Error('PDF invalide : '+f.name);const n='documents/'+String(++i).padStart(2,'0')+'_'+f.name.replace(/[^a-zA-Z0-9_.-]/g,'_').slice(-100);zip.file(n,data);names.push(n);}
  const manifest={personalInformation:{fullName:name},academicInformation:{institution:$('institution').value.trim(),field:$('field').value.trim()},professionalInformation:{skills:$('skills').value.split(',').map(s=>s.trim()).filter(Boolean)},documents:names,formatVersion:1};
  zip.file('candidate-portfolio.json',JSON.stringify(manifest,null,2));const archive=await zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
  const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,tagLength:128},key,archive));
  // Format compatible avec les scripts Node : IV | tag | ciphertext.
  const bytes=joinBytes(iv,encrypted.slice(-16),encrypted.slice(0,-16));const hash=ethers.keccak256(bytes);assertSession(g);
  prepared={bytes,key:raw,hash,account:c.account,saved:false};$('cid').value='';$('hash').value=hash;$('save-key').disabled=false;$('save-enc').disabled=false;$('build-status').textContent='Dossier chiffré : '+names.length+' PDF. Sauvegardez d’abord la clé AES, puis envoyez le .enc.';return {documents:names.length,algorithm:'AES-256-GCM',bytes:bytes.length,hash};
});
$('save-key').addEventListener('click',()=>{if(!prepared)return;saveFile(ethers.hexlify(prepared.key).slice(2),'candidate-key.hex','text/plain');prepared.saved=true;$('build-status').textContent='Téléchargement de la clé lancé. Vérifiez sa sauvegarde locale avant l’upload.';});
$('save-enc').addEventListener('click',()=>{if(prepared)saveFile(prepared.bytes,'candidate-dossier.enc');});
action('upload-enc',async c=>{const g=generation;if(!prepared||!prepared.saved||!sameAddress(prepared.account,c.account))throw new Error('Chiffrez le dossier et sauvegardez la clé AES avant l’upload.');const form=new FormData();form.append('file',new Blob([prepared.bytes],{type:'application/octet-stream'}),'candidate-dossier.enc');const r=await fetch('/api/ipfs/upload',{method:'POST',body:form});if(!r.ok)throw await apiError(r);const j=await r.json();assertSession(g);$('cid').value=j.cid;$('hash').value=prepared.hash;$('build-status').textContent='IPFS : envoi confirmé. Vérifiez les références puis créez ou mettez à jour le portfolio.';return {CID:j.cid,hash:prepared.hash,size:j.size};});
action('share-link',async c=>{const u=new URL(location.href);u.search='';u.searchParams.set('candidate',c.account);u.hash='recruiter';await navigator.clipboard.writeText(u.href);return {link:u.href,note:'Lien localhost : fonctionne sur ce PC. Pour partager à distance, déployer une instance adaptée.'};});
const shared=new URLSearchParams(location.search).get('candidate');if(shared&&window.ethers&&ethers.isAddress(shared)){$('candidate-address').value=shared;$('verify-candidate').value=shared;}
action('generate-rsa',async c=>{const g=generation;const kp=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);const pub=await crypto.subtle.exportKey('jwk',kp.publicKey);const priv=await crypto.subtle.exportKey('jwk',kp.privateKey);const {fingerprint}=await publicFingerprint(pub);assertSession(g);rsaPair={pub:{wallet:c.account,jwk:pub,fingerprint},priv:{wallet:c.account,jwk:priv}};$('save-public').disabled=false;$('save-private').disabled=false;$('rsa-fingerprint').textContent='Empreinte publique : '+fingerprint+' — sauvegardez les deux fichiers, gardez le privé localement.';return {wallet:c.account,algorithm:'RSA-OAEP / SHA-256',fingerprint};});
$('save-public').addEventListener('click',()=>{if(rsaPair)saveJSON(rsaPair.pub,'recruiter-public.json');});
$('save-private').addEventListener('click',()=>{if(rsaPair)saveJSON(rsaPair.priv,'recruiter-private.json');});
action('wrap-key',async c=>{const g=generation;const publicData=await jsonFile('recipient-pub');if(!ethers.isAddress(publicData.wallet))throw new Error('Adresse du recruteur invalide.');const recipient=ethers.getAddress(publicData.wallet);if(!await c.contract.isRecruiterAuthorized(c.account,recipient))throw new Error('Recruteur non autorisé.');const p=await c.contract.getPortfolio(c.account);const f=localFile('owner-key');if(f.size>256)throw new Error('Clé AES invalide.');const hex=(await f.text()).trim();if(!/^[a-f0-9]{64}$/i.test(hex))throw new Error('Clé AES : 64 caractères hexadécimaux attendus.');const {pub,fingerprint}=await publicFingerprint(publicData.jwk);if(fingerprint!==publicData.fingerprint)throw new Error('Empreinte publique incohérente.');if(!confirm('Confirmez que cette clé publique appartient au recruteur autorisé : '+recipient+'\nEmpreinte : '+fingerprint+'\nVérifiez-la par un canal de confiance.'))throw new Error('Partage annulé.');
 const wrapped=await crypto.subtle.encrypt({name:'RSA-OAEP',label:keyLabel(c.account,recipient,p)},pub,ethers.getBytes('0x'+hex));assertSession(g);saveJSON({format:'SecurePortfolio-v2',candidate:c.account,recruiter:recipient,cid:p.ipfsCID,hash:p.portfolioHash,wrapped:b64(new Uint8Array(wrapped))},'portfolio-key-envelope.json');return {recipient,CID:p.ipfsCID,fingerprint,note:'Enveloppe téléchargée. Transmettez-la hors chaîne au recruteur.'};});
async function retrieve(c){const g=generation;clearResult();const candidate=address('candidate-address');if(!sameAddress(candidate,c.account)&&!await c.contract.isRecruiterAuthorized(candidate,c.account))throw new Error('Recruiter not authorized');const p=await c.contract.getPortfolio(candidate);const r=await fetch('/api/ipfs/'+encodeURIComponent(p.ipfsCID));if(!r.ok)throw await apiError(r);const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length<29||bytes.length>MAX_FILE)throw new Error('Taille de fichier invalide.');const actual=ethers.keccak256(bytes);if(actual.toLowerCase()!==p.portfolioHash.toLowerCase()||!await c.contract.isPortfolioHashValid(candidate,actual))throw new Error('Intégrité non confirmée. Aucun déchiffrement.');assertSession(g);retrieved={candidate,account:c.account,p,bytes};summary('recruit-summary',p);$('fetch-status').textContent='IPFS : fichier récupéré · Keccak-256 conforme · '+bytes.length+' octets. Importez vos deux fichiers de clés pour ouvrir le dossier.';return {CID:p.ipfsCID,hash:actual,version:p.version,valid:true,size:bytes.length};}
action('fetch-portfolio',retrieve);
action('open-portfolio',async c=>{const g=generation;const x=retrieved;if(!x||!sameAddress(x.account,c.account)||!sameAddress(x.candidate,address('candidate-address')))throw new Error('Récupérez et vérifiez le portfolio d’abord.');if(!sameAddress(c.account,x.candidate)&&!await c.contract.isRecruiterAuthorized(x.candidate,c.account))throw new Error('Recruiter not authorized');const p=await c.contract.getPortfolio(x.candidate);if(p.ipfsCID!==x.p.ipfsCID||p.portfolioHash!==x.p.portfolioHash)throw new Error('Portfolio modifié. Récupérez la version actuelle.');const priv=await jsonFile('recruit-private'),env=await jsonFile('key-envelope');if(env.format!=='SecurePortfolio-v2'||!sameAddress(priv.wallet,c.account)||!sameAddress(env.recruiter,c.account)||!sameAddress(env.candidate,x.candidate)||env.cid!==p.ipfsCID||env.hash!==p.portfolioHash)throw new Error('Enveloppe ou clé privée incompatible avec ce compte et cette version.');const privateKey=await crypto.subtle.importKey('jwk',priv.jwk,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);const raw=await crypto.subtle.decrypt({name:'RSA-OAEP',label:keyLabel(x.candidate,c.account,p)},privateKey,unb64(env.wrapped));const aes=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);const data=x.bytes;const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),tagLength:128},aes,joinBytes(data.slice(28),data.slice(12,28))));const zip=await JSZip.loadAsync(plain);const manifestEntry=zip.file('candidate-portfolio.json');if(!manifestEntry)throw new Error('Manifest JSON absent.');const m=JSON.parse(await manifestEntry.async('string'));if(!Array.isArray(m.documents)||m.documents.length>30)throw new Error('Manifest invalide.');assertSession(g);openedZip=plain;const list=$('doc-list');list.replaceChildren();const title=document.createElement('h3');title.textContent=m.personalInformation?.fullName||'Portfolio';const caption=document.createElement('p');caption.textContent=[m.academicInformation?.institution,m.academicInformation?.field].filter(Boolean).join(' · ');list.append(title,caption);for(const name of m.documents){if(typeof name!=='string'||!name.toLowerCase().endsWith('.pdf')||!zip.file(name))continue;const row=document.createElement('div');row.className='doc-row';const text=document.createElement('span');text.textContent=name.split('/').pop();const btn=document.createElement('button');btn.className='secondary';btn.textContent='Télécharger PDF';btn.onclick=async()=>{if(g!==generation||!openedZip)return;try{saveFile(await zip.file(name).async('uint8array'),name.split('/').pop(),'application/pdf');}catch(e){notice(errorText(e),'bad');}};row.append(text,btn);list.append(row);}list.hidden=false;$('download-zip').hidden=false;$('fetch-status').textContent='Authentification AES-GCM réussie. Documents disponibles localement.';return {integrity:true,authenticated:true,documents:m.documents.length};});
$('download-zip').addEventListener('click',()=>{if(openedZip)saveFile(openedZip,'candidate-dossier-decrypted.zip','application/zip');});
$('candidate-address').addEventListener('input',clearResult);
fetch('/api/status').then(r=>r.json()).then(j=>{$('pinata-state').textContent=j.pinataConfigured?'Pinata : configuration présente (upload à tester).':'Pinata : ajoutez PINATA_JWT dans le fichier .env du serveur pour activer l’upload.';}).catch(()=>{$('pinata-state').textContent='Statut serveur indisponible.';});
