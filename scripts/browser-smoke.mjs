#!/usr/bin/env node
/**
 * Wilderfolk browser smoke: drives the built game in a real browser through boot → intro → settle →
 * live valley, gating on painted ground, a ticking simulation and a quiet console. See `--help`.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import path from 'node:path';

/* ========================= CLI ========================= */

const args = parseArgs(process.argv.slice(2));

function parseArgs(argv) {
  const parsed = {
    url: null,
    out: 'tmp/shots',
    headful: false,
    channel: 'chrome',
    viewport: { width: 900, height: 600 },
    baseline: null,
    maxDiff: 0.02,
    timeoutMs: 45000,
    portraitRegression: false,
    districtRegression: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url') parsed.url = argv[++i];
    else if (arg === '--out') parsed.out = argv[++i];
    else if (arg === '--headful') parsed.headful = true;
    else if (arg === '--portrait-regression') parsed.portraitRegression = true;
    else if (arg === '--district-regression') parsed.districtRegression = true;
    else if (arg === '--channel') parsed.channel = argv[++i];
    else if (arg === '--baseline') parsed.baseline = argv[++i];
    else if (arg === '--max-diff') parsed.maxDiff = Number(argv[++i]);
    else if (arg === '--viewport') {
      const [w, h] = String(argv[++i]).split('x').map(Number);
      if (w > 0 && h > 0) parsed.viewport = { width: w, height: h };
    } else if (arg === '--help' || arg === '-h') {
      console.log('usage: node scripts/browser-smoke.mjs [--url URL] [--out DIR] [--headful] [--channel NAME] [--baseline PNG] [--max-diff R] [--viewport WxH] [--portrait-regression] [--district-regression]');
      process.exit(0);
    } else {
      console.error(`unknown argument: ${arg}`);
      process.exit(2);
    }
  }
  return parsed;
}

/**
 * Render gates: wide margins that catch "the ground never painted" — a black canvas, a void, a frozen
 * frame — not freeze the art direction. Far zoom counts non-void pixels, not brightness.
 */
const GATES = {
  minDistinctColors: 4000,
  minMeanLuma: 45,
  maxDarkRatio: 0.3,
  minNonVoidRatioAtFarZoom: 0.15,
};

/* ========================= REPORT ========================= */

const report = {
  startedAt: new Date().toISOString(),
  url: null,
  viewport: args.viewport,
  browser: null,
  checks: {},
  failures: [],
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  badResponses: [],
  screenshots: [],
};

function record(name, ok, detail) {
  report.checks[name] = { ok, detail };
  if (!ok) report.failures.push(`${name}: ${detail}`);
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`);
  return ok;
}

/* ========================= SERVER ========================= */

const PORT = 4320;
let serverProcess = null;

async function httpOk(url) {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

/** Serve `dist/` unless a URL was supplied. `vite preview` is the shipped artifact, not the dev server. */
async function ensureServer(url) {
  if (args.url) return url;
  serverProcess = spawn('npx', ['vite', ...(args.portraitRegression ? [] : ['preview']), '--port', String(PORT), '--strictPort'], {
    cwd: process.cwd(),
    shell: true,
    stdio: 'ignore',
  });
  const target = url ?? `http://127.0.0.1:${PORT}/`;
  for (let i = 0; i < 60; i++) {
    if (await httpOk(target)) return target;
    await sleep(500);
  }
  throw new Error(`preview server never answered on ${target}`);
}

function stopServer() {
  if (!serverProcess) return;
  spawn('taskkill', ['/pid', String(serverProcess.pid), '/t', '/f'], { shell: true, stdio: 'ignore' });
  serverProcess.kill();
  serverProcess = null;
}

/* ========================= PAGE HELPERS ========================= */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Click the first enabled button whose text matches; the intro's call-to-action is in the DOM before it
 * can be used. Returns what it clicked, or the buttons it saw, so a failure names the screen's state.
 */
