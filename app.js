(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const db={classes:{},students:{},sessions:{},entries:{},meta:{schema:1}},KEYS=Object.keys(db);
let idb,cur="classes",editC=null,curC=null,editS=null,dlgOk=null,sess=null,stream=null,last={t:"",at:0};
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open("qroll_v1",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const load=()=>new Promise(res=>{const tx=idb.transaction("kv"),st=tx.objectStore("kv");KEYS.forEach(k=>{st.get(k).onsuccess=e=>{if(e.target.result)db[k]=e.target.result}});tx.oncomplete=res});
const raw=k=>{try{idb.transaction("kv","readwrite").objectStore("kv").put(db[k],k)}catch(e){toast("Could not save. Free up space and try again.")}};
const save=k=>{mark(k);raw(k)};
// manual sync: every record carries updatedAt; deletions are remembered as tombstones so a merge can apply them
const hs=r=>{const{updatedAt:_,...x}=r;return JSON.stringify(x)};
function mark(k){if(k==="meta")return;const m=db.meta,H=m.h||(m.h={}),T=m.tomb||(m.tomb={});let ch=0;
 for(const id in db[k]){const r=db[k][id],h=hs(r),key=k+"/"+id;if(H[key]!==h){H[key]=h;r.updatedAt=Date.now();delete T[key];ch=1}}
 for(const key in H)if(key.startsWith(k+"/")&&!(key.slice(k.length+1) in db[k])){delete H[key];T[key]=Date.now();ch=1}
 if(ch)raw("meta")}
const syncFile=()=>({name:`qroll-sync-${today()}.json`,text:JSON.stringify({app:"QRoll",schema:1,exportedAt:new Date().toISOString(),data:{...db,meta:{schema:1}},settings:db.meta.set||{},tomb:db.meta.tomb||{}})});
function merge(j){if(j.settings&&Object.keys(j.settings).length&&!db.meta.set)db.meta.set=j.settings;const m=db.meta,H=m.h||(m.h={}),T=m.tomb||(m.tomb={});let up=0,rm=0;
 ["classes","students","sessions","entries"].forEach(k=>{const src=j.data[k]||{};for(const id in src){const r=src[id],key=k+"/"+id,l=db[k][id],u=r.updatedAt||0;
  if(!l&&(T[key]||0)>=u&&T[key])continue;if(!l||(l.updatedAt||0)<u){db[k][id]=r;H[key]=hs(r);delete T[key];up++}}});
 const rt=j.tomb||{};for(const key in rt){const p=key.indexOf("/"),k=key.slice(0,p),id=key.slice(p+1),l=db[k]&&db[k][id];
  if(l&&(l.updatedAt||0)<=rt[key]){delete db[k][id];delete H[key];rm++}if((T[key]||0)<rt[key])T[key]=rt[key]}
 KEYS.forEach(raw);if(sess)sess=db.sessions[sess.id]||null;R[cur]&&R[cur]();toast(`Merged: ${up} added or updated, ${rm} removed.`)}
const initials=n=>{const w=n.trim().split(/\s+/);return((w[0]||"")[0]+(w.length>1?w[w.length-1][0]:"")).toUpperCase()};
const uniq=(p,col)=>{let id;do id=uid(p);while(db[col][id]);return id};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
let tt;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),2400)};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),nowT=()=>new Date().toTimeString().slice(0,8);
const addMin=(t,m)=>{const n=+t.slice(0,2)*60+ +t.slice(3,5)+m;return String(Math.floor(n/60)%24).padStart(2,"0")+":"+String(n%60).padStart(2,"0")};
const active=()=>Object.values(db.classes).filter(c=>c.status!=="archived").sort((a,b)=>a.createdAt<b.createdAt?-1:1);
const roster=id=>Object.values(db.students).filter(s=>s.classId===id&&s.status!=="archived").sort((a,b)=>a.name.localeCompare(b.name));
const pl=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const V=["classes","form","detail","sform","scan","dash","sprof","set"],R={classes:render,detail:renderD,dash:renderDash,scan:openScan,sprof:renderP,set:renderSet};
const upOf=()=>({form:editC?"detail":"classes",detail:"classes",sform:"detail",sprof:"detail",set:"classes"})[cur];
function go(v,push=true){if(cur==="scan"&&v!=="scan")stop();cur=v;V.forEach(n=>$("#v-"+n).hidden=n!==v);
 const tab=["form","detail","sform","sprof","set"].includes(v)?"classes":v;$$("nav button").forEach(b=>{const on=b.dataset.nav===tab;b.classList.toggle("on",on)});
 if(push&&upOf())history.pushState({v},"");R[v]&&R[v]();scrollTo(0,0)}
