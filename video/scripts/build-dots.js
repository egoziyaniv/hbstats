// games.json (id,d,h,a,hs,s2) → remotion/src/film/dots.json : one entry per PLAYED game, plus logo targets.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.join(__dirname,'..');const today=process.argv[3]||new Date().toISOString().slice(0,10);
const g=JSON.parse(fs.readFileSync(process.argv[2])).filter(x=>x.hs!=null&&x.s2!=null&&x.d<=today&&x.st!=='CANCELLED');
const T='הפועל באר שבע',Y0=1945;const seen={},cell={};
const year=[],k=[],gd=[],ck=[],frac=[];let hbs=0,star=-1;
g.forEach((x,i)=>{const y=+x.d.slice(0,4)-Y0;year.push(y);k.push(seen[y]=(seen[y]??-1)+1);
 const m=x.h===T?x.hs-x.s2:x.a===T?x.s2-x.hs:null;gd.push(m);if(m!==null){hbs++;const c=y+'_'+m;ck.push(cell[c]=(cell[c]??-1)+1);if(m===15)star=i}else ck.push(-1);});
g.forEach((x,i)=>frac.push(Math.round((k[i]+.5)/(seen[year[i]]+1)*1000)));
// logo: 2804x561 → sample exactly N ink pixels on a grid
const W=2804,H=561,raw=execFileSync('ffmpeg',['-v','error','-i',path.join(root,'../public/statsai-logo-full.png'),'-f','rawvideo','-pix_fmt','rgba','-'],{maxBuffer:1e8});
const N=g.length;const at=p=>{const o=[];for(let r=0,y=p/2;y<H;y+=p*.866,r++)for(let x=(r%2)*p/2;x<W;x+=p){const j=((y|0)*W+(x|0))*4;if(raw[j+3]>150)o.push([Math.round(x*10)/10,Math.round(y*10)/10,raw[j]>140&&raw[j+1]<90?1:raw[j]>140?2:0])}return o};
let lo=2,hi=12;for(let i=0;i<40;i++){const m=(lo+hi)/2;at(m).length>N?lo=m:hi=m}
const L=at(lo).filter((_,i,a)=>i<N);while(L.length<N)L.push(L[(L.length*7919)%L.length]);
L.sort((a,b)=>a[0]-b[0]);
fs.writeFileSync(path.join(root,'remotion/src/film/dots.json'),JSON.stringify({n:N,hbs,star,year,k,frac,gd,ck,lx:L.map(p=>p[0]),ly:L.map(p=>p[1]),lc:L.map(p=>p[2]),pitch:lo}));
const gs=gd.filter(v=>v!==null);console.log({N,hbs,star,starGame:g[star],min:Math.min(...gs),max:Math.max(...gs),maxCell:Math.max(...ck)+1,maxYear:Math.max(...Object.values(seen))+1,pitch:lo});
console.log([1,40,75,110,150,200,300].map(i=>i+' '+JSON.stringify([g[i].d,g[i].h,g[i].hs,g[i].s2,g[i].a])).join('\n'));
