'use strict';

// ---------- Geometria ----------
const U_H = 24, RACK_W = 300, GUT = 30, GAP = 48, PAD = 32, TITLE_H = 86, RACK_GAP = 72;
const VIEW_W = GUT + RACK_W;
const viewSides = () => (showRear ? SIDES : ['front']);
const blockW = () => viewSides().length * VIEW_W + (viewSides().length - 1) * GAP;  // szerokość jednej szafy na rysunku
const LBL_W = 116;  // szerokość strefy etykiety na klocku; reszta to miniatura panelu
const SIDES = ['front', 'rear'];
const SIDE_LABEL = { front: 'Przód', rear: 'Tył' };

// ---------- Katalog urządzeń (klocki) ----------
const CATALOG = [
  { type: 'server',    label: 'Serwer 1U',       height: 1, color: '#cfd8e3', fullDepth: true },
  { type: 'server',    label: 'Serwer 2U',       height: 2, color: '#cfd8e3', fullDepth: true },
  { type: 'server',    label: 'Serwer 4U',       height: 4, color: '#cfd8e3', fullDepth: true },
  { type: 'storage',   label: 'Macierz 2U',      height: 2, color: '#c9d3ee', fullDepth: true },
  { type: 'switch',    label: 'Switch 1U',       height: 1, color: '#c4e6cf', fullDepth: false },
  { type: 'router',    label: 'Router 1U',       height: 1, color: '#c8e3ee', fullDepth: false },
  { type: 'firewall',  label: 'Firewall 1U',     height: 1, color: '#f3c9c4', fullDepth: false },
  { type: 'patch',     label: 'Patch panel 1U',  height: 1, color: '#e4e7ea', fullDepth: false },
  { type: 'organizer', label: 'Organizator 1U',  height: 1, color: '#f1f1ee', fullDepth: false },
  { type: 'organizer', label: 'Organizator 2U',  height: 2, color: '#f1f1ee', fullDepth: false },
  { type: 'kvm',       label: 'Konsola KVM 1U',  height: 1, color: '#d9d4ea', fullDepth: true },
  { type: 'ups',       label: 'UPS 2U',          height: 2, color: '#f4e3b5', fullDepth: true },
  { type: 'pdu',       label: 'PDU 1U',          height: 1, color: '#eed9c2', fullDepth: false },
  { type: 'strip',     label: 'Listwa zasilająca 1U', height: 1, color: '#e9dccb', fullDepth: false },
  { type: 'ats',       label: 'Przełącznik ATS 1U', height: 1, color: '#e6d3b8', fullDepth: false },
  { type: 'cooling',   label: 'Panel wentylacyjny 1U', height: 1, color: '#cfe6ee', fullDepth: false },
  { type: 'cooling',   label: 'Panel wentylacyjny 2U', height: 2, color: '#cfe6ee', fullDepth: false },
  { type: 'monitor',   label: 'Monitoring środowiska 1U', height: 1, color: '#dcead0', fullDepth: false },
  { type: 'rpi',       label: 'Raspberry Pi ×4 (półka)', height: 1, color: '#dfe3e6', fullDepth: false },
  { type: 'modem',     label: 'Modem / ONT (półka)', height: 1, color: '#e8e8e2', fullDepth: false },
  { type: 'modem',     label: 'Mały router (półka)', height: 1, color: '#e8e8e2', fullDepth: false },
  { type: 'shelf',     label: 'Półka 1U',        height: 1, color: '#e9e9e9', fullDepth: true },
  { type: 'blank',     label: 'Zaślepka 1U',     height: 1, color: '#ffffff', fullDepth: false },
];

CATALOG.forEach(c => { c.vendor = 'Ogólne'; });
CATALOG.push(...VENDOR_MODELS);

// czy kolor tła jest ciemny (wtedy jasny napis)
function isDark(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 120;
}

const SVG_CSS = `
text{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;fill:#1f2933}
.rack-title rect{fill:#fff;stroke:#c3cbd3}
.rack-title text{font-size:13px;font-weight:600}
.rack-title{cursor:pointer}
.rack-title.sel rect{stroke:#3b82f6;stroke-width:2}
.rack-title .pill{fill:#eef6ff;stroke:#9cc3f0;stroke-width:1}
.rack-title.sel .pill{stroke-width:1}
.rack-title .pill-t{font-size:10px;font-weight:600;fill:#1f4e8c}
.side-label{font-size:11px;fill:#6b7785}
.frame{fill:#fff;stroke:#55606b;stroke-width:1.5}
.inner{fill:#fbfcfd;stroke:#9aa5b1}
.slot{stroke:#dfe4e9}
.unum{font-size:10px;fill:#6b7785}
.dev{cursor:grab}
.dev .body{stroke:#3e4852;stroke-width:1}
.dev .dlabel{font-size:11px}
.dev.dark .dlabel{fill:#fff}
.dev.shadow .body{fill-opacity:.4;stroke-dasharray:4 3}
.dev.shadow .dlabel{fill:#6b7785;font-style:italic}
.dev.sel .body{stroke:#3b82f6;stroke-width:2.5}
.ghost{fill:#3b82f6;fill-opacity:.25;stroke:#3b82f6;stroke-width:1.5;pointer-events:none}
.ghost.bad{fill:#e74c3c;stroke:#e74c3c}
.link{cursor:pointer}
.link path{fill:none}
.link .lhit{fill:none;stroke:transparent;stroke-width:8;pointer-events:stroke}
.link circle.lhit{fill:transparent;pointer-events:all}
.link .halo{stroke:#fff;stroke-opacity:.75}
.link .vis{stroke-linecap:round;stroke-linejoin:round}
.link .ext{font-size:9px;font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:3px}
`;

// ---------- Stan ----------
let doc = { projects: [] };            // wszystkie serwerownie (to trafia do pliku)
let state = { racks: [], links: [] };  // bieżąca serwerownia - element doc.projects
let selected = null;   // {kind:'rack'|'device', rackId, deviceId}
let views = [];        // prostokąty widoków (przód/tył) do hit-testu
let history = [];
let drag = null;
let saveTimer = null;
let pending = null;    // rozpoczęte połączenie: {dev, port, type}
let showLinks = localStorage.getItem('virtualrack.showLinks') !== '0';
let showRear = localStorage.getItem('virtualrack.showRear') !== '0';    // rysować widok tyłu szaf
let routeSide = localStorage.getItem('virtualrack.routeSide') === '1';  // kable bokiem szafy zamiast łuków
let lastClick = {};    // do wykrywania dwukliku (SVG jest przerysowywane przy każdym kliknięciu)

const svg = document.getElementById('canvas');
const propsBody = document.getElementById('props-body');
const statusEl = document.getElementById('status');
const dragTag = document.getElementById('drag-tag');

const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const findRack = id => state.racks.find(r => r.id === id);

// ---------- Porty i połączenia ----------
// Połączenie: {id, a:{dev,port}, b:{dev,port} | {ext:'PC1'}, type:idKabla}. Jeden port = jedno połączenie.
function findDevice(id) {
  for (const rack of state.racks) {
    const d = rack.devices.find(x => x.id === id);
    if (d) return { rack, d };
  }
  return null;
}
const LED_STATES = ['off', 'on', 'amber', 'red', 'blink'];
const cableOf = id => CABLES.find(c => c.id === id) || CABLES[0];
const linkColor = l => l.color || cableOf(l.type).color;  // własny kolor albo kolor rodzaju kabla
const linkAt = (devId, portId) => state.links.find(l => [l.a, l.b].some(e => e.dev === devId && e.port === portId));
const otherEnd = (l, devId, portId) => (l.a.dev === devId && l.a.port === portId ? l.b : l.a);
const portLabel = (d, portId) => (d.ports && d.ports[portId] && d.ports[portId].label) || '';

function endText(e) {
  if (e.ext !== undefined) return e.ext;
  const f = findDevice(e.dev);
  if (!f) return '?';
  const p = dvPorts(f.d)[e.port], lab = portLabel(f.d, e.port);
  return `${f.d.label} / ${p ? p.name : e.port}${lab ? ` (${lab})` : ''}`;
}

// czy kabel pasuje do portów na obu końcach połączenia
function linkAllows(l, cable) {
  return [l.a, l.b].every(e => {
    if (e.ext !== undefined) return true;
    const f = findDevice(e.dev), p = f && dvPorts(f.d)[e.port];
    return !p || MEDIA_KINDS[cable.media].includes(p.kind);
  });
}

// usuwa połączenia do nieistniejących urządzeń (po skasowaniu urządzenia/szafy)
function pruneLinks() {
  state.links = state.links.filter(l => [l.a, l.b].every(e => e.ext !== undefined || findDevice(e.dev)));
  if (pending && !findDevice(pending.dev)) pending = null;
}

// Punkt na rysunku szafy, w którym leży port - dokładnie tam, gdzie miniatura rysuje gniazdo.
// Przód urządzenia widać w widoku strony montażu, tył w przeciwnym.
function linkAnchor(e) {
  const f = findDevice(e.dev);
  if (!f) return null;
  const { rack, d } = f, p = dvPorts(d)[e.port];
  const face = p ? p.face : 'front';
  const side = face === 'front' ? d.side : (d.side === 'front' ? 'rear' : 'front');
  const vi = views.findIndex(v => v.rack === rack && v.side === side), v = views[vi];
  if (!v) return null;  // widok tyłu jest wyłączony
  const top = v.y + (rack.units - (d.u + d.height - 1)) * U_H, h = d.height * U_H;
  if (!p) return { x: v.x + RACK_W / 2, y: top + h / 2, vi };
  const { sx, sy } = miniScale(d, h);
  return { x: v.x + 1 + LBL_W + (p.x - DV_IX) * sx, y: top + 1 + p.y * sy, vi };
}

function linkPath(a, b) {
  const dx = b.x - a.x;
  if (Math.abs(dx) < 60) {  // ta sama kolumna: łuk wybrzuszony w bok, żeby nie zlał się z urządzeniami
    const off = 30 + Math.abs(b.y - a.y) * 0.15;
    return bezier(a, [a.x + off, a.y], [b.x + off, b.y], b);
  }
  return bezier(a, [a.x + dx / 2, a.y], [b.x - dx / 2, b.y], b);
}

// ścieżka + jej środek (tam trafia nazwa połączenia)
function bezier(a, c1, c2, b) {
  return {
    d: `M${a.x},${a.y} C${c1.join(',')} ${c2.join(',')} ${b.x},${b.y}`,
    mid: [(a.x + 3 * c1[0] + 3 * c2[0] + b.x) / 8, (a.y + 3 * c1[1] + 3 * c2[1] + b.y) / 8],
  };
}

// Prowadzenie bokiem szafy: z portu poziomo do kanału przy krawędzi widoku, kanałem w pionie
// i poziomo do portu docelowego. Między dalszymi widokami kabel schodzi do koryta pod szafami.
// lanes rozsuwa kable w tym samym kanale, żeby się nie zlewały.
function sidePath(a, b, lanes, floorY) {
  if (a.vi > b.vi) [a, b] = [b, a];
  const lane = key => { const n = (lanes[key] = (lanes[key] || 0) + 1) - 1; return (n % 6) * 4; };
  const right = vi => views[vi].x + RACK_W + 10 + lane('r' + vi);
  let pts;
  if (b.vi - a.vi <= 1) {
    const c = right(a.vi);
    pts = [[a.x, a.y], [c, a.y], [c, b.y], [b.x, b.y]];
  } else {
    const ca = right(a.vi), cb = views[b.vi].x - GUT - 4 - lane('l' + b.vi), ty = floorY + 12 + lane('floor');
    pts = [[a.x, a.y], [ca, a.y], [ca, ty], [cb, ty], [cb, b.y], [b.x, b.y]];
  }
  const k = pts.length / 2 - 1;  // środkowy odcinek: kanał pionowy albo koryto
  return {
    d: 'M' + pts.map(p => p.join(',')).join(' L'),
    mid: [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2],
  };
}