async function clickEnabledButton(page, pattern) {
  return page.evaluate((source) => {
    const wanted = new RegExp(source, 'i');
    const buttons = [...document.querySelectorAll('button')];
    const match = buttons.find((b) => wanted.test((b.textContent || '').trim()) && !b.disabled);
    if (!match) {
      return { clicked: false, seen: buttons.map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 14) };
    }
    const label = (match.textContent || '').replace(/\s+/g, ' ').trim();
    match.click();
    return { clicked: true, label };
  }, pattern.source);
}

/** Wait until the page body contains a string, or give up. */
async function waitForBodyText(page, text, timeoutMs) {
  try {
    await page.waitForFunction(
      (needle) => (document.body.textContent || '').includes(needle),
      text,
      { timeout: timeoutMs, polling: 250 },
    );
    return true;
  } catch {
    return false;
  }
}

/** The gameplay HUD's landmark: the header clock the player reads, plus the zoom control beside it. */
async function gameplayReady(page) {
  return page.evaluate(() => {
    const header = document.querySelector('header');
    const headerText = header ? (header.textContent || '') : '';
    return /\d{1,2}:\d{2}/.test(headerText) && !!document.getElementById('camera-zoom-preset');
  });
}

async function screenshot(page, name, outDir) {
  const file = path.join(outDir, `${name}.png`);
  // A screenshot on a page with a live animation loop can starve `Page.captureScreenshot`; give it room
  // and one retry rather than failing the run on a timing hiccup.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await page.screenshot({ path: file, timeout: 60000 });
      report.screenshots.push(file);
      return file;
    } catch (error) {
      if (attempt === 1) throw error;
      await sleep(1000);
    }
  }
  return file;
}

/**
 * `Resume simulation` means the world is paused. Resume with Space — the reliable path — and re-read the
 * label; the guided first-spring overlay pauses the world on purpose, so liveness must resume first.
 */
async function resumeIfPaused(page) {
  const label = () => page.evaluate(() => (document.querySelector('[aria-label="Resume simulation"]') ? 'paused' : 'running'));
  const before = await label();
  if (before === 'running') return { wasPaused: false, resumed: false };
  await page.keyboard.press('Space');
  await sleep(1000);
  let after = await label();
  if (after === 'paused') {
    await page.evaluate(() => document.querySelector('[aria-label="Resume simulation"]')?.click());
    await sleep(500);
    after = await label();
  }
  return { wasPaused: true, resumed: after === 'running', labelAfter: after };
}

/**
 * Sample the largest canvas: how many distinct colours it holds, how bright it is, and how much of it is
 * void. This is the only check that can see "the game is up but the valley never painted".
 */
async function sampleCanvas(page) {
  return page.evaluate(() => {
    const canvases = [...document.querySelectorAll('canvas')];
    if (!canvases.length) return null;
    const map = canvases.reduce((best, c) => (c.width * c.height > best.width * best.height ? c : best));
    const ctx = map.getContext('2d');
    if (!ctx) return null;
    const { width, height } = map;
    const data = ctx.getImageData(0, 0, width, height).data;
    const colors = new Set();
    let lumaSum = 0;
    let samples = 0;
    let dark = 0;
    for (let y = 0; y < height; y += 4) {
      for (let x = 0; x < width; x += 4) {
        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        colors.add((r << 16) | (g << 8) | b);
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        lumaSum += luma;
        samples++;
        if (luma < 20) dark++;
      }
    }
    return {
      canvas: `${width}x${height}`,
      samples,
      distinctColors: colors.size,
      meanLuma: Number((lumaSum / samples).toFixed(1)),
      darkRatio: Number((dark / samples).toFixed(3)),
      nonVoidRatio: Number((1 - dark / samples).toFixed(3)),
    };
  });
}

/* ========================= PNG (baseline diff) ========================= */