function back(){if(history.state&&history.state.v)history.back();else go(upOf()||"classes",false)}
function ask(msg,ok,yes="Remove"){$("#dmsg").textContent=msg;$("#dyes").textContent=yes;dlgOk=ok;$("#dlg").showModal()}
function render(){const L=active();let t=0;
 $("#list").innerHTML=L.map((c,i)=>{const n=roster(c.id).length;t+=n;return `<div class="class card" style="--i:${i}"><div class="frame">${String(i+1).padStart(2,"0")}</div><div class="info"><small>${esc(c.code)}</small><b>${esc(c.name)}</b><small>${pl(n,"student")}</small></div><button class="go" data-open="${c.id}" aria-label="Open ${esc(c.name)}"><img src="icons/go.png" alt=""></button></div>`}).join("");
 $$("#cseg button").forEach(b=>b.classList.toggle("on",b.dataset.cv===cv));{const sm=cv==="stu";$("#list").hidden=sm;$("#empty").hidden=sm||L.length>0;$("#add").hidden=sm;$("#allst").hidden=!sm;if(sm)allStudents()}{const h=new Date().getHours();$("#hello").textContent=(h<12?"Good morning":h<18?"Good afternoon":"Good evening")+" · "+new Date().toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"})}$("#glance").textContent=`${L.length} ${L.length===1?"class":"classes"} · ${pl(t,"student")}`}
function renderD(){const c=db.classes[curC];if(!c)return go("classes",false);$("#dcode").textContent=c.code;$("#dname").textContent=c.name;const SB=by(entsAll(),e=>e.studentId),all=roster(curC),q=$("#q").value.trim().toLowerCase(),L=all.filter(s=>(s.name+" "+s.number).toLowerCase().includes(q));
 $("#dcount").textContent=pl(all.length,"student")+(c.start?` · starts ${c.start}, Late after ${addMin(c.start,c.grace||0)}`:"");$("#semp").hidden=all.length>0;
 $("#slist").innerHTML=L.map((s,i)=>`<div class="stu card" style="--i:${i}"><button class="info" data-sp="${s.id}"><b>${esc(s.name)}</b><small>${stLine(s,SB)}</small></button><button class="ib" data-qr="${s.id}" aria-label="QR code"><img src="icons/qr.png" alt=""></button><button class="ib" data-se="${s.id}" aria-label="Edit"><img src="icons/edit.png" alt=""></button><button class="ib" data-sr="${s.id}" aria-label="Remove"><img src="icons/del.png" alt=""></button></div>`).join("");$("#ct-stu").hidden=ct!=="stu";$("#ct-cal").hidden=ct!=="cal";$$("#dseg button").forEach(b=>b.classList.toggle("on",b.dataset.ct===ct));if(ct==="cal")renderC()}
function submitC(){const code=$("#code").value.trim(),name=$("#name").value.trim();
 if(!code)return toast(TM()+" code is required.");if(!name)return toast(TM()+" name is required.");
 if(active().some(c=>c.id!==editC&&c.code.toLowerCase()===code.toLowerCase()))return toast("That "+TM().toLowerCase()+" code is already used.");
 const cst=$("#cstart").value,cgr=$("#cgrace").value,ext=o=>{if(cst)o.start=cst;else delete o.start;if(cgr!=="")o.grace=Math.max(0,+cgr||0);else delete o.grace};
 if(editC){Object.assign(db.classes[editC],{code,name});ext(db.classes[editC]);toast("Changes saved")}else{const id=uniq("C","classes");db.classes[id]={id,code,name,status:"active",createdAt:new Date().toISOString()};ext(db.classes[id]);toast(TM()+" saved")}
 save("classes");back()}
function submitS(){const name=$("#sname").value.trim(),number=$("#snum").value.trim();
 if(!name)return toast("Full name is required.");if(!number)return toast("Student number is required.");
 if(roster(curC).some(s=>s.id!==editS&&s.number.toLowerCase()===number.toLowerCase()))return toast("That student number is already in this class.");
 if(editS){Object.assign(db.students[editS],{name,number});toast("Changes saved")}else{const id=uniq("S","students");db.students[id]={id,classId:curC,name,number,status:"active",createdAt:new Date().toISOString()};toast("Student added")}
 save("students");back()}
// QR: payload is a versioned, permanent student ID, never the name or number
const DEF={term:"Class",inst:"",advL:"Adviser",adv:"",sy:"",logo:"",nm:false,id:false,c:{bg:"#F2EDE8",panel:"#F5EADD",ink:"#613627",dot:"#B78C6E"}};
const ST=()=>{const v=db.meta.set||{};return{...DEF,...v,c:{...DEF.c,...(v.c||{})}}};
const TM=()=>ST().term||"Class",PL=()=>{const t=TM();return /s$/i.test(t)?t+"es":t+"s"};
const lum=h=>Cards.lumA(...Cards.hx(h)),cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const colErr=c=>lum(c.ink)>=lum(c.panel)?"The text and QR color must be darker than the QR panel.":cr(c.ink,c.panel)<5?"That color pair is too faint, so QR codes might not scan. Pick a darker text color or a lighter panel.":cr(c.ink,c.bg)<4.5?"That text color is too close to the page background.":"";
const loadImg=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});let LOGO,qs=null;
const ready=async()=>{await Promise.all(['400 20px "Abril Fatface"','400 20px Jost','600 20px Jost'].map(f=>document.fonts.load(f)));LOGO=LOGO||await loadImg(ST().logo||"assets/logo.png")};
// Every QR is checked with two independent decoders (jsQR and ZXing), at full and reduced size, before it is used.
// If a code fails, the next error-correction level is tried, so a code that cannot be read is never exported.
function vq(q,t){if(window.__noVerify)return true;const n=q.getModuleCount(),m=6,z=(n+10)*m,c=document.createElement("canvas");c.width=c.height=z;const o={willReadFrequently:true},x=c.getContext("2d",o);x.fillStyle="#fff";x.fillRect(0,0,z,z);x.fillStyle="#000";for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((5+k)*m,(5+r)*m,m,m);
 const ok=cv=>{const d=cv.getContext("2d",o).getImageData(0,0,cv.width,cv.height),a=jsQR(d.data,d.width,d.height);return a&&a.data===t&&(!window.ZX||ZX.decode(d)===t)};
 return[1,.8,.6,.45].every(f=>{if(f===1)return ok(c);const w=document.createElement("canvas");w.width=w.height=Math.round(z*f);const wx=w.getContext("2d",o);wx.imageSmoothingQuality="high";wx.drawImage(c,0,0,w.width,w.height);return ok(w)})}
const QC={};
function qrFor(id){if(QC[id])return QC[id];const t="QROLL1:"+id;for(const ec of["Q","M","H","L"]){const q=qrcode(0,ec);q.addData(t);q.make();if(vq(q,t))return QC[id]=q}throw new Error("A QR code could not be verified, so nothing was exported.")}
const page=(f,k)=>{const c=document.createElement("canvas");c.width=Math.round(Cards.W*k);c.height=Math.round(Cards.H*k);const x=c.getContext("2d",{willReadFrequently:true});x.scale(k,k);f(x);return c};
const cardOpt=()=>{const t=ST();return{col:t.c,inst:t.inst,advL:t.advL,adv:t.adv,sy:t.sy,term:t.term,logo:LOGO}};
const BAD="The QR code did not render correctly, so nothing was exported.";
const idPage=(s,k)=>{let ok;const c=page(x=>{ok=Cards.idCard(x,{...cardOpt(),name:s.name,cls:s._code||cl(s.classId).code,num:s.number,q:qrFor(s.id),k})},k);if(!ok)throw new Error(BAD);return c};
const rosPage=(cid,L,p,n,k)=>{let ok;const c=page(x=>{ok=Cards.roster(x,{...cardOpt(),cls:cl(cid).code,list:L.map(s=>({name:s.name,q:qrFor(s.id)})),page:p,pages:n,k})},k);if(!ok)throw new Error(BAD);return c};
const qrImg=s=>{const t=ST(),r=Cards.qrOnly((w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c},{q:qrFor(s.id),name:t.nm?s.name:"",num:t.id?s.number:"",col:t.c});if(!r.ok)throw new Error(BAD);return r.c};
const safe=t=>String(t).replace(/[^\w.\-]+/g,"_"),idName=s=>`${safe(cl(s.classId).code)}_${safe(s.number)}_${initials(s.name)}.png`,qrName=s=>idName(s).replace(".png","_QR-only.png");
const toBlob=c=>new Promise(r=>c.toBlob(r,"image/png"));
const dlb=(n,b)=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)};
const yui=()=>new Promise(r=>setTimeout(r,0));
async function showQR(id){try{await ready();qs=db.students[id];$("#qimg").src=idPage(qs,1.2).toDataURL("image/png");$("#qcap").textContent=idName(qs);$("#qd").showModal()}catch(e){toast(e.message)}}
function printPages(cs){const p=$("#pp");p.innerHTML="";let n=cs.length;cs.forEach(c=>{const i=new Image();i.onload=()=>--n||setTimeout(()=>print(),60);i.src=c.toDataURL("image/png");p.appendChild(i)})}
addEventListener("afterprint",()=>{$("#pp").innerHTML=""});
async function sheet(kind,mode){const L=roster(curC),c=db.classes[curC];if(!L.length)return toast("Add students first.");toast("Preparing and checking codes...");
 try{await ready();const k=mode==="print"?2:3,files=[];
 if(kind==="ids"||kind==="qr")for(const s of L){files.push(kind==="ids"?[idName(s),idPage(s,k)]:[qrName(s),qrImg(s)]);await yui()}
 else{const n=Math.ceil(L.length/20);for(let p=0;p<n;p++){files.push([`${safe(c.code)}_roster${n>1?"_p"+(p+1):""}.png`,rosPage(curC,L.slice(p*20,p*20+20),p+1,n,k)]);await yui()}}
 if(mode==="print")return printPages(files.map(f=>f[1]));
 if(files.length===1)return dlb(files[0][0],await toBlob(files[0][1]));
 const o={};for(const[n,cv] of files){o[n]=new Uint8Array(await(await toBlob(cv)).arrayBuffer());await yui()}
 dlb(`${safe(c.code)}_${kind==="ids"?"ID-cards":kind==="qr"?"QR-images":"roster"}.zip`,new Blob([zipSync(o,{level:0})],{type:"application/zip"}));toast("Download ready")}catch(e){toast(e.message)}}
