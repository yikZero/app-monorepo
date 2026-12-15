// Where things sit in a video's screenshots, in points of the 393 x 852
// screen (the stills are 3x), for assets/layout.js
// (globalThis.PRIME_LAYOUT). Run by a video's capture.sh through capture.sh's
// `measure`.
//
// Elements in the accessibility tree come from the agent-device snapshot
// taken with each still (capture.sh's `shot`). SignGuard's footer (the
// checking button, the card and its lines) is not in it, so `signguard`
// reads those off the pixels: the button's #f0f0f0 capsule, the card's 1 px
// borderSubdued edge, and the card's lines of text and marks.
//
//   node measure.mjs center <snapshot.json> id=<identifier>|label=<label>
//   node measure.mjs ids <work dir> <assets dir> <testID prefix>
//       every state's elements whose testID starts with the prefix:
//       PRIME_LAYOUT[state][testID] = [x, y, w, h]
//   node measure.mjs signguard-line <assets dir>   (first finding's centre)
//   node measure.mjs signguard <work dir> <assets dir> <host>
//       the SignGuard confirm flow, states 1-dapp, 2-checking, 3-result,
//       4-details and 5-back (see transaction-security-check/capture.sh)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PX = 3;
// The sheet floats 8 pt in and iOS draws it smaller about its bottom edge
// (ConfirmSheet.tsx), so everything in it is at this scale.
const SHEET_SCALE = (393 - 16) / 393;

const fail = (message) => {
  console.error(`measure.mjs: ${message}`);
  process.exit(1);
};

function loadStill(file) {
  const buf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 1 << 26 },
  );
  const width = 1179;
  const lum = (xPt, yPt) => {
    const i = (Math.round(yPt * PX) * width + Math.round(xPt * PX)) * 3;
    return 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
  };
  return { lum };
}

// First point from `from` towards `to` (pt, stepping one pixel) that passes.
function scan(from, to, test) {
  const step = (to > from ? 1 : -1) / PX;
  for (let v = from; step > 0 ? v <= to : v >= to; v += step) {
    if (test(v)) return Math.round(v * PX) / PX;
  }
  return undefined;
}

function readNodes(file) {
  const nodes = [];
  const walk = (node) => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== 'object') return;
    const rect = node.rect ?? node.frame;
    if (rect) {
      nodes.push({
        id: node.identifier ?? '',
        label: node.label ?? '',
        rect: [rect.x, rect.y, rect.width, rect.height],
      });
    }
    Object.values(node).forEach(walk);
  };
  walk(JSON.parse(fs.readFileSync(file, 'utf8')));
  return nodes;
}

function findNode(file, query) {
  const [key, ...rest] = query.split('=');
  const value = rest.join('=');
  const hit = readNodes(file).find((node) =>
    key === 'id' ? node.id === value : node.label === value,
  );
  if (!hit) fail(`${query} not in ${file}`);
  return hit.rect;
}

const round = (rect) => rect.map((v) => Math.round(v * 10) / 10);
const center = ([x, y, w, h]) => [Math.round(x + w / 2), Math.round(y + h / 2)];

// The floating sheet: as wide as the window less 8 pt a side, down to 8 pt
// above the 517 pt window; the tallest such element is the sheet itself.
function sheetTop(file) {
  const sheet = readNodes(file)
    .filter(
      ({ rect: [x, y, w, h] }) =>
        Math.abs(x - 8) < 0.5 &&
        Math.abs(w - 377) < 0.5 &&
        Math.abs(y + h - 509) < 1,
    )
    .toSorted((a, b) => b.rect[3] - a.rect[3])[0];
  if (!sheet) fail(`no confirm sheet in ${file}`);
  return sheet.rect[1];
}

// The checking button: the grey (#f0f0f0) capsule at the sheet's foot.
function measureButton(still) {
  const isGrey = (l) => Math.abs(l - 240) < 3;
  const x = 60;
  const bottom = scan(505, 380, (y) => isGrey(still.lum(x, y)));
  if (bottom === undefined) fail('no checking button');
  const top = scan(bottom, 380, (y) => !isGrey(still.lum(x, y))) + 1 / PX;
  const mid = (top + bottom) / 2;
  const left = scan(8, 196, (v) => isGrey(still.lum(v, mid)));
  const right = scan(385, 196, (v) => isGrey(still.lum(v, mid)));
  return [left, top, right - left + 1 / PX, bottom - top + 1 / PX];
}