/** Decode a non-interlaced 8-bit PNG (colour type 2 or 6) — enough for our own screenshots. */
function decodePng(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const body = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8) throw new Error(`unsupported bit depth ${body[8]}`);
      channels = body[9] === 6 ? 4 : body[9] === 2 ? 3 : 0;
      if (!channels) throw new Error(`unsupported colour type ${body[9]}`);
      if (body[12] !== 0) throw new Error('interlaced PNGs are not supported');
    } else if (type === 'IDAT') {
      idat.push(body);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? out[y * stride + x - channels] : 0;
      const up = y > 0 ? out[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? out[(y - 1) * stride + x - channels] : 0;
      let value = line[x];
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        value += pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      out[y * stride + x] = value & 0xff;
    }
  }
  return { width, height, channels, data: out };
}

/** Fraction of sampled pixels differing by more than `tolerance` between two PNGs of the same size. */
function pngDiffRatio(a, b, tolerance) {
  if (a.width !== b.width || a.height !== b.height) return 1;
  let differing = 0;
  let samples = 0;
  for (let y = 0; y < a.height; y += 4) {
    for (let x = 0; x < a.width; x += 4) {
      const ia = (y * a.width + x) * a.channels;
      const ib = (y * b.width + x) * b.channels;
      const delta = Math.max(
        Math.abs(a.data[ia] - b.data[ib]),
        Math.abs(a.data[ia + 1] - b.data[ib + 1]),
        Math.abs(a.data[ia + 2] - b.data[ib + 2]),
      );
      if (delta > tolerance) differing++;
      samples++;
    }
  }
  return samples ? differing / samples : 0;
}

/* ========================= MAIN ========================= */

let browser = null;