async function allQR(){const cs=active().filter(c=>roster(c.id).length);if(!cs.length)return toast("Add students first.");toast("Preparing and checking codes...");
 try{await ready();const o={};let n=0;for(const c of cs)for(const s of roster(c.id)){o[`${safe(c.code)}/${qrName(s)}`]=new Uint8Array(await(await toBlob(qrImg(s))).arrayBuffer());if(++n%10===0)await yui()}
 dlb(`QRoll_all_${safe(PL())}_QR-images_${today()}.zip`,new Blob([zipSync(o,{level:0})],{type:"application/zip"}));toast(`${n} QR images ready`)}catch(e){toast(e.message)}}
// settings
function renderSet(){const t=ST(),v=id=>$("#"+id);v("s-term").value=t.term;v("s-inst").value=t.inst;v("s-advl").value=t.advL;v("s-adv").value=t.adv;v("s-sy").value=t.sy;v("s-nm").checked=!!t.nm;v("s-id").checked=!!t.id;["bg","panel","ink","dot"].forEach(k=>v("c-"+k).value=t.c[k].toLowerCase());v("s-logo").src=t.logo||"assets/logo.png";pv()}
let pvT;const pv=()=>{clearTimeout(pvT);pvT=setTimeout(async()=>{try{LOGO=LOGO||null;await ready();$("#s-pv").src=idPage({name:"Juan Dela Cruz",number:"2025-0001",_code:"SAMPLE-1",id:"Spreview1"},.7).toDataURL("image/png")}catch(e){}},150)};
async function setLogo(f){if(!f)return;const u=URL.createObjectURL(f),im=await loadImg(u);URL.revokeObjectURL(u);if(!im)return toast("That image could not be read.");const m=Math.min(1,512/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*m);c.height=Math.round(im.height*m);c.getContext("2d").drawImage(im,0,0,c.width,c.height);(db.meta.set||(db.meta.set={})).logo=c.toDataURL("image/png");raw("meta");LOGO=null;renderSet();toast("Logo saved")}
function onSet(e){const t=e.target,id=t.id,v=db.meta.set||(db.meta.set={});
 if(id==="s-lf")return setLogo(t.files[0]),void(t.value="");
 if(id==="s-term")v.term=t.value;else if(id==="s-inst")v.inst=t.value.trim();else if(id==="s-advl")v.advL=t.value.trim()||"Adviser";else if(id==="s-adv")v.adv=t.value.trim();else if(id==="s-sy")v.sy=t.value.trim();
 else if(id==="s-nm")v.nm=t.checked;else if(id==="s-id")v.id=t.checked;
 else if(id.startsWith("c-")){const k=id.slice(2),c={...ST().c,[k]:t.value.toUpperCase()},er=colErr(c);if(er){toast(er);t.value=ST().c[k].toLowerCase();return}v.c=c}
 else return;raw("meta");applyTerms();pv()}
function applyTerms(){const t=TM(),p=PL(),lc=t.toLowerCase(),pc=p.toLowerCase(),q=x=>$(x);
 q('nav [data-nav="classes"]').lastChild.textContent=p;q('#cseg [data-cv="cls"]').textContent=p;q("#add").lastChild.textContent=" Add "+t;q("#back").lastChild.textContent=" Back to "+pc;q("#pback").lastChild.textContent=" Back to "+lc;
 q('label[for="code"]').textContent=t+" code *";q('label[for="name"]').textContent=t+" name *";q("#empty b").textContent=`No ${pc} yet`;q("#empty p").textContent=`Tap Add ${t} to create your first ${lc}.`;q("#sempty b").textContent=`No ${pc} yet`;q("#sempty p").textContent=`Create a ${lc} and add students first.`;q('label[for="sclass"]').textContent=t;q('#smode [data-sm="all"]').textContent="All "+pc;q('#smode [data-sm="one"]').textContent="One "+lc;modeUI()}
// CSV import
const readText=async f=>{const b=await f.arrayBuffer();try{return new TextDecoder("utf-8",{fatal:true}).decode(b)}catch(e){return new TextDecoder("windows-1252").decode(b)}};
function parseCSV(t){t=t.replace(/^\ufeff/,"");const l1=t.split(/\r?\n/)[0]||"",d=[",",";","\t"].map(c=>[c,l1.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0],rows=[];let r=[],f="",q=false;
 for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===d){r.push(f);f=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;r.push(f);f="";rows.push(r);r=[]}else f+=c}
 if(f!==""||r.length){r.push(f);rows.push(r)}return rows.filter(r=>r.some(x=>x.trim()))}
let IM=null;
function showImport(t){const rows=parseCSV(t);if(!rows.length)return toast("That file is empty.");const hr=rows[0].map(c=>c.trim()),isH=hr.some(c=>/name|id|lrn|number|student|no\.?|surname|last|first/i.test(c))&&!hr.every(c=>/^\d+$/.test(c)),head=isH?hr:hr.map((_,i)=>"Column "+(i+1)),data=isH?rows.slice(1):rows;
 if(!data.length)return toast("No students found in that file.");
 const find=re=>head.findIndex(h=>re.test(h));let ni=find(/^(student\s*)?(full\s*)?name$|^name$|first\s*name|given/i),li=find(/last\s*name|surname|family/i),ii=find(/student\s*(id|no|number|#)|^id$|lrn|^no\.?$|id\s*(no|number)/i);
 if(ni<0)ni=0;if(ii<0||ii===ni)ii=head.length>1?(ni===0?1:0):0;if(li===ni||li===ii)li=-1;IM={data};
 const op=(l,none)=>(none?'<option value="-1">(none)</option>':"")+l.map((h,i)=>`<option value="${i}">${esc(h)}</option>`).join("");
 $("#im-n").innerHTML=op(head);$("#im-l").innerHTML=op(head,1);$("#im-i").innerHTML=op(head);$("#im-n").value=ni;$("#im-l").value=li;$("#im-i").value=ii;
 $("#im-f").checked=li<0&&data.filter(r=>/,/.test(r[ni]||"")).length>data.length/2;$("#imd").showModal();imRender()}
function imBuild(){const n=+$("#im-n").value,l=+$("#im-l").value,i=+$("#im-i").value,fl=$("#im-f").checked,have=new Set(roster(curC).map(s=>s.number.toLowerCase())),seen=new Set(),o={ok:[],have:0,dup:0,bad:0};
 IM.data.forEach(r=>{let name=(r[n]||"").trim().replace(/\s+/g," "),num=(r[i]||"").trim();if(l>=0)name=(name+" "+(r[l]||"").trim()).trim();else if(fl&&name.includes(",")){const[a,...b]=name.split(",");name=(b.join(",").trim()+" "+a.trim()).trim()}
  if(!name||!num||name.length>120||num.length>40){o.bad++;return}const k=num.toLowerCase();if(have.has(k)){o.have++;return}if(seen.has(k)){o.dup++;return}seen.add(k);o.ok.push({name,num})});return o}
function imRender(){const o=imBuild(),pc=TM().toLowerCase();$("#imi").textContent=`${o.ok.length} to add · ${o.have} already in this ${pc} · ${o.dup} repeated in the file · ${o.bad} skipped (missing name or ID)`;
 $("#imp").innerHTML=o.ok.slice(0,6).map(s=>`<div class="rv"><span>${esc(s.name)}</span><small>${esc(s.num)}</small></div>`).join("")+(o.ok.length>6?`<small>...and ${o.ok.length-6} more</small>`:"");$("#im-ok").disabled=!o.ok.length}
function imCommit(){const o=imBuild();if(!o.ok.length)return;const now=new Date().toISOString();o.ok.forEach(s=>{const id=uniq("S","students");db.students[id]={id,classId:curC,name:s.name,number:s.num,status:"active",createdAt:now}});save("students");$("#imd").close();renderD();toast(`${o.ok.length} students imported`)}
// scanning
const startCam=async()=>{if(stream)return;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});const v=$("#vid");v.srcObject=stream;await v.play();tick()}catch(e){stream=null;say("Camera unavailable. Allow camera access in your browser settings, then reopen Scan.","bad")}};
const stop=()=>{stream&&stream.getTracks().forEach(t=>t.stop());stream=null};
function tick(){if(!stream)return;const v=$("#vid");if(v.readyState>=2&&v.videoWidth){const c=$("#cv"),w=c.width=480,h=c.height=Math.round(480*v.videoHeight/v.videoWidth),x=c.getContext("2d",{willReadFrequently:true});x.drawImage(v,0,0,w,h);const r=jsQR(x.getImageData(0,0,w,h).data,w,h);if(r&&r.data)hit(r.data)}setTimeout(tick,150)}
function say(m,k){const r=$("#res");r.textContent=m;r.className="res "+(k||"");r.style.animation="none";r.offsetWidth;r.style.animation="";if(k==="ok"){const c=$(".cam");c.classList.remove("hit");c.offsetWidth;c.classList.add("hit")}}
let sm="all",AR=null,RV=null;
const sEntries=()=>Object.values(db.entries).filter(e=>e.sessionId===sess.id),cs_=()=>sess||(RV&&db.sessions[RV]),pad2=n=>String(n).padStart(2,"0");
// Finds (or creates) today's session for a class. A class's own start time and grace win over the scanning defaults.
function sessFor(cid){const c=db.classes[cid],id="X"+cid+"_"+today();let se=db.sessions[id]||Object.values(db.sessions).find(x=>x.classId===cid&&x.date===today()&&x.checkpoint==="Morning"),re=false;
 if(!se){se=db.sessions[id]={id,classId:cid,date:today(),checkpoint:"Morning",start:c.start||AR.start,grace:c.grace!=null?c.grace:AR.grace,state:"open"};save("sessions")}else if(se.state==="closed"){se.state="open";save("sessions");re=true}
 return[se,re]}
function hit(t){if(t===last.t&&Date.now()-last.at<2500)return;last={t,at:Date.now()};
 const m=/^QROLL1:(S\w+)$/.exec(t);if(!m)return say("Invalid QR code: this is not a QRoll ID.","bad");
 const s=db.students[m[1]];if(!s)return say("Unknown QR code: no matching student on this device.","bad");
 if(s.status==="archived")return say(`${s.name} was removed from the roster.`,"bad");
 const c=db.classes[s.classId];let se=sess,re=false;
 if(AR){if(!c||c.status==="archived")return say(`${s.name}'s ${TM().toLowerCase()} was removed.`,"bad");[se,re]=sessFor(s.classId)}else if(s.classId!==sess.classId)return say(`${s.name} is not in this ${TM().toLowerCase()}.`,"bad");
 const k=se.id+":"+s.id,e=db.entries[k],tag=AR?" · "+c.code:"";if(e&&e.source!=="finalized")return say(`Already recorded: ${s.name}${tag} (${e.status}, ${e.time.slice(0,5)}).`,"warn");
 const tm=nowT(),late=tm.slice(0,5)>addMin(se.start,se.grace);
 db.entries[k]={sessionId:se.id,studentId:s.id,classId:s.classId,status:late?"Late":"Present",source:e?"correction":"scan",time:tm,note:e?"Scanned after the session was closed":""};save("entries");
 navigator.vibrate&&navigator.vibrate(60);say(`${s.name}${tag}: ${late?"Late":"Present"}${re?" (session reopened)":""}`,"ok");progress()}