// The card: its 1 px edge (224 on white) found above the page's foot, down
// the gap between the two footer buttons; then its lines of text and marks.
function measureCard(still, top) {
  const isEdge = (l) => l < 232;
  const cardTop = scan(top + 140, 470, (y) => isEdge(still.lum(196.5, y)));
  if (cardTop === undefined) fail('no card');
  const left = scan(9, 60, (x) => isEdge(still.lum(x, cardTop + 40)));
  const right = scan(384, 330, (x) => isEdge(still.lum(x, cardTop + 40)));
  const bottom = scan(508, cardTop + 60, (y) => isEdge(still.lum(196.5, y)));
  const card = [
    left,
    cardTop,
    right - left + 1 / PX,
    bottom - cardTop + 1 / PX,
  ];
  // Rows with ink between the card's sides, grouped: a finding's own lines
  // sit 9-10 pt apart, findings 16 pt or more. The first two groups are the
  // two findings.
  const pad = 12 * SHEET_SCALE;
  const inkRows = [];
  for (let y = cardTop + 2; y < bottom - 2; y += 1 / PX) {
    let hasInk = false;
    for (let x = left + pad; x < right - pad && !hasInk; x += 1 / PX) {
      hasInk = still.lum(x, y) < 200;
    }
    if (hasInk) inkRows.push(y);
  }
  const groups = [];
  for (const y of inkRows) {
    const last = groups.at(-1);
    if (last && y - last[1] < 13) last[1] = y;
    else groups.push([y, y]);
  }
  if (groups.length < 2) fail('card has fewer than two findings');
  // A line's box: its ink with the line height's room above and below, and
  // the 4 pt every openable line keeps round it (FindingLine m -4 p 4).
  const lineBox = ([inkTop, inkBottom]) => {
    const x = left + pad - 4 * SHEET_SCALE;
    const y = inkTop - 7 * SHEET_SCALE;
    return [
      x,
      y,
      right - pad + 4 * SHEET_SCALE - x,
      inkBottom + 7 * SHEET_SCALE - y,
    ];
  };
  return {
    card,
    primeLine: lineBox(groups[0]),
    siteLine: lineBox(groups[1]),
  };
}

function signGuardLayout(workDir, assetsDir, host) {
  const still = (name) => loadStill(path.join(assetsDir, `${name}.png`));
  const snap = (name) => path.join(workDir, `${name}.json`);
  const checking = still('2-checking');
  const result = still('3-result');
  const header = (name) => findNode(snap(name), `label=${host}`);
  const [hx1, hy1, hw1, hh1] = header('2-checking');
  const [hx2, hy2, hw2, hh2] = header('3-result');
  const hx = Math.min(hx1, hx2);
  const hy = Math.min(hy1, hy2);
  const data = {
    sheetScale: SHEET_SCALE,
    claim: findNode(snap('1-dapp'), 'label=Claim'),
    sheetTop: {
      request: sheetTop(snap('2-checking')),
      result: sheetTop(snap('3-result')),
      details: sheetTop(snap('4-details')),
      back: sheetTop(snap('5-back')),
    },
    // Where the site line under the title gains its mark.
    header: [
      hx,
      hy,
      Math.max(hx1 + hw1, hx2 + hw2) - hx,
      Math.max(hy1 + hh1, hy2 + hh2) - hy,
    ],
    back: findNode(snap('4-details'), 'id=nav-header-back'),
    button: measureButton(checking),
    ...measureCard(result, sheetTop(snap('3-result'))),
  };
  const rounded = Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      Array.isArray(value) ? round(value) : value,
    ]),
  );
  writeLayout(assetsDir, rounded);
}

function writeLayout(assetsDir, data) {
  const file = path.join(assetsDir, 'layout.js');
  fs.writeFileSync(
    file,
    `// Generated by capture.sh (measure.mjs); points, [x, y, w, h].\nglobalThis.PRIME_LAYOUT = ${JSON.stringify(data, null, 2)};\n`,
  );
  console.log(file);
}

// Each state's snapshot in the work dir, its elements by testID (the first
// one with that testID) where the testID starts with `prefix`.
function idsLayout(workDir, assetsDir, prefix) {
  const layout = {};
  const snapshots = fs
    .readdirSync(workDir)
    .filter((name) => name.endsWith('.json') && name !== 'fixture.json');
  for (const file of snapshots) {
    const rects = {};
    for (const { id, rect } of readNodes(path.join(workDir, file))) {
      if (id.startsWith(prefix) && !(id in rects)) {
        rects[id] = round(rect);
      }
    }
    layout[path.basename(file, '.json')] = rects;
  }
  writeLayout(assetsDir, layout);
}

const [command, ...args] = process.argv.slice(2);
if (command === 'center') {
  console.log(center(findNode(args[0], args[1])).join(' '));
} else if (command === 'ids') {
  idsLayout(args[0], args[1], args[2]);
} else if (command === 'signguard-line') {
  const result = loadStill(path.join(args[0], '3-result.png'));
  // The sheet top is only needed to start the scan below the page's rows.
  console.log(center(measureCard(result, 69.6).primeLine).join(' '));
} else if (command === 'signguard') {
  signGuardLayout(args[0], args[1], args[2]);
} else {
  fail('usage: center | ids | signguard-line | signguard');
}