async function main() {
  const outDir = path.resolve(args.out);
  mkdirSync(outDir, { recursive: true });

  let chromium;
  try {
    ({ chromium } = await import('playwright-core'));
  } catch {
    console.error('playwright-core is not installed. Run: npm i -D playwright-core');
    process.exit(2);
  }

  const url = await ensureServer(args.url);
  report.url = url;

  browser = await chromium.launch({ channel: args.channel, headless: !args.headful });
  report.browser = { channel: args.channel, headless: !args.headful, version: browser.version() };
  const page = await browser.newPage({ viewport: args.viewport });

  // Runs in the same Chromium harness as the shipped-game smoke, against Vite's source server.
  // It mounts the real CitizenOverviewScreen so React delivers same-tick world updates.
  if (args.portraitRegression) {
    page.on('pageerror', (error) => report.pageErrors.push(error.message.slice(0, 300)));
    await page.goto(new URL('tests/browser/portrait.html', url).href, {
      waitUntil: 'domcontentloaded',
      timeout: args.timeoutMs,
    });
    const evidence = await page.evaluate(async () => {
      const { runVillagePortraitUI } = await import('/tests/browser/villagePortraitUI.tsx');
      return runVillagePortraitUI();
    });
    report.portraitUI = evidence;
    record('portraitUI', report.pageErrors.length === 0, JSON.stringify(evidence));
    if (report.pageErrors.length) record('pageErrors', false, report.pageErrors[0]);
    return;
  }

  // Frame-time recorder, installed before the valley exists: a slow environment must not be mistaken
  // for a frozen game.
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: args.timeoutMs });
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      window.__frames.push(Number((now - last).toFixed(0)));
      if (window.__frames.length > 40) window.__frames.shift();
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // The browser's own complaints. `Media net::ERR_ABORTED` is what an audio element produces when the
  // page is torn down mid-load, so it is reported but not counted as a failure.
  page.on('console', (message) => {
    if (message.type() === 'error') report.consoleErrors.push(message.text().slice(0, 300));
  });
  page.on('pageerror', (error) => report.pageErrors.push(error.message.slice(0, 300)));
  page.on('requestfailed', (request) => {
    const failure = `${request.url().slice(-80)} — ${request.failure()?.errorText ?? 'unknown'}`;
    if (/net::ERR_ABORTED/.test(failure) && request.resourceType() === 'media') return;
    report.failedRequests.push(failure);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) report.badResponses.push(`${response.status()} ${response.url().slice(-80)}`);
  });

  // 1. Boot.
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: args.timeoutMs });
  const canvas = await page.waitForSelector('canvas', { timeout: args.timeoutMs }).catch(() => null);
  record('boot', !!canvas, canvas ? 'canvas present' : 'no canvas after load');
  if (!canvas) return;
  await sleep(1500);
  await screenshot(page, 'intro', outDir);
  report.renderer = await page.evaluate(() => {
    const canvases = [...document.querySelectorAll('canvas')];
    const probe = document.createElement('canvas').getContext('webgl2')
      ? 'webgl2' : document.createElement('canvas').getContext('2d') ? '2d' : 'none';
    return { canvases: canvases.map((c) => `${c.width}x${c.height}`), probe };
  });

  // 2. Intro → settlement screen. The CTA is revealed by the intro timeline, so wait for an *enabled* one.
  let introClick = { clicked: false, label: null };
  for (let attempt = 0; attempt < 30 && !introClick.clicked; attempt++) {
    introClick = await clickEnabledButton(page, /skip intro|choose your land/);
    if (!introClick.clicked) await sleep(1000);
  }
  record('intro', introClick.clicked, introClick.clicked ? `clicked "${introClick.label}"` : `no enabled intro control; saw ${JSON.stringify(introClick.seen)}`);
  if (!introClick.clicked) return;

  const setupReached = await waitForBodyText(page, 'Settle the valley', args.timeoutMs);
  await screenshot(page, 'map-setup', outDir);
  record('mapSetup', setupReached, setupReached ? 'settlement screen reached' : 'settlement screen never appeared');
  if (!setupReached) return;

  // 3. Settle. A save in the browser arms a confirmation first (`MapSetupScreen.requestStart`), so the
  // second click is part of the real flow rather than a failure.
  let settle = await clickEnabledButton(page, /settle the valley/);
  if (!settle.clicked) {
    record('settle', false, `no enabled "Settle the valley"; saw ${JSON.stringify(settle.seen)}`);
    return;
  }
  let ready = await waitForGameplay(page, 15000);
  if (!ready) {
    const confirm = await clickEnabledButton(page, /start anyway|yes, start|confirm/);
    if (confirm.clicked) {
      report.settleConfirmation = confirm.label;
      ready = await waitForGameplay(page, args.timeoutMs);
    }
  }
  record('settle', ready, ready ? 'gameplay HUD live' : 'HUD never appeared after settling');
  await screenshot(page, 'valley-frozen', outDir);
  if (!ready) return;

  // The guided first-spring card freezes the sim on purpose, and it may not be up yet, so wait for the
  // card, then settle the run state with retries.
  let tutorial = { clicked: false, label: null };
  for (let attempt = 0; attempt < 10 && !tutorial.clicked; attempt++) {
    tutorial = await clickEnabledButton(page, /^(got it|skip)( →)?$/);
    if (!tutorial.clicked) await sleep(1000);
  }
  report.tutorial = { present: tutorial.clicked, label: tutorial.label ?? null };
  if (args.districtRegression) {
    await page.getByRole('button', { name: 'Open people window', exact: true }).click();
    await page.getByRole('button', { name: 'District map ↗' }).click();
    const dialog = page.getByRole('dialog', { name: 'Districts' });
    await dialog.getByRole('textbox', { name: 'District name' }).fill('Pioneer quarter');
    await dialog.getByRole('combobox', { name: 'District kind' }).selectOption('residential');
    await dialog.getByRole('button', { name: 'Preview boundary' }).click();
    await dialog.getByRole('region', { name: 'Boundary preview' }).waitFor();
    await dialog.getByRole('button', { name: 'Create district' }).click();
    await dialog.getByRole('region', { name: 'District inspector' }).waitFor({ state: 'visible' });
    await dialog.getByRole('button', { name: 'Pioneer quarter · residential' }).waitFor();
    await dialog.getByRole('button', { name: 'Check assigned routes' }).click();
    await dialog.getByRole('region', { name: 'Assigned route audit' }).waitFor();
    await dialog.getByText('Neighbourhood character · completed buildings').waitFor();
    await dialog.getByRole('textbox', { name: 'District name' }).fill('Garden quarter');
    await dialog.getByRole('button', { name: 'Save district' }).click();
    await dialog.getByRole('button', { name: 'Garden quarter · residential' }).waitFor();
    await screenshot(page, 'district-inspector', outDir);
    await dialog.getByRole('button', { name: 'Close Districts' }).click();
    await page.getByRole('button', { name: 'Open people window', exact: true }).click();
    await page.getByRole('button', { name: 'District map ↗' }).click();
    await dialog.getByRole('button', { name: 'Garden quarter · residential' }).click();
    await dialog.getByRole('button', { name: 'Delete boundary' }).click();
    await dialog.getByRole('button', { name: 'Garden quarter · residential' }).waitFor({ state: 'detached' });
    record('districtUI', report.pageErrors.length === 0, 'Previewed, created, audited assigned routes, renamed, reopened and deleted a district through the real game command UI.');
    return;
  }

  await sleep(1000);
  let resumed = await resumeIfPaused(page);
  if (resumed.wasPaused && !resumed.resumed) {
    await sleep(2500);
    resumed = await resumeIfPaused(page);
  }
  report.simResumed = resumed;
  await sleep(1000);
  await screenshot(page, 'valley', outDir);

  // 4. Did the ground actually paint?
  const bootSample = await sampleCanvas(page);
  const painted = !!bootSample
    && bootSample.distinctColors >= GATES.minDistinctColors
    && bootSample.meanLuma >= GATES.minMeanLuma
    && bootSample.darkRatio <= GATES.maxDarkRatio;
  record('render', painted, bootSample ? JSON.stringify(bootSample) : 'no 2d canvas to sample');
  report.render = bootSample;

  // 5. Is the simulation running? The HUD clock is the player's own evidence; a soft-rasterising headless
  // browser is slow, so allow two windows with a fresh resume between them.
  const waitForClock = async (windowMs) => {
    const from = await headerText(page);
    let to = from;
    const until = Date.now() + windowMs;
    while (Date.now() < until && to === from) {
      await sleep(2500);
      to = await headerText(page);
    }
    return { from, to, elapsedMs: windowMs - (until - Date.now()) };
  };
  let window1 = await waitForClock(18000);
  if (window1.from === window1.to) {
    const retry = await resumeIfPaused(page);
    report.simResumed = { ...resumed, retry };
    window1 = await waitForClock(18000);
  }
  const pausedAtEnd = await page.evaluate(() => (document.querySelector('[aria-label="Resume simulation"]') ? 'paused' : 'running'));
  record(
    'liveness',
    window1.from !== window1.to && window1.from.length > 0,
    window1.from === window1.to
      ? `clock frozen at "${window1.from.slice(0, 50)}" for ${(window1.elapsedMs / 1000).toFixed(0)}s; run state ${pausedAtEnd}`
      : `clock advanced after ${(window1.elapsedMs / 1000).toFixed(0)}s`,
  );
  report.liveness = { before: window1.from, after: window1.to, advanced: window1.from !== window1.to, elapsedMs: window1.elapsedMs, pausedAtEnd };
  report.frameMs = await page.evaluate(() => {
    const frames = window.__frames ?? [];
    if (!frames.length) return null;
    const sorted = [...frames].sort((a, b) => a - b);
    return { samples: frames.length, median: sorted[Math.floor(sorted.length / 2)], max: sorted[sorted.length - 1] };
  });
  await screenshot(page, 'valley-later', outDir);

  // 6. Far zoom: markers replace sprites below 115%, and the map slab shrinks into the void — so this
  // gate counts non-void pixels rather than brightness.
  const zoomControl = await page.$('#camera-zoom-preset');
  if (!zoomControl) {
    record('farZoom', false, 'no #camera-zoom-preset control');
  } else {
    await page.selectOption('#camera-zoom-preset', '0.5');
    await sleep(2500);
    const live = await page.evaluate(() => document.querySelector('[title="Live zoom"]')?.textContent?.trim() ?? null);
    const farSample = await sampleCanvas(page);
    await screenshot(page, 'valley-far-zoom', outDir);
    const ok = live === '50%' && !!farSample && farSample.nonVoidRatio >= GATES.minNonVoidRatioAtFarZoom;
    record('farZoom', ok, `live ${live ?? 'unknown'}, ${farSample ? `non-void ${farSample.nonVoidRatio}` : 'no sample'}`);
    report.farZoom = { live, sample: farSample };
  }

  // 7. Baseline diff, when one was given. The frozen frame is the comparable one: a live frame moves with
  // wall-clock timing, so two runs differ even from one build.
  if (args.baseline) {
    if (!existsSync(args.baseline)) {
      record('baseline', false, `baseline not found: ${args.baseline}`);
    } else {
      const current = await screenshot(page, 'valley-frozen-current', outDir);
      const ratio = pngDiffRatio(
        decodePng(readFileSync(args.baseline)),
        decodePng(readFileSync(current)),
        12,
      );
      const ok = ratio <= args.maxDiff;
      record('baseline', ok, `diff ${(ratio * 100).toFixed(2)}% (max ${(args.maxDiff * 100).toFixed(2)}%)`);
      report.baseline = { file: args.baseline, diffRatio: ratio, maxDiff: args.maxDiff };
    }
  }

  // 8. Quiet gate last, so it covers every step above.
  if (report.consoleErrors.length) record('console', false, `${report.consoleErrors.length} console error(s): ${report.consoleErrors[0]}`);
  else record('console', true, 'no console errors');
  if (report.pageErrors.length) record('pageErrors', false, `${report.pageErrors.length} page error(s): ${report.pageErrors[0]}`);
  else record('pageErrors', true, 'no uncaught exceptions');
  if (report.failedRequests.length) record('requests', false, `${report.failedRequests.length} failed request(s): ${report.failedRequests[0]}`);
  else record('requests', true, 'no failed requests');
  if (report.badResponses.length) record('responses', false, `${report.badResponses.length} bad response(s): ${report.badResponses[0]}`);
  else record('responses', true, 'no 4xx/5xx responses');
}

async function waitForGameplay(page, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await gameplayReady(page)) return true;
    await sleep(500);
  }
  return false;
}

async function headerText(page) {
  return page.evaluate(() => {
    const header = document.querySelector('header');
    return header ? (header.textContent || '').replace(/\s+/g, ' ').trim() : '';
  });
}

/* ========================= RUN ========================= */

try {
  await main();
} catch (error) {
  report.failures.push(`harness: ${error.message}`);
  console.error(`\nharness error: ${error.message}`);
} finally {
  report.verdict = report.failures.length === 0 ? 'pass' : 'fail';
  report.finishedAt = new Date().toISOString();
  try {
    writeFileSync(path.join(args.out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  } catch {
    /* an unwritable artifact directory must not hide the verdict */
  }
  await browser?.close().catch(() => {});
  stopServer();
  console.log(`\nverdict: ${report.verdict}${report.failures.length ? `\n${report.failures.map((f) => `  - ${f}`).join('\n')}` : ''}`);
  console.log(`report: ${path.join(args.out, 'report.json')}`);
  process.exit(report.verdict === 'pass' ? 0 : 1);
}