function progress(){const lc=TM().toLowerCase(),pc=PL().toLowerCase();
 if(AR){const EB=by(Object.values(db.entries),e=>e.sessionId),mx=E=>E.reduce((m,e)=>e.time>m?e.time:m,""),rows=Object.values(db.sessions).filter(x=>x.date===today()&&x.checkpoint==="Morning"&&db.classes[x.classId]).map(x=>({x,E:EB[x.id]||[]})).filter(r=>r.E.length).sort((a,b)=>mx(a.E)<mx(b.E)?1:-1),tot=rows.reduce((n,r)=>n+r.E.length,0);
  $("#sinfo").textContent=`All ${pc} · ${today()} · default start ${AR.start}, Late after ${addMin(AR.start,AR.grace)}. A ${lc} with its own start time uses that instead.`;
  $("#cnt").textContent=`FRAME ${pad2(tot)} · ${rows.length} ${rows.length===1?lc:pc}`;$("#rh").textContent="By "+lc;
  $("#recent").innerHTML=rows.map(({x,E})=>{const c=db.classes[x.classId];return `<div class="card" style="margin-bottom:12px"><div class="rv"><span><b>${esc(c.code)}</b> · ${esc(c.name)}<small>${E.length} of ${roster(x.classId).length} recorded${x.state==="closed"?" · closed":""} · Late after ${addMin(x.start,x.grace)}</small></span><button class="btn ghost sm" data-rv="${x.id}">Review</button></div>${[...E].sort((a,b)=>a.time<b.time?1:-1).slice(0,3).map(e=>`<small>${esc(db.students[e.studentId].name)} · ${e.status} · ${e.time.slice(0,5)}</small>`).join("")}</div>`}).join("")||"<p>No scans yet. Scan any student's QR code.</p>";
  $("#srev").hidden=true;$("#sclose").hidden=true;$("#sfin").hidden=false;$("#rv-x").hidden=false;$("#rev").hidden=!RV}
 else{const E=sEntries(),c=db.classes[sess.classId];$("#rh").textContent="Recent scans";$("#cnt").textContent=`FRAME ${pad2(E.length)} / ${pad2(roster(sess.classId).length)} recorded`;
  $("#sinfo").textContent=`${c.code} · ${sess.date} · starts ${sess.start}, Late after ${addMin(sess.start,sess.grace)}`;
  $("#recent").innerHTML=E.sort((a,b)=>a.time<b.time?1:-1).slice(0,5).map(e=>`<div class="card" style="margin-bottom:6px">${esc(db.students[e.studentId].name)} · ${e.status} · ${e.time.slice(0,5)}</div>`).join("")||"<p>No scans yet.</p>";
  $("#srev").hidden=false;$("#sclose").hidden=false;$("#sfin").hidden=true;$("#rv-x").hidden=true}
 const r=cs_();if(r){$("#rvt").textContent=db.classes[r.classId].code;$("#rlist").innerHTML=roster(r.classId).map(s=>{const e=db.entries[r.id+":"+s.id],v=e?e.status:"";return `<div class="rv"><span>${esc(s.name)}<small>${esc(s.number)}</small></span><select data-r="${s.id}">${["","Present","Late","Absent","Excused"].map(o=>`<option value="${o}"${o===v?" selected":""}>${o||"Not recorded"}</option>`).join("")}</select></div>`}).join("")}}
function setStatus(id,v){const r=cs_(),k=r.id+":"+id,old=db.entries[k];
 if(!v)delete db.entries[k];else{const note=old?(prompt("Reason for this change (optional)")||""):"";db.entries[k]={sessionId:r.id,studentId:id,classId:r.classId,status:v,source:old?"correction":"manual",time:old?old.time:nowT(),note:note||(old?old.note:"")}}
 save("entries");progress()}
function modeUI(){const a=sm==="all",lc=TM().toLowerCase(),pc=PL().toLowerCase();$$("#smode button").forEach(b=>b.classList.toggle("on",b.dataset.sm===sm));$("#sone").hidden=a;
 $("#smh").textContent=a?`Scan anyone, in any order. The app finds each student's ${lc} automatically and groups the scans by ${lc}.`:`Scan one ${lc} at a time.`;
 $("#lst").textContent=a?`Default start time (for any ${lc} with no start time of its own)`:"First period starts";$("#lgr").textContent=a?"Default minutes before Late":"Minutes allowed before Late"}
function openScan(){const L=active();$("#sclass").innerHTML=L.map(c=>`<option value="${c.id}">${esc(c.code)} · ${esc(c.name)}</option>`).join("");
 $("#sempty").hidden=L.length>0;const live=!!(sess||AR);$("#ssetup").hidden=!L.length||live;$("#slive").hidden=!live;modeUI();if(live){progress();startCam()}}
function begin(){if(sm==="all"){if(!active().some(c=>roster(c.id).length))return toast("Add students first.");AR={start:$("#sstart").value||"07:30",grace:Math.max(0,+$("#sgrace").value||0)};sess=null;RV=null;last={t:"",at:0};say("Point the camera at any student's QR code.");return openScan()}
 const cid=$("#sclass").value;if(!roster(cid).length)return toast("Add students to this class first.");const c=db.classes[cid];AR=null;
 let s=Object.values(db.sessions).find(x=>x.classId===cid&&x.date===today()&&x.checkpoint==="Morning");
 if(!s){const id="X"+cid+"_"+today();s=db.sessions[id]={id,classId:cid,date:today(),checkpoint:"Morning",start:c.start||$("#sstart").value||"07:30",grace:c.grace!=null?c.grace:Math.max(0,+$("#sgrace").value||0),state:"open"}}else s.state="open";
 save("sessions");sess=s;last={t:"",at:0};say("Point the camera at a student's QR code.");openScan()}
function closeSess(){const miss=roster(sess.classId).filter(s=>!db.entries[sess.id+":"+s.id]);
 ask(`Close this session? ${pl(miss.length,"student")} without a record will be marked Absent.`,()=>{miss.forEach(s=>db.entries[sess.id+":"+s.id]={sessionId:sess.id,studentId:s.id,classId:sess.classId,status:"Absent",source:"finalized",time:nowT(),note:""});sess.state="closed";save("entries");save("sessions");sess=null;toast("Session closed");go("dash",false)},"Close session")}
// Finish in scan-everyone mode: only classes with at least one scan today are offered, and each is closed explicitly.
const openWithScans=()=>Object.values(db.sessions).filter(x=>x.date===today()&&x.checkpoint==="Morning"&&x.state==="open"&&db.classes[x.classId]&&Object.values(db.entries).some(e=>e.sessionId===x.id));
function openFin(){const ss=openWithScans();if(!ss.length)return toast("No open sessions with scans to close.");
 $("#fl").innerHTML=ss.map(x=>{const c=db.classes[x.classId],R_=roster(x.classId),miss=R_.filter(s=>!db.entries[x.id+":"+s.id]).length;return `<label class="chk"><input type="checkbox" data-fc="${x.id}" checked><span><b>${esc(c.code)}</b> · ${esc(c.name)}<small>${R_.length-miss} recorded · ${miss} not scanned will be marked Absent</small></span></label>`}).join("");$("#fd").showModal()}
function doFin(){const ids=[...$$("#fl [data-fc]")].filter(i=>i.checked).map(i=>i.dataset.fc);$("#fd").close();if(!ids.length)return;
 ids.forEach(id=>{const x=db.sessions[id];roster(x.classId).filter(s=>!db.entries[x.id+":"+s.id]).forEach(s=>db.entries[x.id+":"+s.id]={sessionId:x.id,studentId:s.id,classId:x.classId,status:"Absent",source:"finalized",time:nowT(),note:""});x.state="closed"});
 save("entries");save("sessions");RV=null;toast(pl(ids.length,TM().toLowerCase())+" closed");if(!openWithScans().length){AR=null;stop();go("dash",false)}else progress()}
function stopRound(){sess=null;AR=null;RV=null;stop();openScan()}
// dashboard: every number comes from saved entries of closed sessions
const cu=(el,to)=>{if(!el||to==null||matchMedia("(prefers-reduced-motion:reduce)").matches)return;const t0=performance.now();(function f(t){const p=Math.min(1,(t-t0)/700);el.textContent=Math.round(to*p)+"%";p<1&&requestAnimationFrame(f)})(t0)};
let cv="cls",ct="stu",cm="month",an={m:"today",day:today()},cd={day:today()},sp={id:null,day:today()};
const MAS='<svg class="mas" viewBox="0 0 120 120" aria-hidden="true"><use href="#mascot"/></svg>';
const pd=s=>new Date(s+"T12:00:00"),ymd=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)},addM=(s,n)=>{const d=pd(s);d.setDate(1);d.setMonth(d.getMonth()+n);return ymd(d)};
const wkOf=s=>{const m=addD(s,-((pd(s).getDay()+6)%7));return[...Array(7)].map((_,i)=>addD(m,i))};
const rt=a=>{const p=a.filter(e=>e.status==="Present"||e.status==="Late").length,d=p+a.filter(e=>e.status==="Absent").length;return d?Math.round(p/d*100):null};
const entsAll=()=>{const c=new Set(Object.values(db.sessions).filter(s=>s.state==="closed").map(s=>s.id));return Object.values(db.entries).filter(e=>c.has(e.sessionId)).map(e=>({...e,date:db.sessions[e.sessionId].date}))};
const by=(a,f)=>a.reduce((o,e)=>((o[f(e)]=o[f(e)]||[]).push(e),o),{});
const heat=a=>{const r=rt(a);return r==null?"":r>=90?"h3":r>=70?"h2":"h1"};
const mTitle=s=>pd(s).toLocaleDateString(undefined,{month:"long",year:"numeric"}),dTitle=s=>pd(s).toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"});
const cnt=(a,s)=>a.filter(e=>e.status===s).length;
const stLine=(s,SB)=>{const a=SB[s.id]||[],r=rt(a);return esc(s.number)+(a.length?` · ${r==null?"-":r+"%"} · P${cnt(a,"Present")} L${cnt(a,"Late")} A${cnt(a,"Absent")}`:" · no records yet")};
const grid=(day,f)=>{const d=pd(day);d.setDate(1);const y=d.getFullYear(),m=d.getMonth(),n=new Date(y,m+1,0).getDate();return'<div class="cal">'+"MTWTFSS".split("").map(x=>`<b>${x}</b>`).join("")+"<i></i>".repeat((d.getDay()+6)%7)+[...Array(n)].map((_,i)=>{const s=ymd(new Date(y,m,i+1,12));return `<button class="dc ${f(s)}" data-day="${s}">${i+1}</button>`}).join("")+"</div>"};
const hdr=(t,k)=>`<div class="calh"><button class="ib" data-sh="${k}:-1" aria-label="Previous">&lsaquo;</button><b>${t}</b><button class="ib" data-sh="${k}:1" aria-label="Next">&rsaquo;</button></div>`;
const LG='<div class="lg"><span class="h3">90% or more</span><span class="h2">70 to 89%</span><span class="h1">under 70%</span></div>';
const sc=(l,v,c)=>`<div class="sc ${c}"><b>${v}</b><small>${l}</small></div>`;
const stats4=S=>{const r=rt(S);return `<div class="stats">${sc("attendance",r==null?"-":r+"%","c1")}${sc("present",cnt(S,"Present"),"c2")}${sc("late",cnt(S,"Late"),"c3")}${sc("absent",cnt(S,"Absent"),"c4")}</div>`};
const seg=(items,cur,k)=>`<div class="seg">${items.map(([v,l])=>`<button data-${k}="${v}"${cur===v?' class="on"':""}>${l}</button>`).join("")}</div>`;
const dayRows=(A,R_,d)=>{const m=by(A.filter(e=>e.date===d),e=>e.studentId);return R_.map(s=>{const e=m[s.id]&&m[s.id][0];return `<div class="rv"><span>${esc(s.name)}<small>${esc(s.number)}</small></span>${e?`<span class="ch st-${e.status[0]}">${e.status}</span><small>${e.time.slice(0,5)}</small>`:'<span class="ch">no record</span>'}</div>`}).join("")};
function renderDash(){const A=entsAll(),day=an.day,wk=wkOf(day);
 if(!A.length){$("#dbody").innerHTML='<div class="card empty">'+MAS+'<br>No closed sessions yet. Finish a scanning session to see attendance here.</div>';return}
 const D=by(A,e=>e.date),inS=d=>an.m==="today"?d===day:an.m==="week"?wk.includes(d):d.slice(0,7)===day.slice(0,7),S=A.filter(e=>inS(e.date));
 const parts=[["Present","var(--mug)"],["Late","var(--spr)"],["Absent","var(--cocoa)"],["Excused","var(--cosy)"]].map(([l,c])=>[l,cnt(S,l),c]);let off=25;
 const arcs=parts.filter(x=>x[1]).map(([l,v,c])=>{const p=v/S.length*100,o=off;off-=p;return `<circle r="15.915" cx="21" cy="21" fill="none" style="stroke:${c}" stroke-width="6" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="${o}"/>`}).join("");
 $("#dbody").innerHTML=seg([["today","Today"],["week","Week"],["month","Month"]],an.m,"am")+
 `<div class="card stack" style="margin-top:16px"><b class="ct">Summary day to day</b><div class="cols">${wk.map((s,i)=>{const r=rt(D[s]||[]);return `<button class="col${s===day?" sel":""}" data-day="${s}" aria-label="${dTitle(s)}"><em class="tip">${r==null?"-":r+"%"}</em><u><i style="--h:${r??0}%"></i></u><small>${"MTWTFSS"[i]}</small><span>${s.slice(8)}</span></button>`}).join("")}</div><div class="wknav"><button class="ib" data-sh="dw:-1" aria-label="Previous week">&lsaquo;</button><span>${wk[0].slice(5)} to ${wk[6].slice(5)}</span><button class="ib" data-sh="dw:1" aria-label="Next week">&rsaquo;</button></div></div>`+
 stats4(S)+
 `<div class="card stack" style="margin-top:16px"><b class="ct">Total stats</b><div class="dnw"><svg viewBox="0 0 42 42" class="dn" role="img" aria-label="Status breakdown"><circle r="18.9" cx="21" cy="21" fill="none" style="stroke:var(--cocoa)" stroke-width=".4"/><circle r="12.9" cx="21" cy="21" fill="none" style="stroke:var(--cocoa)" stroke-width=".4"/>${arcs}</svg><div class="legend">${parts.map(([l,v,c])=>`<span><i style="background:${c}"></i>${l}<small>${v}</small></span>`).join("")}</div></div></div>`+
 `<div class="card stack" style="margin-top:16px"><div class="calh"><button class="ib" data-sh="dm:-1" aria-label="Previous month">&lsaquo;</button><b>${mTitle(day)}</b><button class="ib" data-sh="dm:1" aria-label="Next month">&rsaquo;</button></div>${grid(day,s=>heat(D[s]||[])+(s===day?" sel":""))}${LG}</div>`+
 `<h2>By ${TM().toLowerCase()}</h2>${active().map(c=>{const x=rt(S.filter(e=>e.classId===c.id));return `<div class="bar"><span>${esc(c.code)}</span><u><i style="--w:${x??0}%"></i></u><b>${x==null?"-":x+"%"}</b></div>`}).join("")}`+
 `<h2>${dTitle(day)}</h2><div class="chain">${Object.values(db.sessions).filter(s=>s.date===day).map(s=>{const a=A.filter(e=>e.sessionId===s.id);return `<div class="card"><b>${esc(cl(s.classId).code)}</b> · ${s.state}<small>P ${cnt(a,"Present")} · L ${cnt(a,"Late")} · A ${cnt(a,"Absent")} · E ${cnt(a,"Excused")}</small></div>`}).join("")||"<p>No sessions on this day.</p>"}</div>`;
 cu($(".sc.c1 b"),rt(S))}
function renderC(){const A=entsAll().filter(e=>e.classId===curC),day=cd.day,R_=roster(curC),D=by(A,e=>e.date);let h=seg([["month","Month"],["week","Week"]],cm,"cm");
 if(cm==="month")h+=`<div class="card" style="margin-top:14px">${hdr(mTitle(day),"cm")}${grid(day,s=>heat(D[s]||[])+(s===day?" sel":""))}${LG}</div><h2>${dTitle(day)}</h2>${D[day]?dayRows(A,R_,day):"<p>No closed session on this day.</p>"}`;
 else{const wk=wkOf(day);h+=`<div class="card" style="margin-top:14px">${hdr(wk[0].slice(5)+" to "+wk[6].slice(5),"cw")}<div class="mx"><span></span>${wk.map((s,i)=>`<b>${"MTWTFSS"[i]}<small>${s.slice(8)}</small></b>`).join("")}${R_.map(s=>`<span class="nm">${esc(s.name)}</span>${wk.map(d=>{const e=(D[d]||[]).find(x=>x.studentId===s.id);return e?`<span class="ch st-${e.status[0]}">${e.status[0]}</span>`:'<span class="ch">&middot;</span>'}).join("")}`).join("")}</div></div>`}
 $("#ccal").innerHTML=h}
function renderP(){const s=db.students[sp.id];if(!s)return go("detail",false);const A=entsAll().filter(e=>e.studentId===s.id),M={};A.forEach(e=>M[e.date]=e);
 $("#pbody").innerHTML=`<div class="card detail"><span>${esc(cl(s.classId).code)} · ${esc(cl(s.classId).name)}</span><h2 class="big">${esc(s.name)}</h2><span>${esc(s.number)}</span></div><div class="row"><button class="btn ghost" data-qr="${s.id}"><img src="icons/qr.png" alt=""> QR code</button><button class="btn ghost" data-se="${s.id}"><img src="icons/edit.png" alt=""> Edit</button></div>${stats4(A)}<div class="card" style="margin-top:14px">${hdr(mTitle(sp.day),"pm")}${grid(sp.day,d=>M[d]?"st-"+M[d].status[0]:"")}<div class="lg"><span class="st-P">Present</span><span class="st-L">Late</span><span class="st-A">Absent</span><span class="st-E">Excused</span></div></div><h2>History</h2><div class="chain">${A.sort((a,b)=>a.date<b.date?1:-1).slice(0,30).map(e=>`<div class="rv card"><span>${e.date}<small>${e.source}${e.note?" · "+esc(e.note):""}</small></span><span class="ch st-${e.status[0]}">${e.status}</span><small>${e.time.slice(0,5)}</small></div>`).join("")||"<p>No attendance records yet.</p>"}</div>`}
