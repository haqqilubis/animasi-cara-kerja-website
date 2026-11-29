const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const SHOTS_DIR = path.join(__dirname, 'shots');
const SHEETS_DIR = path.join(SHOTS_DIR, 'sheets');
const CUES_PATH = path.join(__dirname, 'cuesheet.json');

function pad2(n) { return String(n).padStart(2, '0'); }
function fmtT(t) { return String(t.toFixed(1)).padStart(5, '0').replace('.', '_'); }

async function makeContactSheet(page, imgPaths, outPath, title) {
  const dataUrls = imgPaths.map(p => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64'));
  await page.setContent(`
    <html><body style="margin:0;background:#1F2A2E;font-family:sans-serif;color:#FAF5EA;padding:16px;">
      <h2 style="margin:0 0 12px 0;font-size:24px;">${title}</h2>
      <div id="grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;"></div>
    </body></html>
  `);
  await page.evaluate(({ urls, names }) => {
    const g = document.getElementById('grid');
    urls.forEach((u, i) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;border:2px solid #E4D6BA;background:#1F2A2E;';
      const img = document.createElement('img');
      img.src = u;
      img.style.cssText = 'width:100%;display:block;';
      const cap = document.createElement('div');
      cap.textContent = names[i];
      cap.style.cssText = 'padding:4px 8px;font-size:16px;font-weight:bold;background:#1F2A2E;color:#E3A92B;';
      wrap.appendChild(img);
      wrap.appendChild(cap);
      g.appendChild(wrap);
    });
  }, { urls: dataUrls, names: imgPaths.map(p => path.basename(p, '.png')) });
  await page.waitForTimeout(120);
  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.screenshot({ path: outPath, fullPage: true });
}

async function launchBrowser() {
  const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  try {
    return await chromium.launch({ headless: true, args });
  } catch (err) {
    const candidates = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
    ];
    for (const exe of candidates) {
      if (fs.existsSync(exe)) {
        return await chromium.launch({ executablePath: exe, headless: true, args });
      }
    }
    throw err;
  }
}

async function main() {
  const args = process.argv.slice(2);
  let filterScenes = null;
  const scIdx = args.indexOf('--scene');
  if (scIdx >= 0 && args[scIdx + 1]) filterScenes = [parseInt(args[scIdx + 1], 10)];
  const scsIdx = args.indexOf('--scenes');
  if (scsIdx >= 0 && args[scsIdx + 1]) filterScenes = args[scsIdx + 1].split(',').map(x => parseInt(x.trim(), 10));
  const sheetsOnly = args.includes('--sheets-only');
  const fast12 = args.includes('--fast12');

  if (!fs.existsSync(SHOTS_DIR)) fs.mkdirSync(SHOTS_DIR, { recursive: true });
  if (!fs.existsSync(SHEETS_DIR)) fs.mkdirSync(SHEETS_DIR, { recursive: true });
  const cues = JSON.parse(fs.readFileSync(CUES_PATH, 'utf8'));

  const browser = await launchBrowser();

  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();

  const consoleErrors = [];
  const failedRequests = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', err => consoleErrors.push(err.message));
  page.on('requestfailed', req => failedRequests.push({ url: req.url(), reason: req.failure()?.errorText }));

  const indexUrl = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/');

  if (!sheetsOnly) {
    await page.goto(indexUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof window.__renderAt === 'function');
    // Masuk Mode Rekam (H) agar kanvas 1920x1080 penuh tanpa control bar
    await page.keyboard.press('h');

    const tasks = [];
    if (fast12) {
      const targetScenes = filterScenes || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      for (const sc of targetScenes) {
        const scCues = cues.filter(c => c.adegan === sc);
        const startT = (sc - 1) * 30;
        // 12 frame merata: awal transisi/cue, tengah semua 6 cue, dan beberapa akhir cue (total 12 per adegan)
        const picks = [startT + 1.2, startT + 3.5, startT + 6.5, startT + 8.5, startT + 11.2, startT + 13.5, startT + 16.5, startT + 18.8, startT + 21.5, startT + 24.0, startT + 27.2, startT + 29.0];
        picks.forEach((sec, idx) => tasks.push({ scene: sc, t: +sec.toFixed(2) }));
      }
    } else {
      for (const cue of cues) {
        if (filterScenes && !filterScenes.includes(cue.adegan)) continue;
        const mid = (cue.t_mulai + cue.t_selesai) / 2;
        tasks.push({ scene: cue.adegan, t: +(cue.t_mulai + 0.5).toFixed(2) });
        tasks.push({ scene: cue.adegan, t: +mid.toFixed(2) });
        tasks.push({ scene: cue.adegan, t: +(cue.t_selesai - 0.5).toFixed(2) });
      }

      const boundaries = [30, 60, 90, 120, 150, 180, 210, 240, 270];
      for (const b of boundaries) {
        const scBefore = Math.round(b / 30);
        const scAfter = scBefore + 1;
        if (!filterScenes || filterScenes.includes(scBefore)) tasks.push({ scene: scBefore, t: +(b - 0.3).toFixed(2) });
        if (!filterScenes || filterScenes.includes(scAfter)) tasks.push({ scene: scAfter, t: +(b + 0.3).toFixed(2) });
      }
    }

    console.log(`Capturing ${tasks.length} frames (1920x1080 Rec Mode)...`);
    for (let i = 0; i < tasks.length; i++) {
      const tk = tasks[i];
      await page.evaluate((sec) => { window.__renderAt(sec); }, tk.t);
      const fname = `scene${pad2(tk.scene)}_t${fmtT(tk.t)}.png`;
      tk.fname = fname;
      await page.screenshot({ path: path.join(SHOTS_DIR, fname) });
    }

    // Bangun contact sheet 12 frame per adegan (G8)
    var capturedTasks = tasks;
  }

  const scenesToSheet = filterScenes || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const sheetPage = await context.newPage();
  for (const sc of scenesToSheet) {
    const startT = (sc - 1) * 30;
    const files = (!sheetsOnly && typeof capturedTasks !== 'undefined')
      ? capturedTasks.filter(tk => tk.scene === sc).map(tk => tk.fname)
      : fs.readdirSync(SHOTS_DIR).filter(f => f.startsWith(`scene${pad2(sc)}_t`) && f.endsWith('.png')).sort();
    // Pilih 12 frame merata sepanjang adegan
    const picked = [];
    if (files.length <= 12) {
      picked.push(...files);
    } else {
      for (let k = 0; k < 12; k++) {
        const idx = Math.round((k / 11) * (files.length - 1));
        picked.push(files[idx]);
      }
    }
    if (picked.length > 0) {
      await makeContactSheet(
        sheetPage,
        picked.map(f => path.join(SHOTS_DIR, f)),
        path.join(SHEETS_DIR, `scene${pad2(sc)}.png`),
        `Contact Sheet Adegan ${sc} (${startT}-${startT + 30}s)`
      );
      console.log(`Saved sheet: tools/shots/sheets/scene${pad2(sc)}.png (${picked.length} frames)`);
    }
  }

  console.log('Console errors:', consoleErrors.length, 'Failed requests:', failedRequests.length);
  if (consoleErrors.length) console.log(consoleErrors);
  await browser.close();
}

main().catch(err => { console.error(err); process.exit(1); });
