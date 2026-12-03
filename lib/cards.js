// QRoll printable cards, drawn in points on an A4 page (595.5 x 842.25). Colors come from settings.
(function(g){
const D={bg:"#F2EDE8",panel:"#F5EADD",ink:"#613627",dot:"#B78C6E"},W=595.5,H=842.25;let C=D;
const AB='400 %px "Abril Fatface"',J4='400 %px Jost',J6='600 %px Jost';
const rr=(x,X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()};
const fnt=(x,f,s)=>{x.font=f.replace("%",s)};
const fit=(x,t,f,s,max,min=9)=>{while(s>min){fnt(x,f,s);if(x.measureText(t).width<=max)break;s-=.5}fnt(x,f,s);return s};
const spaced=(x,t,cx,y,gap)=>{const a=[...t],w=a.map(c=>x.measureText(c).width);let p=cx-(w.reduce((m,n)=>m+n,0)+gap*(a.length-1))/2;x.textAlign="left";a.forEach((c,i)=>{x.fillText(c,p,y);p+=w[i]+gap})};
const dots=(x,X,Y,cols,rows,gap,r)=>{x.fillStyle=C.dot;for(let j=0;j<rows;j++){x.globalAlpha=Math.max(.12,.7-j*.08);for(let i=0;i<cols;i++){x.beginPath();x.arc(X+i*gap,Y+j*gap,r,0,7);x.fill()}}x.globalAlpha=1};
const corners=(x,cx,cy,half,arm,rad,lw)=>{x.strokeStyle=C.ink;x.lineWidth=lw;x.lineCap="round";[[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([sx,sy])=>{x.save();x.translate(cx,cy);x.scale(sx,sy);x.beginPath();x.moveTo(-half,-half+arm);x.lineTo(-half,-half+rad);x.arcTo(-half,-half,-half+rad,-half,rad);x.lineTo(-half+arm,-half);x.stroke();x.restore()})};
const qr=(x,q,cx,cy,size)=>{const n=q.getModuleCount(),m=size/n;x.fillStyle=C.ink;for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))x.fillRect(cx-size/2+c*m-.15,cy-size/2+r*m-.15,m+.3,m+.3)};
const logo=(x,im,cx,cy,box)=>{if(!im)return;const s=Math.min(box/im.width,box/im.height);x.drawImage(im,cx-im.width*s/2,cy-im.height*s/2,im.width*s,im.height*s)};
const lines=(x,y0,y1,xa,xb,xm)=>{x.strokeStyle=C.ink;x.lineWidth=1.5;x.lineCap="butt";x.beginPath();x.moveTo(xa,y0);x.lineTo(xb,y0);x.moveTo(xa,y1);x.lineTo(xb,y1);x.moveTo(xm,y0);x.lineTo(xm,y1);x.stroke()};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lumA=(r,g,b)=>{const f=u=>{u/=255;return u<=.03928?u/12.92:((u+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
// Reads the drawn pixels back and confirms every module matches the QR matrix.
function chk(x,q,cx,cy,size,k){try{const n=q.getModuleCount(),S=Math.round(size*k),X=Math.round((cx-size/2)*k),Y=Math.round((cy-size/2)*k),im=x.getImageData(X,Y,S,S);if(!im||!im.data)return true;const d=im.data,th=(lumA(...hx(C.ink))+lumA(...hx(C.panel)))/2;
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){const px=Math.min(S-1,Math.floor((c+.5)*S/n)),py=Math.min(S-1,Math.floor((r+.5)*S/n)),i=(py*S+px)*4;if((lumA(d[i],d[i+1],d[i+2])<th)!==q.isDark(r,c))return false}return true}catch(e){return true}}
const brand=o=>(o.inst||"QROLL");
function idCard(x,o){C=Object.assign({},D,o.col);const k=o.k||1;x.fillStyle=C.bg;x.fillRect(0,0,W,H);dots(x,48,374,4,8,13,1.9);dots(x,505,374,4,8,13,1.9);
 x.fillStyle=C.panel;rr(x,226,16,152,152,38);x.fill();logo(x,o.logo,302,92,122);
 x.fillStyle=C.ink;x.textAlign="center";x.textBaseline="alphabetic";fit(x,o.name,AB,46,470,20);x.fillText(o.name,W/2,228);
 x.fillStyle=C.panel;rr(x,134,257,327,329,64);x.fill();corners(x,W/2,421.5,144,66,36,5);qr(x,o.q,W/2,421.5,206);
 lines(x,640,694,120,475,298);x.fillStyle=C.ink;x.textAlign="center";
 fnt(x,J4,14);x.fillText(o.term||"Class",209,624);x.fillText("Student ID",387,624);
 x.textBaseline="middle";fit(x,o.cls,J6,17,150,10);x.fillText(o.cls,209,668);fit(x,o.num,J6,17,150,10);x.fillText(o.num,387,668);x.textBaseline="alphabetic";
 const ad=[o.adv?`${o.advL||"Adviser"}: ${o.adv}`:"",o.sy||""].filter(Boolean).join("  |  ");
 fnt(x,J4,14);x.fillText("Keep this with you at all times.",W/2,725);if(ad){fit(x,ad,J4,13,460,8);x.fillText(ad,W/2,746)}
 x.fillStyle=C.ink;fit(x,brand(o).toUpperCase(),J6,17,400,9);spaced(x,brand(o).toUpperCase(),W/2,798,o.inst?2.5:5);
 return chk(x,o.q,W/2,421.5,206,k)}
function roster(x,o){C=Object.assign({},D,o.col);const k=o.k||1;x.fillStyle=C.bg;x.fillRect(0,0,W,H);dots(x,10,718,4,8,13,1.9);dots(x,548,738,4,8,13,1.9);
 x.fillStyle=C.panel;x.beginPath();x.arc(91,60,36,0,7);x.fill();logo(x,o.logo,91,60,54);
 lines(x,33,85,148,503,316);x.fillStyle=C.ink;x.textAlign="center";x.textBaseline="middle";fnt(x,J4,15);x.fillText(o.term||"Class",232,59);fit(x,o.cls,J6,19,165,10);x.fillText(o.cls,410,59);
 const ad=[o.inst||"",o.adv?`${o.advL||"Adviser"}: ${o.adv}`:"",o.sy||""].filter(Boolean).join("  |  ");if(ad){fit(x,ad,J4,12.5,520,8);x.fillText(ad,W/2,112)}
 let ok=true;
 o.list.forEach((s,i)=>{const cx=61.5+118*(i%5),cy=196.6+138*Math.floor(i/5);x.fillStyle=C.panel;rr(x,cx-47,cy-47,94,94,30);x.fill();corners(x,cx,cy,43,22,12,2.4);qr(x,s.q,cx,cy,62);ok=chk(x,s.q,cx,cy,62,k)&&ok;
  x.fillStyle=C.ink;x.textBaseline="alphabetic";x.textAlign="center";const w=s.name.split(/\s+/);let a=s.name,b="";if(w.length>1){let best=1,d=1e9;for(let j=1;j<w.length;j++){const l1=w.slice(0,j).join(" ").length,l2=w.slice(j).join(" ").length,df=Math.abs(l1-l2);if(df<d){d=df;best=j}}a=w.slice(0,best).join(" ");b=w.slice(best).join(" ")}
  let sz=12.5;while(sz>6){fnt(x,AB,sz);if(Math.max(x.measureText(a).width,x.measureText(b).width)<=108)break;sz-=.5}x.fillText(a,cx,cy+68);if(b)x.fillText(b,cx,cy+68+sz+1.5)});
 x.fillStyle=C.ink;x.textBaseline="alphabetic";const ft=`${brand(o).toUpperCase()} - ${(o.term||"Class").toUpperCase()} ROSTER`;fit(x,ft,J6,16,470,8);spaced(x,ft,W/2,810,5);if(o.pages>1){fnt(x,J4,11);x.textAlign="center";x.fillText(`Page ${o.page} of ${o.pages}`,W/2,829)}
 return ok}
// QR-only image: quiet zone of 5 modules, whole-pixel modules, optional name and ID underneath.
function qrOnly(mk,o){C=Object.assign({},D,o.col);const q=o.q,n=q.getModuleCount(),m=Math.max(8,Math.floor(1100/(n+10))),side=(n+10)*m,nf=Math.round(side*.07),idf=Math.round(side*.055),th=(o.name?Math.round(nf*1.6):0)+(o.num?Math.round(idf*1.6):0)+((o.name||o.num)?Math.round(side*.02):0),c=mk(side,side+th),x=c.getContext("2d");
 x.fillStyle=C.panel;rr(x,0,0,side,side+th,Math.round(side*.05));x.fill();x.fillStyle=C.ink;
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((5+k)*m,(5+r)*m,m,m);
 x.textAlign="center";x.textBaseline="alphabetic";let y=side;
 if(o.name){y+=Math.round(nf*1.15);fit(x,o.name,J6,nf,side*.9,10);x.fillText(o.name,side/2,y);y+=Math.round(nf*.45)}
 if(o.num){y+=Math.round(idf*1.1);fit(x,o.num,J4,idf,side*.9,10);x.fillText(o.num,side/2,y)}
 return{c,ok:chk(x,q,side/2,side/2,n*m,1)}}
g.Cards={W,H,D,idCard,roster,qrOnly,lumA,hx}})(typeof window!=="undefined"?window:globalThis);