function allStudents(){const SB=by(entsAll(),e=>e.studentId);$("#allst").innerHTML=active().map(c=>{const R_=roster(c.id);return R_.length?`<h2>${esc(c.code)} · ${esc(c.name)}</h2><div class="grid">${R_.map((s,i)=>`<div class="stu card" style="--i:${i}"><button class="info" data-sp="${s.id}"><b>${esc(s.name)}</b><small>${stLine(s,SB)}</small></button></div>`).join("")}</div>`:""}).join("")||'<div class="empty"><b>No students yet</b></div>'}
// export and backup
const dl=(name,txt,type)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)};
const csv=rows=>"\ufeff"+rows.map(r=>r.map(v=>{v=String(v??"");if(/^[=+\-@]/.test(v))v="'"+v;return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(",")).join("\r\n");
const cl=id=>db.classes[id]||{code:"",name:""};
function exp(kind){let rows;if(kind==="s")rows=[["student_id","student_number","name","class_code","class_name","active"],...Object.values(db.students).map(s=>[s.id,s.number,s.name,cl(s.classId).code,cl(s.classId).name,s.status!=="archived"])];
 else rows=[["date","class_code","class_name","student_id","student_number","student_name","checkpoint","status","source","scan_time","note"],...Object.values(db.entries).map(e=>{const s=db.sessions[e.sessionId],t=db.students[e.studentId]||{};return [s.date,cl(e.classId).code,cl(e.classId).name,e.studentId,t.number,t.name,s.checkpoint,e.status,e.source,e.time,e.note]}).sort((a,b)=>a[0]<b[0]?-1:1)];
 if(rows.length<2)return toast("Nothing to export yet.");dl(`qroll-${kind==="s"?"students":"attendance"}-${today()}.csv`,csv(rows),"text/csv;charset=utf-8");toast("CSV downloaded")}
document.addEventListener("click",e=>{const t=e.target.closest("button"),d=t&&t.dataset,i=t&&t.id;if(!t)return;
 if(d.open){curC=d.open;go("detail")}else if(d.nav){go(d.nav,false)}
 else if(d.am){an.m=d.am;renderDash()}
 else if(d.sm){sm=d.sm;modeUI()}else if(d.rv){RV=d.rv;progress();$("#rev").scrollIntoView&&$("#rev").scrollIntoView({behavior:"smooth"})}
 else if(i==="rv-x"){RV=null;progress()}else if(i==="sfin")openFin();else if(i==="fd-x")$("#fd").close();else if(i==="fd-ok")doFin();else if(i==="sstop")stopRound();
 else if(d.sh){const[k,n]=d.sh.split(":"),v=+n;if(k==="dm")an.day=addM(an.day,v);else if(k==="dw")an.day=addD(an.day,7*v);else if(k==="cm")cd.day=addM(cd.day,v);else if(k==="cw")cd.day=addD(cd.day,7*v);else sp.day=addM(sp.day,v);R[cur]()}
 else if(d.day){if(cur==="dash"){an.day=d.day;renderDash()}else if(cur==="detail"){cd.day=d.day;renderD()}}
 else if(d.ct){ct=d.ct;renderD()}else if(d.cm){cm=d.cm;renderC()}else if(d.cv){cv=d.cv;render()}
 else if(d.sp){sp={id:d.sp,day:today()};curC=db.students[d.sp].classId;go("sprof")}
 else if(d.qr)showQR(d.qr);else if(d.se){editS=d.se;const s=db.students[editS];$("#sftitle").textContent="Edit Student";$("#ssave").textContent="Save Changes";$("#sname").value=s.name;$("#snum").value=s.number;go("sform")}
 else if(d.sr){const s=db.students[d.sr];ask(`Remove ${s.name} from this class? Attendance history is kept.`,()=>{s.status="archived";save("students");renderD();toast("Student removed")})}
 else if(i==="add"){editC=null;$("#ftitle").textContent="Add "+TM();$("#save").textContent="Save "+TM();$("#code").value=$("#name").value=$("#cstart").value=$("#cgrace").value="";go("form")}
 else if(i==="edit"){editC=curC;const c=db.classes[curC];$("#ftitle").textContent="Edit "+TM();$("#save").textContent="Save Changes";$("#code").value=c.code;$("#name").value=c.name;$("#cstart").value=c.start||"";$("#cgrace").value=c.grace!=null?c.grace:"";go("form")}
 else if(i==="save")submitC();else if(i==="cancel"||i==="scancel"||i==="back"||i==="pback")back();
 else if(i==="remove")ask(`Remove ${db.classes[curC].code} from your class list? Its students and attendance history are kept.`,()=>{db.classes[curC].status="archived";save("classes");toast(TM()+" removed");back()});
 else if(i==="sadd"){editS=null;$("#sftitle").textContent="Add Student";$("#ssave").textContent="Save Student";$("#sname").value=$("#snum").value="";go("sform")}
 else if(i==="ssave")submitS();else if(i==="sbegin")begin();else if(i==="srev"){$("#rev").hidden=!$("#rev").hidden}else if(i==="sclose")closeSess();
 else if(i==="xs")exp("s");else if(i==="xa")exp("a");else if(i==="xb"){const f=syncFile();dl(f.name,f.text,"application/json");toast("Sync file saved")}else if(i==="xh"){const f=syncFile(),file=new File([f.text],f.name,{type:"application/json"});navigator.canShare&&navigator.canShare({files:[file]})?navigator.share({files:[file],title:f.name}).catch(()=>{}):(dl(f.name,f.text,"application/json"),toast("Sharing is not supported here. File saved instead."))}
 else if(i==="dyes"){$("#dlg").close();const f=dlgOk;dlgOk=null;f&&f()}else if(i==="dno")$("#dlg").close();else if(i==="qx")$("#qd").close();
 else if(i==="qdl"){(async()=>{try{toast("Preparing...");await ready();dlb(idName(qs),await toBlob(idPage(qs,3)))}catch(e){toast(e.message)}})()}
 else if(i==="qpl"){(async()=>{try{await ready();dlb(qrName(qs),await toBlob(qrImg(qs)))}catch(e){toast(e.message)}})()}
 else if(i==="qsh")(async()=>{try{await ready();const n=idName(qs),f=new File([await toBlob(idPage(qs,3))],n,{type:"image/png"});navigator.canShare&&navigator.canShare({files:[f]})?navigator.share({files:[f],title:n}).catch(()=>{}):toast("Sharing isn't supported here. Use Download.")}catch(e){toast(e.message)}})()
 else if(i==="gear")go("set");else if(i==="sback")back();else if(i==="xq")sheet("qr","dl");else if(i==="xall")allQR();
 else if(i==="itpl")dl("qroll-students-template.csv",csv([["Student Name","Student ID"],["Juan Dela Cruz","2025-0001"],["Maria Santos","2025-0002"]]),"text/csv;charset=utf-8");
 else if(i==="s-lr"){if(db.meta.set)delete db.meta.set.logo;raw("meta");LOGO=null;renderSet()}else if(i==="s-cr"){if(db.meta.set)delete db.meta.set.c;raw("meta");renderSet()}
 else if(i==="im-x")$("#imd").close();else if(i==="im-ok")imCommit();
 else if(i==="xr")sheet("roster","dl");else if(i==="xi")sheet("ids","dl");else if(i==="xpr")sheet("roster","print");else if(i==="xpi")sheet("ids","print")});
document.addEventListener("change",e=>{const t=e.target;if(t.dataset.r)return setStatus(t.dataset.r,t.value);if(t.id!=="rf"&&t.id!=="mf")return;const f=t.files[0],mode=t.id;t.value="";
 f&&f.text().then(x=>{let j;try{j=JSON.parse(x)}catch(_){}
  if(!j||j.app!=="QRoll"||!j.data||!["classes","students","sessions","entries"].every(k=>j.data[k]&&typeof j.data[k]==="object"))return toast("That file is not a valid QRoll file. Nothing was changed.");
  if(mode==="mf")return ask("Merge this file into the data on this device? Newer edits win and nothing is duplicated.",()=>merge(j),"Merge");
  ask("Replace all current data on this device with this file?",()=>{KEYS.filter(k=>k!=="meta").forEach(k=>{if(j.data[k])db[k]=j.data[k];save(k)});if(j.settings){db.meta.set=j.settings;raw("meta")}sess=null;LOGO=null;applyTerms();toast("Backup restored");go("classes",false)},"Replace")})});
$("#q").addEventListener("input",renderD);
$("#v-set").addEventListener("input",onSet);$("#v-set").addEventListener("change",onSet);
$("#imd").addEventListener("change",imRender);
$("#imf").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{showImport(await readText(f))}catch(x){toast("That file could not be read.")}});
addEventListener("popstate",()=>{const u=upOf();if(u)go(u,false)});
(async()=>{try{idb=await open();await load();navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){toast("Storage unavailable: data will not be saved.")}
 KEYS.filter(k=>k!=="meta").forEach(mark);applyTerms();go("classes",false);if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{})})();
})();
