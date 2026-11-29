const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');
const CUES_PATH = path.join(__dirname, 'cuesheet.json');
const OUT_JSON = path.join(__dirname, 'audit_results.json');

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
  const runDeterminism = args.includes('--determinism');
  const mergeMode = args.includes('--merge');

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
  await page.goto(indexUrl, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.__renderAt === 'function');
  await page.keyboard.press('h');

  const scenesToAudit = filterScenes || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const sceneGates = {};

  /* Inject helper pixel & scene-graph auditor di browser */
  await page.evaluate(() => {
    window.__qaSampleCanvas = function () {
      const c = document.getElementById('glCanvas');
      const W = 96, H = 54;
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const ctx = off.getContext('2d');
      ctx.drawImage(c, 0, 0, W, H);
      return Array.from(ctx.getImageData(0, 0, W, H).data);
    };
  });

  for (const scNum of scenesToAudit) {
    const startT = (scNum - 1) * 30;

    // G3 & G4: Motion Budget (tiap jendela 5 detik) + Camera Motion (tiap 0.5 detik)
    const motionWindows = [];
    for (let w = 0; w < 6; w++) {
      const tA = startT + w * 5 + 1.0;
      const tB = startT + w * 5 + 1.5;
      const resA = await page.evaluate((t) => {
        window.__renderAt(t, { freezeCamera: false });
        const A = window.AnimApp;
        const sc = A.scenes3D[A.sceneAt(t)];
        sc.group.updateMatrixWorld(true);
        const mats = [];
        sc.group.traverse(n => {
          if (n.isMesh && !n.userData.isBackdrop && !n.userData.isAmbient) {
            mats.push(Array.from(n.matrixWorld.elements));
          }
        });
        return { px: window.__qaSampleCanvas(), mats };
      }, tA);

      const resB = await page.evaluate((t) => {
        window.__renderAt(t, { freezeCamera: true });
        const A = window.AnimApp;
        const sc = A.scenes3D[A.sceneAt(t)];
        sc.group.updateMatrixWorld(true);
        const mats = [];
        sc.group.traverse(n => {
          if (n.isMesh && !n.userData.isBackdrop && !n.userData.isAmbient) {
            mats.push(Array.from(n.matrixWorld.elements));
          }
        });
        return { px: window.__qaSampleCanvas(), mats };
      }, tB);

      // Hitung mean abs diff piksel dunia (area tengah y: 8..44)
      let diffSum = 0, diffCnt = 0;
      for (let y = 8; y < 44; y++) {
        for (let x = 2; x < 94; x++) {
          const idx = (y * 96 + x) * 4;
          diffSum += (Math.abs(resA.px[idx] - resB.px[idx]) + Math.abs(resA.px[idx + 1] - resB.px[idx + 1]) + Math.abs(resA.px[idx + 2] - resB.px[idx + 2])) / 3;
          diffCnt++;
        }
      }
      const meanDiff = diffSum / Math.max(1, diffCnt);
      let movedCount = 0;
      const len = Math.min(resA.mats.length, resB.mats.length);
      for (let m = 0; m < len; m++) {
        let maxD = 0;
        for (let k = 0; k < 16; k++) maxD = Math.max(maxD, Math.abs(resA.mats[m][k] - resB.mats[m][k]));
        if (maxD > 0.004) movedCount++;
      }
      motionWindows.push({ w: `${w * 5}-${(w + 1) * 5}s`, meanDiff: +meanDiff.toFixed(2), movedCount });
    }

    // G4: Kamera diam ratio across 30s (sample tiap 0.5s tanpa re-render penuh WebGL)
    const camStats = await page.evaluate((sT) => {
      const A = window.AnimApp, cam = A.engine.camera, THREE = window.THREE;
      const scObj = A.scenes3D[A.sceneAt(sT)];
      let prevPos = null, prevDir = null, staticSteps = 0, totalSteps = 0;
      const d = new THREE.Vector3();
      for (let lt = 0.25; lt <= 29.75; lt += 0.5) {
        if (scObj && scObj.shots) A.engine.applyCameraShots(lt, scObj.shots);
        cam.updateMatrixWorld(true);
        const pos = cam.position.clone();
        cam.getWorldDirection(d);
        const dir = d.clone();
        if (prevPos) {
          totalSteps++;
          if (pos.distanceTo(prevPos) < 0.002 && dir.distanceTo(prevDir) < 0.0008) staticSteps++;
        }
        prevPos = pos; prevDir = dir;
      }
      return { staticPct: +((staticSteps / Math.max(1, totalSteps)) * 100).toFixed(1) };
    }, startT);

    // G1 (anti-kotak-polos), G2 (anti-gumpalan), G5 (rig health), G7 (palette) pada 4 titik sampel
    const visualSamples = [startT + 4, startT + 12, startT + 20, startT + 27];
    const g1Violations = [];
    let g2MaxBlobPct = 0;
    const g5Issues = [];
    let g7MaxPureBlackPct = 0, g7MaxPureWhitePct = 0;

    for (const vt of visualSamples) {
      const vres = await page.evaluate((t) => {
        window.__renderAt(t);
        const A = window.AnimApp, THREE = window.THREE, cam = A.engine.camera;
        const sc = A.scenes3D[A.sceneAt(t)];
        sc.group.updateMatrixWorld(true);
        cam.updateMatrixWorld(true);

        // G1: periksa Box/Cylinder besar tanpa _isGraphic dan tanpa anak/saudara
        const plainBoxes = [];
        const tmpBox = new THREE.Box3();
        function boxScreenH(obj) {
          tmpBox.setFromObject(obj);
          if (tmpBox.isEmpty()) return 0;
          const pts = [
            new THREE.Vector3(tmpBox.min.x, tmpBox.min.y, tmpBox.min.z),
            new THREE.Vector3(tmpBox.max.x, tmpBox.max.y, tmpBox.max.z),
            new THREE.Vector3(tmpBox.min.x, tmpBox.max.y, tmpBox.min.z),
            new THREE.Vector3(tmpBox.max.x, tmpBox.min.y, tmpBox.max.z)
          ];
          let minY = Infinity, maxY = -Infinity;
          for (const p of pts) { p.project(cam); const sy = (-p.y * 0.5 + 0.5) * 1080; minY = Math.min(minY, sy); maxY = Math.max(maxY, sy); }
          return (maxY - minY) / 1080 * 100;
        }
        sc.group.traverse(n => {
          if (!n.visible) return;
          if (n.isMesh && !n.userData.isBackdrop && !n.userData.isAmbient && !n.userData.isScreenFace) {
            const gType = n.geometry && n.geometry.type;
            if (gType === 'BoxGeometry' || gType === 'CylinderGeometry') {
              const hPct = boxScreenH(n);
              const hasGraphic = !!(n.material && n.material.map && n.material.map._isGraphic);
              const sibCount = n.parent ? n.parent.children.length : 0;
              const isInComposite = n.parent !== sc.group && sibCount >= 3;
              if (hPct > 8.5 && !hasGraphic && !isInComposite) {
                plainBoxes.push({ type: gType, hPct: +hPct.toFixed(1), sibCount });
              }
            }
          }
        });

        // G5: periksa semua rig karakter dalam scene
        const rigIssues = [];
        const rigCandidates = [];
        ['raka', 'bambang', 'dina', 'agus', 'hacker'].forEach(k => { if (sc[k] && sc[k].root) rigCandidates.push({ name: k, rig: sc[k] }); });
        if (Array.isArray(sc.chars)) sc.chars.forEach((c, idx) => { if (c && c.root) rigCandidates.push({ name: 'char' + idx, rig: c }); });

        const wPosA = new THREE.Vector3(), wPosB = new THREE.Vector3(), tmpV = new THREE.Vector3();
        for (const rc of rigCandidates) {
          const rig = rc.rig;
          if (!rig.root.visible) continue;
          const s = rig.root.scale.x || 1;
          ['armL', 'armR'].forEach(armKey => {
            const arm = rig[armKey];
            if (!arm) return;
            arm.shoulder.getWorldPosition(wPosA);
            arm.elbow.getWorldPosition(wPosB);
            const d1 = wPosA.distanceTo(wPosB) / s;
            arm.hand.getWorldPosition(wPosA);
            const d2 = wPosB.distanceTo(wPosA) / s;
            if (Math.abs(d1 - arm.len1) > arm.len1 * 0.08 || Math.abs(d2 - arm.len2) > arm.len2 * 0.08) {
              rigIssues.push(`${rc.name}.${armKey} length distortion (${d1.toFixed(2)}, ${d2.toFixed(2)})`);
            }
          });
          // Periksa semua child mesh agar dalam bounding rig +-0.4
          rig.root.traverse(m => {
            if (m.isMesh) {
              m.getWorldPosition(tmpV);
              rig.root.worldToLocal(tmpV);
              if (Math.abs(tmpV.x) > 0.95 || tmpV.y < -0.2 || tmpV.y > 2.85 || Math.abs(tmpV.z) > 0.95) {
                rigIssues.push(`${rc.name} rogue mesh at local (${tmpV.x.toFixed(2)},${tmpV.y.toFixed(2)},${tmpV.z.toFixed(2)})`);
              }
            }
          });
        }

        // G2 & G7: sampel piksel canvas
        const px = window.__qaSampleCanvas();
        return { plainBoxes, rigIssues, px };
      }, vt);

      g1Violations.push(...vres.plainBoxes);
      g5Issues.push(...vres.rigIssues);

      // G7 & G2 analisis piksel
      const W = 96, H = 54, totalPx = W * H;
      let blackCnt = 0, whiteCnt = 0;
      const visited = new Uint8Array(totalPx);
      const px = vres.px;
      // Warna backdrop yang dikecualikan dari G2 flood-fill (kertas hangat #F3EAD8, #FAF5EA, lantai #E4D6BA)
      function isPaperBg(r, g, b) {
        return r > 195 && g > 180 && b > 150 && (r - b) < 55;
      }
      for (let i = 0; i < totalPx; i++) {
        const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
        if (r < 14 && g < 14 && b < 14) blackCnt++;
        if (r > 251 && g > 251 && b > 251) whiteCnt++;
      }
      g7MaxPureBlackPct = Math.max(g7MaxPureBlackPct, (blackCnt / totalPx) * 100);
      g7MaxPureWhitePct = Math.max(g7MaxPureWhitePct, (whiteCnt / totalPx) * 100);

      for (let sy = 4; sy < H - 8; sy++) {
        for (let sx = 0; sx < W; sx++) {
          const startIdx = sy * W + sx;
          if (visited[startIdx]) continue;
          const r0 = px[startIdx * 4], g0 = px[startIdx * 4 + 1], b0 = px[startIdx * 4 + 2];
          if (isPaperBg(r0, g0, b0)) { visited[startIdx] = 1; continue; }
          const q = [startIdx];
          visited[startIdx] = 1;
          let count = 0;
          while (q.length > 0) {
            const cur = q.pop();
            count++;
            const cx = cur % W, cy = (cur / W) | 0;
            const nbrs = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
            for (const [nx, ny] of nbrs) {
              if (nx < 0 || nx >= W || ny < 4 || ny >= H - 8) continue;
              const ni = ny * W + nx;
              if (visited[ni]) continue;
              const rn = px[ni * 4], gn = px[ni * 4 + 1], bn = px[ni * 4 + 2];
              if (Math.abs(rn - r0) <= 7 && Math.abs(gn - g0) <= 7 && Math.abs(bn - b0) <= 7) {
                visited[ni] = 1;
                q.push(ni);
              }
            }
          }
          g2MaxBlobPct = Math.max(g2MaxBlobPct, (count / totalPx) * 100);
        }
      }
    }

    const g1Pass = g1Violations.length === 0;
    const g2Pass = g2MaxBlobPct <= 18.0;
    const g3Pass = motionWindows.every(w => w.meanDiff > 0.25 && w.movedCount >= 3);
    const g4Pass = camStats.staticPct <= 30.0;
    const g5Pass = g5Issues.length === 0;
    const g7Pass = g7MaxPureBlackPct <= 5.0 && g7MaxPureWhitePct <= 5.0;

    sceneGates[scNum] = {
      G1_antiKotakPolos: { pass: g1Pass, violations: g1Violations.slice(0, 5) },
      G2_antiGumpalan: { pass: g2Pass, maxBlobPct: +g2MaxBlobPct.toFixed(1) },
      G3_gerak: { pass: g3Pass, windows: motionWindows },
      G4_kamera: { pass: g4Pass, staticPct: camStats.staticPct },
      G5_rig: { pass: g5Pass, issues: g5Issues.slice(0, 5) },
      G7_warna: { pass: g7Pass, blackPct: +g7MaxPureBlackPct.toFixed(1), whitePct: +g7MaxPureWhitePct.toFixed(1) }
    };
  }

  // Cue-level audit (visibilitas, teks G6 >=28px & viewport/overlap, HUD, kebocoran)
  const results = [];
  for (const cue of cues) {
    if (filterScenes && !filterScenes.includes(cue.adegan)) continue;
    const mid = (cue.t_mulai + cue.t_selesai) / 2;
    const samples = [
      { tag: 'start+0.5', t: +(cue.t_mulai + 0.5).toFixed(2) },
      { tag: 'mid', t: +mid.toFixed(2) },
      { tag: 'end-0.5', t: +(cue.t_selesai - 0.5).toFixed(2) }
    ];

    const sampleReports = [];
    for (const smp of samples) {
      const rep = await page.evaluate(({ sec, cueObj }) => {
        window.__renderAt(sec);
        const A = window.AnimApp, THREE = window.THREE;
        const scIdx = A.sceneAt(sec);

        const stage = document.getElementById('stage');
        const stRect = stage.getBoundingClientRect();
        const scale = stRect.width / 1920 || 1;
        function toStageRect(el) {
          const r = el.getBoundingClientRect();
          return {
            left: (r.left - stRect.left) / scale,
            right: (r.right - stRect.left) / scale,
            top: (r.top - stRect.top) / scale,
            bottom: (r.bottom - stRect.top) / scale
          };
        }
        function overlap(a, b) {
          return !(a.right <= b.left + 2 || a.left >= b.right - 2 || a.bottom <= b.top + 2 || a.top >= b.bottom - 2);
        }

        const uiBoxes = [];
        const textIssues = [];

        const labelEls = Array.from(document.querySelectorAll('.stage-label'))
          .filter(el => el.style.display !== 'none' && parseFloat(el.style.opacity || '1') > 0.05);
        for (const el of labelEls) {
          const cs = getComputedStyle(el);
          const fsPx = parseFloat(cs.fontSize || '0');
          const m = (el.style.transform || '').match(/scale\(([^)]+)\)/);
          const scVal = m ? parseFloat(m[1]) : 1;
          if (fsPx * scVal < 27.5) textIssues.push(`Label "${el.textContent}" ukuran ${(fsPx * scVal).toFixed(1)}px < 28px`);
          uiBoxes.push({ name: el.textContent.trim(), rect: toStageRect(el) });
        }

        const subWrap = document.getElementById('subtitle');
        if (subWrap && subWrap.style.display !== 'none') {
          const fsSub = parseFloat(getComputedStyle(subWrap).fontSize || '0');
          if (fsSub < 28) textIssues.push(`Subtitle font ${fsSub}px < 28px`);
          uiBoxes.push({ name: 'SUBTITLE', rect: toStageRect(subWrap) });
        }

        const hudEl = document.getElementById('journeyHud');
        const hudHidden = hudEl.classList.contains('hidden') || parseFloat(hudEl.style.opacity || '1') < 0.05;
        if (!hudHidden) uiBoxes.push({ name: 'HUD', rect: toStageRect(hudEl) });

        const kwEl = document.getElementById('keywordCard');
        if (parseFloat(kwEl.style.opacity || '0') > 0.08) {
          uiBoxes.push({ name: 'KEYWORD_CARD', rect: toStageRect(kwEl) });
        }

        for (let i = 0; i < uiBoxes.length; i++) {
          const r = uiBoxes[i].rect;
          if (r.left < 0 || r.right > 1920 || r.top < 0 || r.bottom > 1080) {
            textIssues.push(`${uiBoxes[i].name} keluar viewport (${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)})`);
          }
          for (let j = i + 1; j < uiBoxes.length; j++) {
            if (overlap(r, uiBoxes[j].rect)) {
              textIssues.push(`${uiBoxes[i].name} menimpa ${uiBoxes[j].name}`);
            }
          }
        }

        const visibleScenes = [];
        A.scenes3D.forEach((s, idx) => { if (s && s.group && s.group.visible) visibleScenes.push(idx + 1); });

        return {
          t: sec,
          scIdx: scIdx + 1,
          textIssues,
          subMatch: (document.getElementById('subText')?.textContent || '').trim() === cueObj.teks_subtitle.trim(),
          sceneLeak: visibleScenes.length !== 1 || visibleScenes[0] !== cueObj.adegan
        };
      }, { sec: smp.t, cueObj: cue });

      sampleReports.push(rep);
    }

    const allTextIssues = Array.from(new Set(sampleReports.flatMap(s => s.textIssues)));
    const leak = sampleReports.some(s => s.sceneLeak);
    const subOk = sampleReports.every(s => s.subMatch);
    const g6Pass = allTextIssues.length === 0;
    const passed = g6Pass && !leak && subOk;

    results.push({
      id: cue.id,
      adegan: cue.adegan,
      t: `${cue.t_mulai}-${cue.t_selesai}`,
      teks: cue.teks_subtitle.replace(/\n/g, ' '),
      passed,
      G6_teks: g6Pass,
      textIssues: allTextIssues,
      leak,
      subOk
    });
  }

  // G9: Determinisme 20 titik acak + benchmark fps
  let g9Result = null;
  if (runDeterminism) {
    const testTimes = [2.3, 14.7, 28.4, 34.1, 52.8, 63.5, 76.2, 88.9, 95.4, 112.6, 126.1, 141.3, 157.8, 174.2, 188.5, 203.9, 219.4, 234.7, 256.2, 289.1];
    const orderA = [...testTimes];
    const orderB = [...testTimes].reverse();
    const diffs = [];
    const mapA = {};
    for (const t of orderA) {
      mapA[t] = await page.evaluate((sec) => { window.__renderAt(sec); return window.__qaSampleCanvas().slice(0, 600); }, t);
    }
    for (const t of orderB) {
      const pxB = await page.evaluate((sec) => { window.__renderAt(sec); return window.__qaSampleCanvas().slice(0, 600); }, t);
      let maxD = 0;
      for (let i = 0; i < pxB.length; i++) maxD = Math.max(maxD, Math.abs(pxB[i] - mapA[t][i]));
      if (maxD > 0) diffs.push({ t, maxD });
    }
    const bench = await page.evaluate(() => {
      const t0 = performance.now();
      for (let f = 0; f < 60; f++) window.__renderAt((f * 5) % 299);
      const dt = performance.now() - t0;
      const sfxOk = window.AnimApp && window.AnimApp.audio && window.AnimApp.audio.getCues().length >= 80;
      return { avgMsPerFrame: +(dt / 60).toFixed(2), estFps: +(1000 / (dt / 60)).toFixed(1), sfxCues: window.AnimApp.audio.getCues().length, sfxOk };
    });
    g9Result = { pass: diffs.length === 0 && consoleErrors.length === 0 && failedRequests.length === 0, nonDeterministic: diffs, bench };
  }

  let finalOut = { consoleErrors, failedRequests, sceneGates, g9Result, results };
  if (mergeMode && fs.existsSync(OUT_JSON)) {
    const prev = JSON.parse(fs.readFileSync(OUT_JSON, 'utf8'));
    finalOut.consoleErrors = Array.from(new Set([...(prev.consoleErrors || []), ...consoleErrors]));
    finalOut.failedRequests = [...(prev.failedRequests || []), ...failedRequests];
    finalOut.sceneGates = { ...(prev.sceneGates || {}), ...sceneGates };
    finalOut.g9Result = g9Result || prev.g9Result;
    const byId = new Map();
    (prev.results || []).forEach(r => byId.set(r.id, r));
    results.forEach(r => byId.set(r.id, r));
    finalOut.results = Array.from(byId.values()).sort((a, b) => a.id - b.id);
  }
  fs.writeFileSync(OUT_JSON, JSON.stringify(finalOut, null, 2));

  console.log('=== RINGKASAN GATE PER ADEGAN ===');
  for (const sc of scenesToAudit) {
    const g = sceneGates[sc];
    console.log(`Adegan ${sc}: G1=${g.G1_antiKotakPolos.pass} G2=${g.G2_antiGumpalan.pass}(${g.G2_antiGumpalan.maxBlobPct}%) G3=${g.G3_gerak.pass} G4=${g.G4_kamera.pass}(stat=${g.G4_kamera.staticPct}%) G5=${g.G5_rig.pass} G7=${g.G7_warna.pass}(b=${g.G7_warna.blackPct}%)`);
    if (!g.G1_antiKotakPolos.pass) console.log('  G1:', g.G1_antiKotakPolos.violations);
    if (!g.G3_gerak.pass) console.log('  G3:', g.G3_gerak.windows);
    if (!g.G5_rig.pass) console.log('  G5:', g.G5_rig.issues);
  }
  const failedCues = results.filter(r => !r.passed);
  console.log(`Cue G6/Leak/Sub: ${results.length - failedCues.length}/${results.length} LULUS.`);
  for (const f of failedCues) console.log(`  [FAIL] Sc${f.adegan} ${f.t}: ${f.textIssues.join('; ')}`);
  if (g9Result) console.log('G9:', JSON.stringify(g9Result));

  await browser.close();
}

main().catch(err => { console.error(err); process.exit(1); });
