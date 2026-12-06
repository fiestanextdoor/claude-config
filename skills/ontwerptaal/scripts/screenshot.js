// Screenshots of a built page at phone and desktop width, for step 8 of the ontwerptaal skill.
// Usage: node screenshot.js <file-or-url> [out-dir]
// Writes desktop-top.png, desktop-full.png, mobile-top.png and mobile-full.png into out-dir (default: ./screenshots),
// and prints per width the measurements the afwerking check needs: body and h1 size, number of text sizes, families,
// weights, radii, button styles, section paddings, elements above the fold, media share of the first screen, word count.
const path = require('path');
const fs = require('fs');
const os = require('os');

let chromium;
for (const base of [process.cwd(), path.join(os.homedir(), '.claude/tools/playwright')]) {
  try {
    ({ chromium } = require(require.resolve('playwright', { paths: [base] })));
    break;
  } catch (err) {
    // try the next location
  }
}
if (!chromium) {
  console.error('Playwright not found. Install it in ~/.claude/tools/playwright (npm install playwright && npx playwright install chromium), or check the page in a browser instead.');
  process.exit(1);
}

const target = process.argv[2];
if (!target) {
  console.error('Usage: node screenshot.js <file-or-url> [out-dir]');
  process.exit(1);
}
const url = /^https?:\/\//.test(target) ? target : 'file://' + path.resolve(target);
const outDir = path.resolve(process.argv[3] || 'screenshots');

const SIZES = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  for (const size of SIZES) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height } });
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(outDir, `${size.name}-top.png`) });
    // scroll through the page so scroll-triggered reveals have fired before the full-page shot
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 500) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(100);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, `${size.name}-full.png`), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    console.log(`${size.name}: ${height}px high${overflow ? ', WIDER THAN THE SCREEN (horizontal scroll)' : ''}`);
    // measurements for the afwerking check (afwerking.md, part 3)
    const m = await page.evaluate(() => {
      const vis = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0';
      };
      const px = (v) => Math.round(parseFloat(v) || 0);
      const sizes = new Set(), families = new Set(), weights = new Set(), radii = new Set();
      const textEls = [...document.querySelectorAll('body *')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      for (const el of textEls) {
        const s = getComputedStyle(el);
        sizes.add(px(s.fontSize));
        families.add(s.fontFamily.split(',')[0].replace(/["']/g, '').trim());
        weights.add(s.fontWeight);
      }
      const body = px(getComputedStyle(document.body).fontSize);
      const h1 = document.querySelector('h1');
      const h1Size = h1 ? px(getComputedStyle(h1).fontSize) : 0;
      const buttons = [...document.querySelectorAll('a,button')].filter((el) => vis(el) && (el.tagName === 'BUTTON' || /btn|button|cta/i.test(el.className)));
      const buttonStyles = new Set();
      for (const b of buttons) {
        const s = getComputedStyle(b);
        radii.add(px(s.borderRadius));
        buttonStyles.add([s.backgroundColor, s.borderRadius, px(s.height)].join('|'));
      }
      const sections = [...document.querySelectorAll('section, main > div, body > div')].filter(vis);
      const paddings = sections.map((el) => { const s = getComputedStyle(el); return `${px(s.paddingTop)}/${px(s.paddingBottom)}`; });
      const fold = window.innerHeight;
      const above = (el) => { const r = el.getBoundingClientRect(); return r.top < fold && r.bottom > 0; };
      const blocks = [...document.querySelectorAll('h1,h2,h3,p,li,img,svg,picture,video,table,figure,blockquote,form,a,button,dl')]
        .filter((el) => vis(el) && above(el))
        .filter((el) => !['A', 'BUTTON'].includes(el.tagName) || /btn|button|cta/i.test(el.className) || el.tagName === 'BUTTON');
      const nested = new Set();
      for (const el of blocks) for (const other of blocks) if (el !== other && other.contains(el)) nested.add(el);
      const firstScreen = blocks.filter((el) => !nested.has(el));
      const nav = document.querySelector('nav, header');
      let media = 0;
      for (const el of [...document.querySelectorAll('img,picture,video,svg,canvas')].filter((el) => vis(el) && above(el))) {
        const r = el.getBoundingClientRect();
        media += Math.max(0, Math.min(r.bottom, fold) - Math.max(r.top, 0)) * Math.min(r.width, window.innerWidth);
      }
      const h1Words = h1 ? h1.textContent.trim().split(/\s+/).length : 0;
      return {
        body, h1Size, ratio: h1Size && body ? +(h1Size / body).toFixed(2) : 0, h1Words,
        sizes: [...sizes].sort((a, b) => a - b), families: [...families], weights: [...weights],
        radii: [...radii], buttonStyles: buttonStyles.size, sectionPaddings: paddings,
        firstScreenElements: firstScreen.length + (nav ? 1 : 0),
        mediaShareOfFirstScreen: +(media / (window.innerWidth * fold)).toFixed(2),
        words: document.body.innerText.trim().split(/\s+/).length,
      };
    });
    console.log(`${size.name} measurement: body ${m.body}px, h1 ${m.h1Size}px (${m.ratio}x, ${m.h1Words} words); ${m.sizes.length} text sizes [${m.sizes.join(', ')}]; families [${m.families.join(', ')}]; weights [${m.weights.join(', ')}]; radii [${m.radii.join(', ')}]; ${m.buttonStyles} button style(s); section padding top/bottom [${m.sectionPaddings.join(' ')}]; ${m.firstScreenElements} elements above the fold (nav counted as one); media covers ${Math.round(m.mediaShareOfFirstScreen * 100)}% of the first screen; ${m.words} words on the page`);
    await page.close();
  }
  await browser.close();
  console.log('saved in ' + outDir);
})();
