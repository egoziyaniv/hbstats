const puppeteer = require('../../node_modules/puppeteer-core');
const OUT = require('path').join(__dirname, '../remotion/public/shots/');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UAM = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const B = 'https://statsai.co.il';
const desk = [['home','/'],['standings','/standings'],['game','/games/cmqjqlbbp0065xjh3yyzmstrk'],['stats','/statistics'],['history','/history']];
const mob = [['m-home','/'],['m-game','/games/cmqjqlbbp0065xjh3yyzmstrk'],['m-standings','/standings']];
(async () => {
  const br = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const shoot = async (name, path, mobile) => {
    const pg = await br.newPage();
    await pg.setUserAgent(mobile ? UAM : UA);
    await pg.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { width: 1440, height: 900, deviceScaleFactor: 2 });
    const r = await pg.goto(B + path, { waitUntil: 'networkidle2', timeout: 60000 });
    await new Promise(r => setTimeout(r, 1500));
    // tall capture so the video can scroll through the page
    await pg.screenshot({ path: OUT + name + '.jpg', type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: mobile ? 390 : 1440, height: mobile ? 1900 : 2000 }, captureBeyondViewport: true });
    console.log(name, r.status());
    await pg.close();
  };
  for (const [n, p] of desk) await shoot(n, p, false);
  for (const [n, p] of mob) await shoot(n, p, true);
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });
