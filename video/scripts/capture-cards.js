// Real product close-ups: single cards from statsai.co.il at 3x.
const P=require('../../node_modules/puppeteer-core'),path=require('path');const OUT=path.join(__dirname,'../remotion/public/cards/');
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const G='/games/cmqjqlbbp0065xjh3yyzmstrk',O='/games/cmvw609fr012713py0vgk40fx',w=ms=>new Promise(r=>setTimeout(r,ms));
const J=[[O,null,[['old-hero','@hero'],['old-goals','אירועים מרכזיים']]],[G,null,[['hero','@hero'],['analysis','ניתוח'],['h2h','היסטוריית עימותים'],['goals','אירועים מרכזיים']]],
 [G,'הרכבים',[['lineup','הרכבים ועמדות']]],[G,'סטטיסטיקה',[['compare','השוואת קבוצות'],['ratings','דירוגי שחקנים']]],['/standings',null,[['table','טבלת דירוג']]],['/',null,[['mini-table','טבלת ליגת העל'],['scorers','מלכי השערים']],430],['/games/cmqjqlbdp006hxjh3t7kcjnda','הרכבים',[['pitch','@pitch']],430],['/',null,[['club','מרכז המועדון'],['trend','@מגמת נקודות']]]];
// One browser per page: Chrome throttles background tabs.
(async()=>{await Promise.all(J.map(async([u,tab,items,vw])=>{const br=await P.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',protocolTimeout:60000});const g=await br.newPage();await g.setUserAgent(UA);await g.setViewport({width:vw||(u==='/standings'?1300:760),height:1000,deviceScaleFactor:vw?7:3});await g.goto('https://statsai.co.il'+u,{waitUntil:'load',timeout:45000});
 await w(2500);if(tab){await g.evaluate(t=>[...document.querySelectorAll('button,a,[role=tab]')].find(x=>x.innerText.trim()===t)?.click(),tab);await w(1500)}
 await g.addStyleTag({content:'.fixed,header,nav.sticky,.sticky{display:none!important}html,body{overflow-x:hidden!important}::-webkit-scrollbar{display:none}*{animation:none!important}'});
 for(const [n,h] of items){const el=await g.evaluateHandle(h=>{const rad=e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>=12;
   if(h==='@hero')return [...document.querySelectorAll('main *')].find(e=>getComputedStyle(e).backgroundImage.includes('gradient')&&e.offsetHeight>200);
   if(h==='@pitch')return [...document.querySelectorAll('div')].filter(e=>{const s=getComputedStyle(e);return e.offsetWidth>250&&e.offsetHeight>200&&e.querySelectorAll('img').length>=6&&/rgb\((\d+), (1[2-9]\d), /.test(s.backgroundColor+s.backgroundImage)})[1]; // away side
   const t=h.replace('@','');let e=[...document.querySelectorAll('h1,h2,h3,h4,div,p,span')].filter(x=>x.children.length<3&&(h[0]==='@'?x.innerText?.trim().startsWith(t):x.innerText?.trim()===t)).pop();
   while(e&&!(rad(e)&&e.offsetWidth>300&&e.offsetHeight>150))e=e.parentElement;return e},h);
  const e=el.asElement();if(!e){console.log('MISSING',n);continue}const b=await e.boundingBox();await e.screenshot({path:OUT+n+'.png'});console.log(n,Math.round(b.width),Math.round(b.height))}
await br.close()}))})().catch(e=>{console.error(e);process.exit(1)})