function linksSvg() {
  let o = '';
  const lanes = {}, floorY = Math.max(...views.map(v => v.y + v.h));
  for (const l of state.links) {
    const c = cableOf(l.type), color = esc(linkColor(l)), a = linkAnchor(l.a);
    if (!a) continue;
    const sel = selected && selected.kind === 'link' && selected.linkId === l.id;
    let body;
    if (l.b.ext !== undefined) {
      body = `<circle class="lhit" cx="${a.x}" cy="${a.y}" r="8"/><circle cx="${a.x}" cy="${a.y}" r="${sel ? 5 : 3.5}" fill="${color}" stroke="#fff"/>`
        + `<text class="ext" x="${a.x + 6}" y="${a.y - 5}">${esc(trunc(l.name ? `${l.name}: ${l.b.ext}` : l.b.ext, 26))}</text>`;
    } else {
      const b = linkAnchor(l.b);
      if (!b) continue;
      const { d: path, mid } = routeSide ? sidePath(a, b, lanes, floorY) : linkPath(a, b), w = (c.width || 2) + (sel ? 2 : 0);
      body = `<path class="lhit" d="${path}"/><path class="halo" d="${path}" stroke-width="${w + 2}"/>`
        + `<path class="vis" d="${path}" stroke="${color}" stroke-width="${w}"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''}/>`
        + [a, b].map(q => `<circle cx="${q.x}" cy="${q.y}" r="2.6" fill="${color}" stroke="#fff" stroke-width=".8"/>`).join('')
        + (l.name ? `<text class="ext lname" x="${mid[0]}" y="${mid[1] - 4}" text-anchor="middle">${esc(trunc(l.name, 26))}</text>` : '');
    }
    o += `<g class="link" data-link="${esc(l.id)}"><title>${esc(`${l.name ? l.name + ': ' : ''}${endText(l.a)} ↔ ${endText(l.b)} · ${c.name}`)}</title>${body}</g>`;
  }
  return o;
}

function setStatus(msg, isErr) {
  statusEl.textContent = msg;
  statusEl.classList.toggle('err', !!isErr);
}

// ---------- Reguły rozmieszczenia ----------
function canPlace(rack, cand, ignoreId) {
  if (cand.u < 1 || cand.u + cand.height - 1 > rack.units) return false;
  return !rack.devices.some(d => {
    if (d.id === ignoreId) return false;
    const overlap = cand.u < d.u + d.height && d.u < cand.u + cand.height;
    return overlap && (cand.fullDepth || d.fullDepth || d.side === cand.side);
  });
}

// ---------- Rysowanie ----------
// Miniatura panelu w klocku: ten sam rysunek co w widoku fizycznym, przeskalowany.
// Dzięki temu porty na szafie leżą tam, gdzie kończą się kable (patrz linkAnchor).
const miniScale = (d, h) => ({ sx: (RACK_W - 2 - LBL_W - 4) / (DV_RX - DV_IX), sy: (h - 2) / (d.height * DV_UH) });
const miniCache = {};
let miniCss = '';

function miniSvg(d, face, x, y, h) {
  const key = (MODEL_BY_ID[d.model] ? d.model : 'g:' + d.type) + ':' + d.height + ':' + face;
  if (!miniCache[key]) miniCache[key] = dvFlow(dvModelOf(d)[face], d.height * DV_UH, dvCtx(face));
  const { sx, sy } = miniScale(d, h);
  return `<g class="mini"><g${isDark(d.color) ? ' class="onDark"' : ''} transform="translate(${x + LBL_W - DV_IX * sx},${y + 1}) scale(${sx},${sy})">${miniCache[key]}</g></g>`;
}

// style rysunku panelu ograniczone do miniatur (żeby nie kolidowały z klasami szafy)
function getMiniCss() {
  if (!miniCss) {
    miniCss = DV_CSS.replace(/^([^{}\n]+)\{/gm, (m, sel) => sel.split(',').map(x => '.mini ' + x.trim()).join(',') + '{')
      + '.mini{pointer-events:none}.mini text,.mini .hit{display:none}.dev.shadow .mini{opacity:.6}';
  }
  return miniCss;
}

// ---------- Czujniki szafy ----------
// Wartości wpisywane ręcznie; docelowo może je uzupełniać zewnętrzny monitoring (pole value w JSON).
const SENSOR_TYPES = {
  temp:  { name: 'Temperatura',  short: 'T',  unit: '°C' },
  hum:   { name: 'Wilgotność',   short: 'RH', unit: '%' },
  power: { name: 'Pobór mocy',   short: 'P',  unit: 'kW' },
  air:   { name: 'Przepływ powietrza', short: 'AIR', unit: 'm³/h' },
  door:  { name: 'Drzwi',        short: 'Drzwi', unit: '' },
  leak:  { name: 'Zalanie',      short: 'Zalanie', unit: '' },
  smoke: { name: 'Dym',          short: 'Dym', unit: '' },
};
const sensorText = sn => {
  const t = SENSOR_TYPES[sn.type];
  return `${t.short} ${sn.value ? sn.value + (t.unit ? ' ' + t.unit : '') : '—'}`;
};

function sensorPills(sensors, x, y, maxW) {
  let o = '', px = x;
  for (const sn of sensors) {
    const text = sensorText(sn), w = text.length * 6.2 + 14;
    if (px + w > x + maxW) break;
    o += `<rect class="pill" x="${px}" y="${y}" width="${w}" height="17" rx="8.5"/><text class="pill-t" x="${px + w / 2}" y="${y + 12}" text-anchor="middle">${esc(text)}</text>`;
    px += w + 5;
  }
  return o;
}

// W widoku strony montażu widać przód urządzenia, w przeciwnym - jego tył (klocek "cień").
function deviceSvg(rack, d, side, sx, top) {
  const y = top + (rack.units - (d.u + d.height - 1)) * U_H;
  const h = d.height * U_H, x = sx + 1, w = RACK_W - 2;
  const shadow = d.side !== side;
  const sel = selected && selected.kind === 'device' && selected.deviceId === d.id;
  const label = trunc(shadow ? `${d.label} (${SIDE_LABEL[d.side].toLowerCase()})` : d.label, 18);
  const model = MODEL_BY_ID[d.model];
  const dark = !shadow && isDark(d.color);
  const stripe = model && !shadow ? `<rect x="${x + 1}" y="${y + 2}" width="4" height="${h - 4}" fill="${model.accent}"/>` : '';
  return `<g class="dev${shadow ? ' shadow' : ''}${dark ? ' dark' : ''}${sel ? ' sel' : ''}" data-rack="${esc(rack.id)}" data-dev="${esc(d.id)}" data-top="${y}">`
    + `<rect class="body" x="${x}" y="${y + 1}" width="${w}" height="${h - 2}" rx="2" fill="${esc(d.color)}"/>`
    + miniSvg(d, shadow ? 'rear' : 'front', x, y, h) + stripe
    + `<text class="dlabel" x="${x + 8}" y="${y + h / 2 + 4}">${esc(label)}</text></g>`;
}

// czy tył urządzenia widać w przeciwnym widoku: zawsze przy pełnej głębokości,
// a przy połowie - gdy ma tam kabel i nic innego nie zajmuje tych slotów
function backVisible(rack, d, rearLinked) {
  if (d.fullDepth) return true;
  const opp = d.side === 'front' ? 'rear' : 'front';
  return rearLinked.has(d.id) && canPlace(rack, { u: d.u, height: d.height, side: opp, fullDepth: false }, d.id);
}

function render() {
  const n = state.racks.length, BLOCK_W = blockW();
  const maxU = n ? Math.max(...state.racks.map(r => r.units)) : 0;
  views = [];
  let out = `<style>${SVG_CSS}${getMiniCss()}</style>`;
  // urządzenia z kablem wpiętym z tyłu: ich tył pokazujemy po drugiej stronie nawet przy połowie głębokości
  const rearLinked = new Set(state.links.flatMap(l => [l.a, l.b]).filter(e => e.port && e.port.startsWith('r:')).map(e => e.dev));
  state.racks.forEach((rack, i) => {
    const bx = PAD + i * (BLOCK_W + RACK_GAP);
    const sensors = rack.sensors || [];
    const top = PAD + TITLE_H + (maxU - rack.units) * U_H;
    const h = rack.units * U_H;
    const selR = selected && selected.kind === 'rack' && selected.rackId === rack.id;
    out += `<g class="rack-title${selR ? ' sel' : ''}" data-rack="${esc(rack.id)}">`
      + `<rect x="${bx + GUT - 6}" y="${top - TITLE_H + 6}" width="${BLOCK_W - GUT + 12}" height="28" rx="4"/>`
      + `<text x="${bx + GUT + (BLOCK_W - GUT) / 2}" y="${top - TITLE_H + 25}" text-anchor="middle">${esc(rack.name)} · ${rack.units}U</text>`
      + sensorPills(sensors, bx + GUT - 6, top - TITLE_H + 40, BLOCK_W - GUT + 12) + '</g>';
    viewSides().forEach((side, j) => {
      const sx = bx + j * (VIEW_W + GAP) + GUT;
      views.push({ rack, side, x: sx, y: top, w: RACK_W, h });
      out += `<text class="side-label" x="${sx + RACK_W / 2}" y="${top - 12}" text-anchor="middle">${SIDE_LABEL[side]}</text>`;
      out += `<rect class="frame" x="${sx - 6}" y="${top - 6}" width="${RACK_W + 12}" height="${h + 12}" rx="3"/>`;
      out += `<rect class="inner" x="${sx}" y="${top}" width="${RACK_W}" height="${h}"/>`;
      for (let u = 1; u <= rack.units; u++) {
        const y = top + (rack.units - u) * U_H;
        if (u < rack.units) out += `<line class="slot" x1="${sx}" y1="${y}" x2="${sx + RACK_W}" y2="${y}"/>`;
        out += `<text class="unum" x="${sx - 10}" y="${y + U_H / 2 + 4}" text-anchor="end">${u}</text>`;
      }
      rack.devices.forEach(d => {
        if (d.side === side || backVisible(rack, d, rearLinked)) out += deviceSvg(rack, d, side, sx, top);
      });
    });
  });
  if (showLinks) out += linksSvg();
  out += `<rect id="ghost" class="ghost" visibility="hidden" rx="2"/>`;
  const W = Math.max(PAD * 2 + n * BLOCK_W + Math.max(0, n - 1) * RACK_GAP, 300);
  const H = PAD * 2 + TITLE_H + maxU * U_H + (routeSide ? 34 : 0);
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = out;
}

// ---------- Panel właściwości ----------
function renderProps() {
  if (!selected) {
    propsBody.innerHTML = '<p class="hint">Kliknij urządzenie, kabel lub nazwę szafy, żeby edytować.<br><br>Dwuklik – widok fizyczny, porty i połączenia<br>Delete – usuń zaznaczone<br>Ctrl+Z – cofnij</p>'
      + '<h2>Rodzaje kabli</h2>' + CABLES.map(c => `<div class="legend"><i class="swatch" style="background:${c.color}"></i>${esc(c.name)}</div>`).join('');
    return;
  }
  if (selected.kind === 'link') {
    const l = state.links.find(x => x.id === selected.linkId);
    if (!l) { selected = null; return renderProps(); }
    const usable = CABLES.filter(c => linkAllows(l, c));
    propsBody.innerHTML = `
      <div class="field"><span>Połączenie – koniec A</span><b>${esc(endText(l.a))}</b></div>
      <div class="field"><span>Koniec B${l.b.ext !== undefined ? ' (końcówka spoza szafy)' : ''}</span><b>${esc(endText(l.b))}</b></div>
      <label class="field"><span>Kabel</span><select id="p-ltype">${usable.map(c => `<option value="${c.id}"${c.id === l.type ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Nazwa połączenia</span><input id="p-lname" type="text" maxlength="60" placeholder="np. uplink-1, K-0147" value="${esc(l.name || '')}"></label>
      <div class="field row"><span>Kolor</span><input id="p-lcolor" type="color" value="${esc(linkColor(l))}">
        <button id="p-lcolor-reset"${l.color ? '' : ' disabled'} title="Wróć do koloru rodzaju kabla">Domyślny</button></div>
      <button id="p-del" class="danger">Usuń połączenie</button>`;
    document.getElementById('p-ltype').onchange = e => mutate(() => { l.type = e.target.value; });
    document.getElementById('p-lname').onchange = e => mutate(() => {
      const v = e.target.value.trim();
      if (v) l.name = v; else delete l.name;
    });
    document.getElementById('p-lcolor').onchange = e => mutate(() => { l.color = e.target.value; });
    document.getElementById('p-lcolor-reset').onclick = () => mutate(() => { delete l.color; });
    document.getElementById('p-del').onclick = deleteSelected;
    return;
  }
  const rack = findRack(selected.rackId);
  if (!rack) { selected = null; return renderProps(); }

  if (selected.kind === 'rack') {
    propsBody.innerHTML = `
      <label class="field"><span>Nazwa szafy</span><input id="p-name" type="text" value="${esc(rack.name)}"></label>
      <label class="field row"><span>Wysokość</span><input id="p-units" type="number" min="1" max="60" value="${rack.units}"> U</label>
      <p class="hint">Urządzeń: ${rack.devices.length}</p>
      <button id="p-del" class="danger">Usuń szafę</button>
      <h2 class="sub">Czujniki</h2>
      <div id="p-sensors">${(rack.sensors || []).map(sn => `<div class="sensor" data-id="${esc(sn.id)}">
        <span>${esc(SENSOR_TYPES[sn.type].name)}</span>
        <input type="text" maxlength="12" value="${esc(sn.value)}" placeholder="—"><small>${esc(SENSOR_TYPES[sn.type].unit)}</small>
        <button title="Usuń czujnik">✕</button></div>`).join('')}</div>
      <div class="field row"><select id="p-sensor-type">${Object.entries(SENSOR_TYPES).map(([k, t]) => `<option value="${k}">${esc(t.name)}</option>`).join('')}</select>
        <button id="p-sensor-add">Dodaj</button></div>
      <p class="hint">Wartość wpisujesz ręcznie. Pokazuje się nad szafą.</p>`;
    document.getElementById('p-sensor-add').onclick = () => mutate(() => {
      (rack.sensors = rack.sensors || []).push({ id: uid(), type: document.getElementById('p-sensor-type').value, value: '' });
    });
    document.getElementById('p-sensors').onchange = e => {
      const row = e.target.closest('.sensor');
      if (row) mutate(() => { rack.sensors.find(x => x.id === row.dataset.id).value = e.target.value.trim(); });
    };
    document.getElementById('p-sensors').onclick = e => {
      const row = e.target.closest('.sensor');
      if (row && e.target.tagName === 'BUTTON') mutate(() => { rack.sensors = rack.sensors.filter(x => x.id !== row.dataset.id); });
    };
    document.getElementById('p-name').onchange = e => mutate(() => { rack.name = e.target.value.trim() || rack.name; });
    document.getElementById('p-units').onchange = e => {
      const units = Math.round(Number(e.target.value));
      const need = Math.max(0, ...rack.devices.map(d => d.u + d.height - 1));
      if (!(units >= 1 && units <= 60)) return fail('Wysokość: 1–60 U');
      if (units < need) return fail(`Urządzenia zajmują do ${need}U – najpierw je przesuń`);
      mutate(() => { rack.units = units; });
    };
    document.getElementById('p-del').onclick = () => {
      if (rack.devices.length && !confirm(`Usunąć szafę "${rack.name}" z ${rack.devices.length} urządzeniami?`)) return;
      mutate(() => { state.racks = state.racks.filter(r => r !== rack); selected = null; });
    };
    return;
  }

  const d = rack.devices.find(x => x.id === selected.deviceId);
  if (!d) { selected = null; return renderProps(); }
  propsBody.innerHTML = `
    <label class="field"><span>Etykieta</span><input id="p-label" type="text" value="${esc(d.label)}"></label>
    <label class="field row"><span>Pozycja (dolny U)</span><input id="p-u" type="number" min="1" max="${rack.units}" value="${d.u}"></label>
    <label class="field row"><span>Wysokość</span><input id="p-h" type="number" min="1" max="${rack.units}" value="${d.height}"> U</label>
    <label class="field"><span>Strona montażu</span><select id="p-side">
      <option value="front"${d.side === 'front' ? ' selected' : ''}>Przód</option>
      <option value="rear"${d.side === 'rear' ? ' selected' : ''}>Tył</option></select></label>
    <label class="field row"><input id="p-full" type="checkbox"${d.fullDepth ? ' checked' : ''}><span>Pełna głębokość (zajmuje przód i tył)</span></label>
    <label class="field row"><span>Kolor</span><input id="p-color" type="color" value="${esc(d.color)}"></label>
    <p class="hint">Szafa: ${esc(rack.name)} · U${d.u}${d.height > 1 ? '–U' + (d.u + d.height - 1) : ''}</p>
    <button id="p-view">Widok fizyczny / porty</button>
    <button id="p-del" class="danger">Usuń urządzenie</button>
    <div id="p-conns"></div>`;
  const conns = state.links.filter(l => [l.a, l.b].some(e => e.dev === d.id));
  if (conns.length) {
    document.getElementById('p-conns').innerHTML = `<h2>Połączenia (${conns.length})</h2>` + conns.map(l => {
      const mine = l.a.dev === d.id ? l.a : l.b, p = dvPorts(d)[mine.port];
      return `<div class="conn" data-link="${esc(l.id)}" title="${esc(cableOf(l.type).name)}"><i class="swatch" style="background:${esc(linkColor(l))}"></i>`
        + `<span><b>${esc(p ? p.name : mine.port)}</b> → ${esc(endText(otherEnd(l, mine.dev, mine.port)))}${l.name ? ` <i>(${esc(l.name)})</i>` : ''}</span></div>`;
    }).join('');
    document.getElementById('p-conns').onclick = e => {
      const el = e.target.closest('.conn');
      if (el) { selected = { kind: 'link', linkId: el.dataset.link }; refresh(); }
    };
  }

  const tryChange = patch => {
    const cand = { ...d, ...patch };
    if (!canPlace(rack, cand, d.id)) return fail('Kolizja albo poza szafą');
    mutate(() => Object.assign(d, patch));
  };
  document.getElementById('p-label').onchange = e => mutate(() => { d.label = e.target.value.trim() || d.label; });
  document.getElementById('p-u').onchange = e => tryChange({ u: Math.round(Number(e.target.value)) || 0 });
  document.getElementById('p-h').onchange = e => tryChange({ height: Math.max(1, Math.round(Number(e.target.value)) || 1) });
  document.getElementById('p-side').onchange = e => tryChange({ side: e.target.value });
  document.getElementById('p-full').onchange = e => tryChange({ fullDepth: e.target.checked });
  document.getElementById('p-color').onchange = e => mutate(() => { d.color = e.target.value; });
  document.getElementById('p-view').onclick = () => openDeviceView(rack, d);
  document.getElementById('p-del').onclick = deleteSelected;
}

function fail(msg) { setStatus(msg, true); refresh(); }
function refresh() {
  render();
  renderProps();
  document.getElementById('pending').hidden = !pending;
  if (pending) document.getElementById('pending-text').textContent = `Łączenie: ${endText(pending)} · ${cableOf(pending.type).name} → kliknij port docelowy`;
  renderProjects();
  document.getElementById('toggle-rear').classList.toggle('on', showRear);
  document.getElementById('toggle-links').classList.toggle('on', showLinks);
  document.getElementById('toggle-route').classList.toggle('on', routeSide);
  document.getElementById('toggle-route').disabled = !showLinks;
  if (isDeviceViewOpen()) dvRender();
}

// ---------- Zmiany stanu, historia, zapis ----------
function mutate(fn) {
  history.push(JSON.stringify(state));
  if (history.length > 100) history.shift();
  fn();
  pruneLinks();
  refresh();
  scheduleSave();
}

function undo() {
  if (!history.length) return;
  const prev = JSON.parse(history.pop());
  doc.projects[doc.projects.indexOf(state)] = prev;
  state = prev;
  selected = null;
  refresh();
  scheduleSave();
}

function deleteSelected() {
  if (selected && selected.kind === 'link') {
    return mutate(() => { state.links = state.links.filter(l => l.id !== selected.linkId); selected = null; });
  }
  if (!selected || selected.kind !== 'device') return;
  const rack = findRack(selected.rackId);
  if (!rack) return;
  mutate(() => { rack.devices = rack.devices.filter(d => d.id !== selected.deviceId); selected = null; });
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 400);
}

async function save() {
  const body = JSON.stringify(doc);
  try {
    const res = await fetch('api/layout', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body });
    if (!res.ok) throw new Error(res.status);
    setStatus('Zapisano');
  } catch (e) {
    localStorage.setItem('virtualrack.layout', body);
    setStatus('Serwer niedostępny – zapisano lokalnie w przeglądarce', true);
  }
}

// Plik: { projects: [serwerownia, ...] }. Stary format (sam układ z "racks") staje się jedną serwerownią.
function normalizeDoc(data) {
  if (data && Array.isArray(data.projects)) return { projects: data.projects.map(normalize) };
  return { projects: [normalize(data)] };
}

function normalize(data) {
  if (!data || !Array.isArray(data.racks)) throw new Error('Zły format pliku');
  const racks = data.racks.map(r => ({
      id: String(r.id || uid()),
      name: String(r.name || 'Szafa'),
      units: Math.min(60, Math.max(1, Math.round(Number(r.units)) || 42)),
      ...(Array.isArray(r.sensors) ? {
        sensors: r.sensors.filter(x => x && SENSOR_TYPES[x.type])
          .map(x => ({ id: String(x.id || uid()), type: x.type, value: String(x.value == null ? '' : x.value).slice(0, 12) })),
      } : {}),
      devices: (Array.isArray(r.devices) ? r.devices : []).map(d => ({
        id: String(d.id || uid()),
        type: String(d.type || 'blank'),
        ...(typeof d.model === 'string' && MODEL_BY_ID[d.model] ? { model: d.model } : {}),
        label: String(d.label || 'Urządzenie'),
        u: Math.max(1, Math.round(Number(d.u)) || 1),
        height: Math.max(1, Math.round(Number(d.height)) || 1),
        side: d.side === 'rear' ? 'rear' : 'front',
        fullDepth: !!d.fullDepth,
        color: /^#[0-9a-fA-F]{6}$/.test(d.color) ? d.color : '#e4e7ea',
        ...(d.ports && typeof d.ports === 'object' ? {
          ports: Object.fromEntries(Object.entries(d.ports)
            .filter(([, v]) => v && typeof v.label === 'string' && v.label)
            .map(([k, v]) => [k, { label: v.label }])),
        } : {}),
        ...(d.leds && typeof d.leds === 'object' ? {
          leds: Object.fromEntries(Object.entries(d.leds).filter(([, v]) => LED_STATES.includes(v))),
        } : {}),
      })),
    }));
  const ids = new Set(racks.flatMap(r => r.devices.map(d => d.id)));
  const portEnd = e => e && ids.has(e.dev) && typeof e.port === 'string';
  const links = (Array.isArray(data.links) ? data.links : [])
    .filter(l => l && portEnd(l.a) && (portEnd(l.b) || (l.b && typeof l.b.ext === 'string')) && CABLES.some(c => c.id === l.type))
    .map(l => ({
      id: String(l.id || uid()),
      a: { dev: l.a.dev, port: l.a.port },
      b: typeof l.b.ext === 'string' ? { ext: l.b.ext } : { dev: l.b.dev, port: l.b.port },
      type: l.type,
      ...(typeof l.name === 'string' && l.name.trim() ? { name: l.name.trim().slice(0, 60) } : {}),
      ...(/^#[0-9a-fA-F]{6}$/.test(l.color) ? { color: l.color } : {}),
    }));
  return { id: String(data.id || uid()), name: String(data.name || 'Serwerownia 1').slice(0, 60), racks, links };
}

function demoLayout() {
  const dev = (label, u, side, labelOverride) => {
    const t = CATALOG.find(c => c.label === label);
    return { id: uid(), type: t.type, label: labelOverride || t.label, u, height: t.height, side, fullDepth: t.fullDepth, color: t.color };
  };
  return {
    id: uid(), name: 'Serwerownia 1',
    links: [],
    racks: [{
      id: uid(), name: 'Szafa 1', units: 42,
      devices: [
        dev('Patch panel 1U', 42, 'front'),
        dev('Organizator 1U', 41, 'front'),
        dev('Switch 1U', 40, 'front', 'SW-CORE-01'),
        dev('Firewall 1U', 38, 'front', 'FW-01'),
        dev('Serwer 2U', 20, 'front', 'SRV-APP-01'),
        dev('Serwer 2U', 18, 'front', 'SRV-DB-01'),
        dev('PDU 1U', 40, 'rear'),
        dev('UPS 2U', 1, 'front'),
      ],
    }],
  };
}

async function load() {
  try {
    const res = await fetch('api/layout');
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    // pusty plik (świeża instalacja) -> przykładowa serwerownia
    doc = (data.projects || data.racks || []).length ? normalizeDoc(data) : { projects: [demoLayout()] };
  } catch (e) {
    try { doc = normalizeDoc(JSON.parse(localStorage.getItem('virtualrack.layout'))); }
    catch (_) { doc = { projects: [demoLayout()] }; }
  }
  if (!doc.projects.length) doc.projects.push(demoLayout());
  state = doc.projects.find(p => p.id === localStorage.getItem('virtualrack.project')) || doc.projects[0];
  refresh();
}

// ---------- Serwerownie (projekty) ----------
function switchProject(project) {
  state = project;
  history = [];          // cofanie działa w obrębie jednej serwerowni
  selected = null;
  pending = null;
  if (isDeviceViewOpen()) closeDeviceView();
  localStorage.setItem('virtualrack.project', project.id);
  refresh();
}

function renderProjects() {
  const sel = document.getElementById('project');
  sel.innerHTML = doc.projects.map(p => `<option value="${esc(p.id)}"${p === state ? ' selected' : ''}>${esc(p.name)} (${p.racks.length})</option>`).join('');
}

document.getElementById('project').onchange = e => switchProject(doc.projects.find(p => p.id === e.target.value));
document.getElementById('project-new').onclick = () => {
  const name = (prompt('Nazwa nowej serwerowni:', `Serwerownia ${doc.projects.length + 1}`) || '').trim();
  if (!name) return;
  const project = { id: uid(), name: name.slice(0, 60), racks: [], links: [] };
  doc.projects.push(project);
  switchProject(project);
  scheduleSave();
};
document.getElementById('project-rename').onclick = () => {
  const name = (prompt('Nazwa serwerowni:', state.name) || '').trim();
  if (name) mutate(() => { state.name = name.slice(0, 60); });
};
document.getElementById('project-delete').onclick = () => {
  const devices = state.racks.reduce((n, r) => n + r.devices.length, 0);
  if (!confirm(`Usunąć serwerownię "${state.name}" (szaf: ${state.racks.length}, urządzeń: ${devices})? Tego nie da się cofnąć.`)) return;
  doc.projects = doc.projects.filter(p => p !== state);
  if (!doc.projects.length) doc.projects.push({ id: uid(), name: 'Serwerownia 1', racks: [], links: [] });
  switchProject(doc.projects[0]);
  scheduleSave();
};

// ---------- Przeciąganie ----------
function locate(ev) {
  const r = svg.getBoundingClientRect();
  const x = ev.clientX - r.left, y = ev.clientY - r.top;
  const v = views.find(v => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h);
  if (!v || drag.height > v.rack.units) return null;
  let row = Math.floor((y - v.y) / U_H) - drag.grabRow;
  row = Math.max(0, Math.min(v.rack.units - drag.height, row));
  const u = v.rack.units - row - drag.height + 1;
  const ok = canPlace(v.rack, { u, height: drag.height, side: v.side, fullDepth: drag.fullDepth }, drag.devId);
  return { v, u, row, ok };
}

function endDrag() {
  drag = null;
  document.body.classList.remove('dragging');
  dragTag.hidden = true;
  const ghost = document.getElementById('ghost');
  if (ghost) ghost.setAttribute('visibility', 'hidden');
}

window.addEventListener('pointermove', ev => {
  if (!drag) return;
  if (!drag.moved) {
    if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
    drag.moved = true;
    document.body.classList.add('dragging');
  }
  const t = locate(ev);
  drag.target = t;
  const ghost = document.getElementById('ghost');
  if (t) {
    ghost.setAttribute('x', t.v.x + 1);
    ghost.setAttribute('y', t.v.y + t.row * U_H + 1);
    ghost.setAttribute('width', RACK_W - 2);
    ghost.setAttribute('height', drag.height * U_H - 2);
    ghost.setAttribute('class', 'ghost' + (t.ok ? '' : ' bad'));
    ghost.setAttribute('visibility', 'visible');
  } else {
    ghost.setAttribute('visibility', 'hidden');
  }
  dragTag.hidden = false;
  dragTag.textContent = t ? `${drag.label} → ${t.v.rack.name}, ${SIDE_LABEL[t.v.side].toLowerCase()}, U${t.u}${t.ok ? '' : ' (zajęte)'}` : drag.label;
  dragTag.style.left = ev.clientX + 14 + 'px';
  dragTag.style.top = ev.clientY + 14 + 'px';
});

window.addEventListener('pointercancel', () => { if (drag) endDrag(); });
window.addEventListener('dragstart', ev => ev.preventDefault());

window.addEventListener('pointerup', ev => {
  if (!drag) return;
  const dr = drag;
  const moved = dr.moved || Math.hypot(ev.clientX - dr.sx, ev.clientY - dr.sy) >= 4;
  const t = moved ? locate(ev) : null;  // pozycja z chwili puszczenia, nie z ostatniego ruchu
  endDrag();
  if (!moved || !t || !t.ok) return;
  mutate(() => {
    let d;
    if (dr.devId) {
      const from = findRack(dr.rackId);
      d = from.devices.find(x => x.id === dr.devId);
      from.devices = from.devices.filter(x => x !== d);
    } else {
      d = { id: uid(), type: dr.tpl.type, label: dr.tpl.label, height: dr.tpl.height, fullDepth: dr.tpl.fullDepth, color: dr.tpl.color };
      if (dr.tpl.model) d.model = dr.tpl.model;
    }
    d.u = t.u;
    d.side = t.v.side;
    findRack(t.v.rack.id).devices.push(d);
    selected = { kind: 'device', rackId: t.v.rack.id, deviceId: d.id };
  });
  setStatus('');
});

svg.addEventListener('pointerdown', ev => {
  if (ev.button !== 0) return;
  const linkEl = ev.target.closest('.link');
  const devEl = ev.target.closest('.dev');
  const titleEl = ev.target.closest('.rack-title');
  if (linkEl) {
    selected = { kind: 'link', linkId: linkEl.dataset.link };
  } else if (devEl) {
    const rack = findRack(devEl.dataset.rack);
    const d = rack.devices.find(x => x.id === devEl.dataset.dev);
    const y = ev.clientY - svg.getBoundingClientRect().top;
    const now = performance.now();
    const dbl = lastClick.id === d.id && now - lastClick.t < 400;
    lastClick = dbl ? {} : { id: d.id, t: now };
    selected = { kind: 'device', rackId: rack.id, deviceId: d.id };
    ev.preventDefault();
    if (dbl) { refresh(); openDeviceView(rack, d); return; }
    drag = {
      devId: d.id, rackId: rack.id, label: d.label, height: d.height, fullDepth: d.fullDepth,
      grabRow: Math.max(0, Math.min(d.height - 1, Math.floor((y - Number(devEl.dataset.top)) / U_H))),
      sx: ev.clientX, sy: ev.clientY, moved: false, target: null,
    };
    selected = { kind: 'device', rackId: rack.id, deviceId: d.id };
    ev.preventDefault();
  } else if (titleEl) {
    selected = { kind: 'rack', rackId: titleEl.dataset.rack };
  } else {
    selected = null;
  }
  refresh();
});

// ---------- Paleta ----------
function buildPalette() {
  const root = document.getElementById('palette-list');
  const groups = {};
  CATALOG.forEach(tpl => {
    let list = groups[tpl.vendor];
    if (!list) {
      list = groups[tpl.vendor] = document.createElement('details');
      list.open = tpl.vendor === 'Ogólne';
      const sum = document.createElement('summary');
      sum.textContent = tpl.vendor;
      list.appendChild(sum);
      root.appendChild(list);
    }
    const el = document.createElement('div');
    el.className = 'pal-item';
    el.dataset.text = `${tpl.vendor} ${tpl.label} ${tpl.type}`.toLowerCase();
    el.innerHTML = `<span class="pal-swatch" style="background:${tpl.color}${tpl.accent ? ';border-left:4px solid ' + tpl.accent : ''}"></span><span>${esc(tpl.label)}</span><span class="pal-u">${tpl.height}U</span>`;
    el.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      drag = { tpl, label: tpl.label, height: tpl.height, fullDepth: tpl.fullDepth, grabRow: 0, sx: ev.clientX, sy: ev.clientY, moved: false, target: null };
    });
    list.appendChild(el);
  });
}

// szukanie w palecie: pokazuje pasujące pozycje i rozwija ich grupy
document.getElementById('palette-filter').oninput = e => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('#palette-list details').forEach(group => {
    let any = false;
    group.querySelectorAll('.pal-item').forEach(el => {
      const hit = !q || el.dataset.text.includes(q);
      el.hidden = !hit;
      any = any || hit;
    });
    group.hidden = !any;
    if (q) group.open = any;
  });
};

// ---------- Pasek narzędzi ----------
function download(name, text, mime) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.getElementById('add-rack').onclick = () => {
  const units = Math.round(Number(document.getElementById('new-units').value));
  if (!(units >= 1 && units <= 60)) return fail('Wysokość: 1–60 U');
  mutate(() => {
    const rack = { id: uid(), name: `Szafa ${state.racks.length + 1}`, units, devices: [] };
    state.racks.push(rack);
    selected = { kind: 'rack', rackId: rack.id };
  });
};
document.getElementById('undo').onclick = undo;
document.getElementById('toggle-links').onclick = () => {
  showLinks = !showLinks;
  localStorage.setItem('virtualrack.showLinks', showLinks ? '1' : '0');
  if (!showLinks && selected && selected.kind === 'link') selected = null;
  refresh();
};
document.getElementById('toggle-rear').onclick = () => {
  showRear = !showRear;
  localStorage.setItem('virtualrack.showRear', showRear ? '1' : '0');
  refresh();
};
document.getElementById('toggle-route').onclick = () => {
  routeSide = !routeSide;
  localStorage.setItem('virtualrack.routeSide', routeSide ? '1' : '0');
  refresh();
};
document.getElementById('pending-cancel').onclick = () => { pending = null; refresh(); };
document.getElementById('export-svg').onclick = () => {
  const keep = selected;
  selected = null;
  render();
  const text = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
  selected = keep;
  render();
  download('szafy.svg', text, 'image/svg+xml');
};
document.getElementById('export-json').onclick = () => download(`${state.name}.json`, JSON.stringify(state, null, 2), 'application/json');
document.getElementById('import-json').onclick = () => document.getElementById('import-file').click();
document.getElementById('import-file').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    // plik z jedną serwerownią (albo pierwsza z pliku wielu) zastępuje zawartość bieżącej
    const data = JSON.parse(await file.text());
    const next = normalize(Array.isArray(data.projects) ? data.projects[0] : data);
    if (state.racks.length && !confirm(`Zastąpić zawartość serwerowni "${state.name}" danymi z pliku?`)) return;
    mutate(() => { state.racks = next.racks; state.links = next.links; selected = null; });
  } catch (err) {
    fail('Import nieudany: ' + err.message);
  }
};

window.addEventListener('keydown', ev => {
  if (isDeviceViewOpen()) { if (ev.key === 'Escape') closeDeviceView(); return; }
  if (ev.key === 'Escape' && drag) return endDrag();
  if (ev.key === 'Escape' && pending) { pending = null; return refresh(); }
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
  if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); deleteSelected(); }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); undo(); }
});

buildPalette();
load();
