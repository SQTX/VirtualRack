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
// małe urządzenia: nie mają formatu 19", więc można je położyć tylko na półce
CATALOG.push(...SMALL_MODELS.map(m => ({ vendor: 'Małe (na półkę 19″)', type: 'small', kind: m.kind, label: m.label, height: 1, color: m.color, fullDepth: false, small: true, w: m.w })));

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
.dev.small .body{stroke-width:.8}
.dev.small.sel .body{stroke-width:2}
.dev .slabel{font-size:7.5px;font-weight:600;pointer-events:none;stroke:none}
.ghost{fill:#3b82f6;fill-opacity:.25;stroke:#3b82f6;stroke-width:1.5;pointer-events:none}
.ghost.bad{fill:#e74c3c;stroke:#e74c3c}
.link{cursor:pointer}
.link path{fill:none}
.link .lhit{fill:none;stroke:transparent;stroke-width:8;pointer-events:stroke}
.link circle.lhit{fill:transparent;pointer-events:all}
.link .halo{stroke:#fff;stroke-opacity:.75}
.link .vis{stroke-linecap:round;stroke-linejoin:round}
.link .ext{font-size:9px;font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:3px}
.room{fill:#fff;stroke:#55606b;stroke-width:3}
.tile{stroke:#e3e7eb;stroke-width:1}
.dim{font-size:11px;fill:#6b7785}
.prack{cursor:grab}
.prack .zone{fill:#3b82f6;fill-opacity:.07;stroke:#3b82f6;stroke-opacity:.35;stroke-dasharray:4 3}
.prack .foot{fill:#dfe5ea;stroke:#3e4852;stroke-width:1.5}
.prack .front{stroke:#2f6fde;stroke-width:5;stroke-linecap:round}
.prack .pname{font-size:11px;font-weight:600}
.prack .pinfo{font-size:10px;fill:#52606d}
.prack.sel .foot{stroke:#3b82f6;stroke-width:2.5}
.prack.bad .foot{fill:#f6c9c4;stroke:#e74c3c}
.rhandle{fill:#3b82f6;fill-opacity:.0;stroke:none}
.rhandle:hover,.rhandle.on{fill-opacity:.25}
.rgrip{fill:#fff;stroke:#3b82f6;stroke-width:1.5;pointer-events:none}
.plink path{fill:none;stroke-linejoin:round;stroke-linecap:round;opacity:.85}
.plink .halo{stroke:#fff;opacity:.8}
.plink text{font-size:10px;font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:3px}
.rack-title .warn{fill:#c0392b}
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
let viewMode = localStorage.getItem('virtualrack.viewMode') === 'plan' ? 'plan' : 'racks';  // szafy od frontu albo plan z góry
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
// ---------- Małe urządzenia na półkach ----------
// Małe urządzenie (d.type === 'small') leży w rack.devices jak każde inne, ale należy do półki:
// d.shelf = id półki, d.slot = pierwsze zajmowane miejsce (0..3); u / height / side przepisane z półki.
const SHELF_SLOTS = 4;
const isSmall = d => d.type === 'small';
const smallW = d => (SMALL_BY_KIND[d.kind] || { w: 1 }).w;
// podpis na małym klocku: własna etykieta, a dopóki jej nie zmieniono - krótka nazwa modelu (np. "Pi 5")
const smallName = (d, max) => { const m = SMALL_BY_KIND[d.kind]; return m && d.label === m.label && d.label.length > max ? m.short : trunc(d.label, max); };
const shelfKids = (rack, shelf) => rack.devices.filter(x => x.shelf === shelf.id);
const slotFree = (rack, shelf, slot, w, ignoreId) => slot >= 0 && slot + w <= SHELF_SLOTS
  && !shelfKids(rack, shelf).some(k => k.id !== ignoreId && slot < k.slot + smallW(k) && k.slot < slot + w);
// po przesunięciu / zmianie półki jej urządzenia idą za nią (także do innej szafy)
function syncShelf(rack, shelf, fromRack) {
  const src = fromRack || rack, kids = shelfKids(src, shelf);
  if (src !== rack) { src.devices = src.devices.filter(x => !kids.includes(x)); rack.devices.push(...kids); }
  kids.forEach(k => { k.u = shelf.u; k.height = shelf.height; k.side = shelf.side; });
}
const INFO_FIELDS = [['hostname', 'Hostname', 'text'], ['ip', 'Adres IP', 'text'], ['serial', 'Numer seryjny', 'text'],
  ['owner', 'Właściciel / opiekun', 'text'], ['warranty', 'Gwarancja do', 'date'], ['notes', 'Notatki', 'area']];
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
  // małe urządzenia bez półki (półka usunięta) znikają razem z nią
  state.racks.forEach(r => { r.devices = r.devices.filter(d => !isSmall(d) || r.devices.some(s => s.id === d.shelf && s.type === 'shelf')); });
  state.links = state.links.filter(l => [l.a, l.b].every(e => e.ext !== undefined || findDevice(e.dev)));
  if (pending && !findDevice(pending.dev)) pending = null;
}

// Punkt na rysunku szafy, w którym leży port - dokładnie tam, gdzie miniatura rysuje gniazdo.
// Przód urządzenia widać w widoku strony montażu, tył w przeciwnym.
function linkAnchor(e) {
  const f = findDevice(e.dev);
  if (!f) return null;
  const { rack, d } = f, p = dvPorts(d)[e.port];
  if (isSmall(d)) {  // kabel kończy się na środku urządzenia leżącego na półce
    const vi = views.findIndex(v => v.rack === rack && v.side === d.side), v = views[vi];
    if (!v) return null;
    return { x: slotX(v.x, d.slot) + smallW(d) * SLOT_W / 2, y: v.y + (rack.units - (d.u + d.height - 1)) * U_H + d.height * U_H / 2, vi };
  }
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
    if (d.id === ignoreId || isSmall(d)) return false;  // małe urządzenia nie zajmują własnych slotów U
    const overlap = cand.u < d.u + d.height && d.u < cand.u + cand.height;
    return overlap && (cand.fullDepth || d.fullDepth || d.side === cand.side);
  });
}

// ---------- Powiększenie widoku ----------
// Rysunek ma stałe współrzędne (viewBox); zoom zmienia tylko rozmiar elementu svg na ekranie.
const ZOOM_MIN = 0.2, ZOOM_MAX = 3;
let zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number(localStorage.getItem('virtualrack.zoom')) || 1));
let canvasW = 300, canvasH = 300;
function setCanvasSize(W, H) {
  canvasW = W; canvasH = H;
  svg.setAttribute('width', W * zoom);
  svg.setAttribute('height', H * zoom);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
}
// anchor: punkt ekranu (clientX/Y), który ma zostać w miejscu - np. kursor przy kółku myszy
function setZoom(z, anchor) {
  const stage = document.getElementById('stage'), r = svg.getBoundingClientRect();
  z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));
  const ax = anchor ? anchor.x : stage.getBoundingClientRect().left + stage.clientWidth / 2;
  const ay = anchor ? anchor.y : stage.getBoundingClientRect().top + stage.clientHeight / 2;
  const px = (ax - r.left) / zoom, py = (ay - r.top) / zoom;  // punkt rysunku pod kotwicą
  zoom = z;
  localStorage.setItem('virtualrack.zoom', String(z));
  setCanvasSize(canvasW, canvasH);
  const r2 = svg.getBoundingClientRect();
  stage.scrollLeft += r2.left + px * zoom - ax;
  stage.scrollTop += r2.top + py * zoom - ay;
  document.getElementById('zoom-val').textContent = Math.round(zoom * 100) + '%';
}
// dobiera powiększenie tak, żeby cały rysunek (wszystkie szafy albo plan) zmieścił się w oknie
function zoomFit() {
  const stage = document.getElementById('stage');
  setZoom(Math.min((stage.clientWidth - 8) / canvasW, (stage.clientHeight - 8) / canvasH));
  stage.scrollLeft = 0; stage.scrollTop = 0;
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
// miejsca na półce: obszar miniatury klocka podzielony na SHELF_SLOTS części
const SLOT_W = (RACK_W - 2 - LBL_W - 4) / SHELF_SLOTS;
const slotX = (sx, slot) => sx + 1 + LBL_W + slot * SLOT_W;
function smallSvg(rack, d, sx, top) {
  const y = top + (rack.units - (d.u + d.height - 1)) * U_H, h = d.height * U_H;
  const x = slotX(sx, d.slot) + 1, w = smallW(d) * SLOT_W - 2;
  const sel = selected && selected.kind === 'device' && selected.deviceId === d.id;
  return `<g class="dev small${isDark(d.color) ? ' dark' : ''}${sel ? ' sel' : ''}" data-rack="${esc(rack.id)}" data-dev="${esc(d.id)}" data-top="${y}"><title>${esc(d.label)}</title>`
    + `<rect class="body" x="${x}" y="${y + 3}" width="${w}" height="${h - 6}" rx="2" fill="${esc(d.color)}"/>`
    + `<text class="slabel" x="${x + w / 2}" y="${y + h / 2 + 3}" text-anchor="middle" fill="${isDark(d.color) ? '#fff' : '#1f2933'}">${esc(smallName(d, Math.max(3, Math.floor(w / 4.6))))}</text></g>`;
}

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

// czy tył urządzenia widać w przeciwnym widoku: zawsze przy pełnej głębokości, a przy połowie -
// gdy nic innego nie jest zamontowane w tych slotach po drugiej stronie (wtedy widać tamto urządzenie).
// Cień urządzenia o połowie głębokości nie blokuje slotu: nadal można tam coś zamontować.
function backVisible(rack, d) {
  if (d.fullDepth) return true;
  const opp = d.side === 'front' ? 'rear' : 'front';
  return canPlace(rack, { u: d.u, height: d.height, side: opp, fullDepth: false }, d.id);
}

// ---------- Bilans szafy: moc i waga ----------
// Szacunki [W, W na kolejne U, kg, kg na kolejne U] używane, dopóki urządzenie nie ma wpisanej własnej wartości.
const TYPE_EST = {
  server: [350, 150, 18, 9], storage: [400, 200, 26, 12], switch: [60, 40, 5, 3], router: [80, 60, 6, 4],
  firewall: [100, 80, 6, 5], ups: [0, 0, 28, 14], pdu: [0, 0, 3, 1], strip: [0, 0, 2, 1], ats: [10, 0, 5, 2],
  kvm: [40, 0, 10, 3], cooling: [60, 40, 4, 2], monitor: [15, 0, 3, 1], rpi: [30, 0, 3, 1], modem: [15, 0, 2, 1],
  patch: [0, 0, 2, 1], organizer: [0, 0, 1, 1], shelf: [0, 0, 3, 1], blank: [0, 0, 0.5, 0.5],
};
const estOf = d => {
  if (isSmall(d) && SMALL_BY_KIND[d.kind]) return { power: SMALL_BY_KIND[d.kind].power, weight: SMALL_BY_KIND[d.kind].weight };
  const e = TYPE_EST[d.type] || [0, 0, 1, 1], k = d.height - 1;
  return { power: e[0] + e[1] * k, weight: e[2] + e[3] * k };
};
const devPower = d => (d.power != null ? d.power : estOf(d).power);
const devWeight = d => (d.weight != null ? d.weight : estOf(d).weight);
const DEFAULT_POWER_LIMIT = 3680;  // jedna listwa 16 A / 230 V
function rackStats(rack) {
  const used = new Set();
  rack.devices.forEach(d => { if (!isSmall(d)) for (let u = d.u; u < d.u + d.height; u++) used.add(u); });
  return {
    usedU: used.size, freeU: rack.units - used.size,
    power: rack.devices.reduce((n, d) => n + devPower(d), 0),
    weight: Math.round(rack.devices.reduce((n, d) => n + devWeight(d), 0) * 10) / 10,
    estimated: rack.devices.filter(d => d.power == null || d.weight == null).length,
    powerLimit: rack.powerLimit || DEFAULT_POWER_LIMIT, maxWeight: rack.maxWeight || 0,
  };
}
const rackOver = rack => { const st = rackStats(rack); return st.power > st.powerLimit || (st.maxWeight && st.weight > st.maxWeight); };
const meter = (val, max, unit) => {
  const pct = max ? Math.min(100, Math.round(val / max * 100)) : 0, over = max && val > max;
  return `<div class="meter${over ? ' over' : ''}"><i style="width:${pct}%"></i></div><small>${val} ${unit}${max ? ` z ${max} ${unit} (${Math.round(val / max * 100)}%)` : ''}</small>`;
};

// ---------- Szacowana długość kabla ----------
// W tej samej szafie: różnica wysokości + 60 cm na dojście do kanału bocznego.
// Między szafami: w górę do koryta nad szafą (20 cm nad dachem), korytem wzdłuż osi planu i w dół; +10% zapasu.
const U_CM = 4.445;
const planCenter = rack => { const b = planBox(rack.plan); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
function linkLength(l) {
  if (l.length) return l.length;
  if (l.b.ext !== undefined) return null;
  const A = findDevice(l.a.dev), B = findDevice(l.b.dev);
  if (!A || !B) return null;
  const yOf = f => (f.d.u - 1 + f.d.height / 2) * U_CM;
  let cm;
  if (A.rack === B.rack) cm = Math.abs(yOf(A) - yOf(B)) + 60;
  else {
    ensurePlans();
    const up = f => f.rack.units * U_CM + 20 - yOf(f) + 30;
    const ca = planCenter(A.rack), cb = planCenter(B.rack);
    cm = up(A) + up(B) + Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y);
  }
  return Math.ceil(cm * 1.1 / 50) / 2;  // w metrach, w górę do 0,5 m
}
const lengthText = l => { const m = linkLength(l); return m == null ? '' : `${l.length ? '' : '~'}${String(m).replace('.', ',')} m`; };

// kable między szafami na planie: wiązka na parę szaf, prowadzona korytem pod kątem prostym
function planLinksSvg(ox, oy) {
  const pairs = new Map();
  for (const l of state.links) {
    if (l.b.ext !== undefined) continue;
    const A = findDevice(l.a.dev), B = findDevice(l.b.dev);
    if (!A || !B || A.rack === B.rack) continue;
    const key = [A.rack.id, B.rack.id].sort().join('|');
    if (!pairs.has(key)) pairs.set(key, { a: A.rack, b: B.rack, links: [] });
    pairs.get(key).links.push(l);
  }
  let o = '', i = 0;
  for (const { a, b, links } of pairs.values()) {
    const ca = planCenter(a), cb = planCenter(b), off = ((i++ % 5) - 2) * 6;
    const ax = ox + ca.x * PLAN_S, ay = oy + ca.y * PLAN_S + off, bx = ox + cb.x * PLAN_S + off, by = oy + cb.y * PLAN_S;
    const path = `M${ax} ${ay}H${bx}V${by}`;
    const colors = new Set(links.map(linkColor)), color = colors.size === 1 ? [...colors][0] : '#52606d';
    const w = Math.min(7, 1.5 + links.length);
    const longest = Math.max(...links.map(l => linkLength(l) || 0));
    const [tx, ty] = Math.abs(ax - bx) > 40 ? [(ax + bx) / 2, ay - 5] : [bx + 6, (ay + by) / 2];
    o += `<g class="plink"><title>${esc(`${a.name} ↔ ${b.name}\n` + links.map(l => `${l.name ? l.name + ': ' : ''}${endText(l.a)} ↔ ${endText(l.b)} · ${cableOf(l.type).name} · ${lengthText(l)}`).join('\n'))}</title>`
      + `<path class="halo" d="${path}" stroke-width="${w + 3}"/><path d="${path}" stroke="${color}" stroke-width="${w}"/>`
      + `<circle cx="${ax}" cy="${ay}" r="4" fill="${color}" stroke="#fff"/><circle cx="${bx}" cy="${by}" r="4" fill="${color}" stroke="#fff"/>`
      + `<text x="${tx}" y="${ty}" text-anchor="${Math.abs(ax - bx) > 40 ? 'middle' : 'start'}">${links.length}× · do ${String(longest).replace('.', ',')} m</text></g>`;
  }
  return o;
}

// ---------- Plan pomieszczenia (widok z góry) ----------
// Wymiary w cm. rack.plan = {x, y, rot, w, d}: x,y - lewy górny róg obrysu, rot - 0/90/180/270
// (0 = front szafy skierowany w dół rysunku), w/d - szerokość i głębokość szafy.
const PLAN_S = 1.4, PLAN_PAD = 46, TILE = 60, SNAP = 10, ZONE = 60;
const DEFAULT_ROOM = { w: 600, d: 480 };
const roomOf = () => state.room || DEFAULT_ROOM;
const planBox = p => (p.rot % 180 ? { x: p.x, y: p.y, w: p.d, h: p.w } : { x: p.x, y: p.y, w: p.w, h: p.d });
const boxesHit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const planFree = (rack, p) => !state.racks.some(r => r !== rack && r.plan && boxesHit(planBox(p), planBox(r.plan)));
function clampPlan(p) {
  const room = roomOf(), b = planBox(p);
  p.x = Math.max(0, Math.min(room.w - b.w, p.x));
  p.y = Math.max(0, Math.min(room.d - b.h, p.y));
  return p;
}
// szafy bez pozycji ustawia w rzędach (bok w bok, między rzędami korytarz 120 cm)
function ensurePlans() {
  const room = roomOf();
  state.racks.forEach(rack => {
    if (rack.plan) return;
    const p = { x: 0, y: 0, rot: 0, w: 60, d: 100 };
    search:
    for (let y = TILE; y + p.d <= room.d || y === TILE; y += p.d + 120)
      for (let x = TILE; x + p.w <= room.w; x += p.w) {
        p.x = x; p.y = y;
        if (planFree(rack, p)) break search;
      }
    rack.plan = clampPlan(p);
  });
}

function renderPlan() {
  ensurePlans();
  const room = roomOf(), S = PLAN_S, ox = PLAN_PAD, oy = PLAN_PAD;
  views = [];
  let out = `<style>${SVG_CSS}</style><rect class="room" x="${ox}" y="${oy}" width="${room.w * S}" height="${room.d * S}"/>`;
  for (let x = TILE; x < room.w; x += TILE) out += `<line class="tile" x1="${ox + x * S}" y1="${oy}" x2="${ox + x * S}" y2="${oy + room.d * S}"/>`;
  for (let y = TILE; y < room.d; y += TILE) out += `<line class="tile" x1="${ox}" y1="${oy + y * S}" x2="${ox + room.w * S}" y2="${oy + y * S}"/>`;
  out += `<text class="dim" x="${ox + room.w * S / 2}" y="${oy - 12}" text-anchor="middle">${(room.w / 100).toFixed(1)} m</text>`
    + `<text class="dim" x="${ox - 12}" y="${oy + room.d * S / 2}" text-anchor="middle" transform="rotate(-90 ${ox - 12} ${oy + room.d * S / 2})">${(room.d / 100).toFixed(1)} m</text>`
    + `<text class="dim" x="${ox}" y="${oy + room.d * S + 18}">Kratka = płyta ${TILE} × ${TILE} cm · niebieska krawędź = front szafy · przerywana strefa = miejsce serwisowe</text>`;
  state.racks.forEach(rack => {
    const p = rack.plan, b = planBox(p);
    const x = ox + b.x * S, y = oy + b.y * S, w = b.w * S, h = b.h * S, z = ZONE * S;
    const front = { 0: [x, y + h, x + w, y + h], 90: [x, y, x, y + h], 180: [x, y, x + w, y], 270: [x + w, y, x + w, y + h] }[p.rot];
    const zone = { 0: [x, y + h, w, z], 90: [x - z, y, z, h], 180: [x, y - z, w, z], 270: [x + w, y, z, h] }[p.rot];
    const sel = selected && selected.kind === 'rack' && selected.rackId === rack.id;
    const temp = (rack.sensors || []).find(sn => sn.type === 'temp' && sn.value);
    const chars = Math.max(4, Math.floor(w / 6.5));
    out += `<g class="prack${sel ? ' sel' : ''}${planFree(rack, p) ? '' : ' bad'}" data-rack="${esc(rack.id)}">`
      + `<rect class="zone" x="${zone[0]}" y="${zone[1]}" width="${zone[2]}" height="${zone[3]}"/>`
      + `<rect class="foot" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`
      + `<line class="front" x1="${front[0]}" y1="${front[1]}" x2="${front[2]}" y2="${front[3]}"/>`
      + `<text class="pname" x="${x + w / 2}" y="${y + h / 2 - 4}" text-anchor="middle">${esc(trunc(rack.name, chars))}</text>`
      + `<text class="pinfo" x="${x + w / 2}" y="${y + h / 2 + 9}" text-anchor="middle">${rack.units}U · ${rack.devices.length} urz.</text>`
      + (temp ? `<text class="pinfo" x="${x + w / 2}" y="${y + h / 2 + 22}" text-anchor="middle">${esc(sensorText(temp))}</text>` : '')
      + '</g>';
  });
  if (showLinks) out += planLinksSvg(ox, oy);
  // uchwyty do zmiany rozmiaru pomieszczenia: prawa i dolna ściana oraz narożnik
  const rx = ox + room.w * S, ry = oy + room.d * S, on = m => (drag && drag.room === m ? ' on' : '');
  out += `<rect class="rhandle${on('w')}" data-h="w" x="${rx - 6}" y="${oy}" width="12" height="${room.d * S - 8}" style="cursor:ew-resize"/>`
    + `<rect class="rhandle${on('d')}" data-h="d" x="${ox}" y="${ry - 6}" width="${room.w * S - 8}" height="12" style="cursor:ns-resize"/>`
    + `<rect class="rhandle${on('wd')}" data-h="wd" x="${rx - 9}" y="${ry - 9}" width="18" height="18" style="cursor:nwse-resize"/>`
    + `<rect class="rgrip" x="${rx - 5}" y="${ry - 5}" width="10" height="10" rx="2"/>`
    + `<rect class="rgrip" x="${rx - 3}" y="${oy + room.d * S / 2 - 12}" width="6" height="24" rx="3"/>`
    + `<rect class="rgrip" x="${ox + room.w * S / 2 - 12}" y="${ry - 3}" width="24" height="6" rx="3"/>`;
  const W = PLAN_PAD * 2 + room.w * S, H = PLAN_PAD * 2 + room.d * S;
  setCanvasSize(W, H);
  svg.innerHTML = out;
}

function render() {
  if (viewMode === 'plan') return renderPlan();
  const n = state.racks.length, BLOCK_W = blockW();
  const maxU = n ? Math.max(...state.racks.map(r => r.units)) : 0;
  views = [];
  let out = `<style>${SVG_CSS}${getMiniCss()}</style>`;
  state.racks.forEach((rack, i) => {
    const bx = PAD + i * (BLOCK_W + RACK_GAP);
    const sensors = rack.sensors || [];
    const top = PAD + TITLE_H + (maxU - rack.units) * U_H;
    const h = rack.units * U_H;
    const selR = selected && selected.kind === 'rack' && selected.rackId === rack.id;
    out += `<g class="rack-title${selR ? ' sel' : ''}" data-rack="${esc(rack.id)}">`
      + `<rect x="${bx + GUT - 6}" y="${top - TITLE_H + 6}" width="${BLOCK_W - GUT + 12}" height="28" rx="4"/>`
      + `<text x="${bx + GUT + (BLOCK_W - GUT) / 2}" y="${top - TITLE_H + 25}" text-anchor="middle"${rackOver(rack) ? ' class="warn"' : ''}>${rackOver(rack) ? '⚠ ' : ''}${esc(rack.name)} · ${rack.units}U</text>`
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
        if (!isSmall(d) && (d.side === side || backVisible(rack, d))) out += deviceSvg(rack, d, side, sx, top);
      });
      rack.devices.forEach(d => { if (isSmall(d) && d.side === side) out += smallSvg(rack, d, sx, top); });
    });
  });
  if (showLinks) out += linksSvg();
  out += `<rect id="ghost" class="ghost" visibility="hidden" rx="2"/>`;
  const W = Math.max(PAD * 2 + n * BLOCK_W + Math.max(0, n - 1) * RACK_GAP, 300);
  const H = PAD * 2 + TITLE_H + maxU * U_H + (routeSide ? 34 : 0);
  setCanvasSize(W, H);
  svg.innerHTML = out;
}

// ---------- Panel właściwości ----------
function renderProps() {
  if (!selected && viewMode === 'plan') {
    const room = roomOf();
    propsBody.innerHTML = `<h2>Pomieszczenie</h2>
      <label class="field row"><span>Szerokość</span><input id="p-room-w" type="number" min="1.2" max="60" step="0.1" value="${room.w / 100}"> m</label>
      <label class="field row"><span>Głębokość</span><input id="p-room-d" type="number" min="1.2" max="60" step="0.1" value="${room.d / 100}"> m</label>
      <p class="hint">Rozmiar zmienisz też myszą: złap prawą lub dolną ścianę albo narożnik.<br><br>Przeciągnij szafę, żeby ją ustawić (skok ${SNAP} cm).<br>Kable między szafami pokazuje przycisk „Połączenia".<br>R – obróć zaznaczoną szafę o 90°<br>Dwuklik – przejdź do widoku szafy<br>Szafy: ${state.racks.length}</p>`;
    const setRoom = key => e => {
      const v = Math.round(Number(e.target.value) * 100);
      if (!(v >= 120 && v <= 6000)) return fail('Wymiar pomieszczenia: 1,2–60 m');
      mutate(() => { state.room = { ...roomOf(), [key]: v }; state.racks.forEach(r => r.plan && clampPlan(r.plan)); });
    };
    document.getElementById('p-room-w').onchange = setRoom('w');
    document.getElementById('p-room-d').onchange = setRoom('d');
    return;
  }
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
      ${l.b.ext === undefined ? `<label class="field row"><span>Długość</span><input id="p-llen" type="number" min="0" step="0.5" placeholder="${linkLength({ ...l, length: 0 })}" value="${l.length || ''}"> m</label>
      <p class="hint">Puste = szacunek z położenia urządzeń i szaf na planie (z 10% zapasu).</p>` : ''}
      <div class="field row"><span>Kolor</span><input id="p-lcolor" type="color" value="${esc(linkColor(l))}">
        <button id="p-lcolor-reset"${l.color ? '' : ' disabled'} title="Wróć do koloru rodzaju kabla">Domyślny</button></div>
      <button id="p-del" class="danger">Usuń połączenie</button>`;
    document.getElementById('p-ltype').onchange = e => mutate(() => { l.type = e.target.value; });
    if (document.getElementById('p-llen')) document.getElementById('p-llen').onchange = e => mutate(() => {
      const v = Math.round(Number(e.target.value) * 10) / 10;
      if (v > 0) l.length = v; else delete l.length;
    });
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
    const st = rackStats(rack);
    propsBody.innerHTML = `
      <label class="field"><span>Nazwa szafy</span><input id="p-name" type="text" value="${esc(rack.name)}"></label>
      <label class="field row"><span>Wysokość</span><input id="p-units" type="number" min="1" max="60" value="${rack.units}"> U</label>
      <button id="p-del" class="danger">Usuń szafę</button>
      <h2 class="sub">Bilans szafy</h2>
      <div class="bal"><span>Miejsce</span>${meter(st.usedU, rack.units, 'U')}</div>
      <div class="bal"><span>Pobór mocy</span>${meter(st.power, st.powerLimit, 'W')}</div>
      <div class="bal"><span>Waga sprzętu</span>${meter(st.weight, st.maxWeight, 'kg')}</div>
      <label class="field row"><span>Limit mocy</span><input id="p-plimit" type="number" min="0" step="10" placeholder="${DEFAULT_POWER_LIMIT}" value="${rack.powerLimit || ''}"> W</label>
      <label class="field row"><span>Nośność</span><input id="p-wlimit" type="number" min="0" step="10" placeholder="brak" value="${rack.maxWeight || ''}"> kg</label>
      <p class="hint">Urządzeń: ${rack.devices.length}, wolne: ${st.freeU} U.${st.estimated ? ` ${st.estimated} z nich ma moc lub wagę szacowaną z typu – wpisz dokładne wartości we właściwościach urządzenia.` : ''}</p>
      <h2 class="sub">Czujniki</h2>
      <div id="p-sensors">${(rack.sensors || []).map(sn => `<div class="sensor" data-id="${esc(sn.id)}">
        <span>${esc(SENSOR_TYPES[sn.type].name)}</span>
        <input type="text" maxlength="12" value="${esc(sn.value)}" placeholder="—"><small>${esc(SENSOR_TYPES[sn.type].unit)}</small>
        <button title="Usuń czujnik">✕</button></div>`).join('')}</div>
      <div class="field row"><select id="p-sensor-type">${Object.entries(SENSOR_TYPES).map(([k, t]) => `<option value="${k}">${esc(t.name)}</option>`).join('')}</select>
        <button id="p-sensor-add">Dodaj</button></div>
      <p class="hint">Wartość wpisujesz ręcznie. Pokazuje się nad szafą.</p>
      <h2 class="sub">Na planie pomieszczenia</h2>
      <label class="field row"><span>Szerokość</span><select id="p-pw">${[60, 80].map(v => `<option value="${v}"${(rack.plan ? rack.plan.w : 60) === v ? ' selected' : ''}>${v} cm</option>`).join('')}</select></label>
      <label class="field row"><span>Głębokość</span><select id="p-pd">${[60, 80, 100, 120].map(v => `<option value="${v}"${(rack.plan ? rack.plan.d : 100) === v ? ' selected' : ''}>${v} cm</option>`).join('')}</select></label>
      <button id="p-rot">Obróć o 90°</button>`;
    const setPlan = patch => {
      ensurePlans();
      const next = clampPlan({ ...rack.plan, ...patch });
      if (!planFree(rack, next)) return fail('Szafa nachodziłaby na inną – najpierw ją odsuń');
      mutate(() => { rack.plan = next; });
    };
    document.getElementById('p-pw').onchange = e => setPlan({ w: Number(e.target.value) });
    document.getElementById('p-pd').onchange = e => setPlan({ d: Number(e.target.value) });
    document.getElementById('p-rot').onclick = () => rotateRack(rack);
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
    const setLimit = key => e => mutate(() => {
      const v = Math.round(Number(e.target.value));
      if (v > 0) rack[key] = v; else delete rack[key];
    });
    document.getElementById('p-plimit').onchange = setLimit('powerLimit');
    document.getElementById('p-wlimit').onchange = setLimit('maxWeight');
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
  const info = d.info || {};
  propsBody.innerHTML = `
    <label class="field"><span>Etykieta</span><input id="p-label" type="text" value="${esc(d.label)}"></label>
    ${isSmall(d) ? `<p class="hint">Małe urządzenie (nie 19″) – leży na półce „${esc((rack.devices.find(x => x.id === d.shelf) || {}).label || '?')}”, miejsce ${d.slot + 1}${smallW(d) > 1 ? '–' + (d.slot + smallW(d)) : ''} z ${SHELF_SLOTS}. Przeciągnij, żeby przenieść na inne miejsce lub inną półkę.</p>` : `
    <label class="field row"><span>Pozycja (dolny U)</span><input id="p-u" type="number" min="1" max="${rack.units}" value="${d.u}"></label>
    <label class="field row"><span>Wysokość</span><input id="p-h" type="number" min="1" max="${rack.units}" value="${d.height}"> U</label>
    <label class="field"><span>Strona montażu</span><select id="p-side">
      <option value="front"${d.side === 'front' ? ' selected' : ''}>Przód</option>
      <option value="rear"${d.side === 'rear' ? ' selected' : ''}>Tył</option></select></label>
    <label class="field row"><input id="p-full" type="checkbox"${d.fullDepth ? ' checked' : ''}><span>Pełna głębokość (zajmuje przód i tył)</span></label>`}
    ${d.type === 'shelf' ? `<p class="hint">Na półce: ${shelfKids(rack, d).length ? shelfKids(rack, d).map(k => esc(k.label)).join(', ') : 'pusto'}. Mieści ${SHELF_SLOTS} małe urządzenia – przeciągnij je z grupy „Małe (na półkę 19″)”.</p>` : ''}
    <label class="field row"><span>Kolor</span><input id="p-color" type="color" value="${esc(d.color)}"></label>
    <p class="hint">Szafa: ${esc(rack.name)} · U${d.u}${d.height > 1 ? '–U' + (d.u + d.height - 1) : ''}</p>
    <button id="p-view">Widok fizyczny / porty</button>
    <button id="p-del" class="danger">Usuń urządzenie</button>
    <h2 class="sub">Moc i waga</h2>
    <label class="field row"><span>Pobór mocy</span><input id="p-power" type="number" min="0" step="5" placeholder="${estOf(d).power}" value="${d.power != null ? d.power : ''}"> W</label>
    <label class="field row"><span>Waga</span><input id="p-weight" type="number" min="0" step="0.5" placeholder="${estOf(d).weight}" value="${d.weight != null ? d.weight : ''}"> kg</label>
    <p class="hint">Puste = szacunek dla typu urządzenia (szary podpowiedź w polu).</p>
    <h2 class="sub">Inwentarz</h2>
    <div id="p-info">${INFO_FIELDS.map(([k, name, type]) => `<label class="field"><span>${name}</span>${type === 'area'
      ? `<textarea data-k="${k}" rows="3" maxlength="1000">${esc(info[k] || '')}</textarea>`
      : `<input data-k="${k}" type="${type}" maxlength="120" value="${esc(info[k] || '')}">`}</label>`).join('')}</div>
    ${info.warranty && info.warranty < new Date().toISOString().slice(0, 10) ? '<p class="hint err">Gwarancja wygasła.</p>' : ''}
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
    mutate(() => { Object.assign(d, patch); if (d.type === 'shelf') syncShelf(rack, d); });
  };
  const setNum = key => e => mutate(() => {
    const v = e.target.value.trim() === '' ? NaN : Math.round(Number(e.target.value) * 10) / 10;
    if (v >= 0) d[key] = v; else delete d[key];
  });
  document.getElementById('p-power').onchange = setNum('power');
  document.getElementById('p-weight').onchange = setNum('weight');
  document.getElementById('p-info').onchange = e => {
    const k = e.target.dataset.k;
    if (k) mutate(() => {
      const next = { ...(d.info || {}) }, v = e.target.value.trim();
      if (v) next[k] = v; else delete next[k];
      if (Object.keys(next).length) d.info = next; else delete d.info;
    });
  };
  document.getElementById('p-label').onchange = e => mutate(() => { d.label = e.target.value.trim() || d.label; });
  if (!isSmall(d)) {
    document.getElementById('p-u').onchange = e => tryChange({ u: Math.round(Number(e.target.value)) || 0 });
    document.getElementById('p-h').onchange = e => tryChange({ height: Math.max(1, Math.round(Number(e.target.value)) || 1) });
    document.getElementById('p-side').onchange = e => tryChange({ side: e.target.value });
    document.getElementById('p-full').onchange = e => tryChange({ fullDepth: e.target.checked });
  }
  document.getElementById('p-color').onchange = e => mutate(() => { d.color = e.target.value; });
  document.getElementById('p-view').onclick = () => openDeviceView(rack, d);
  document.getElementById('p-del').onclick = deleteSelected;
}

function rotateRack(rack) {
  ensurePlans();
  const next = clampPlan({ ...rack.plan, rot: (rack.plan.rot + 90) % 360 });
  if (!planFree(rack, next)) return fail('Po obrocie szafa nachodziłaby na inną – najpierw ją odsuń');
  mutate(() => { rack.plan = next; });
}

function fail(msg) { setStatus(msg, true); refresh(); }
function refresh() {
  render();
  renderProps();
  document.getElementById('pending').hidden = !pending;
  if (pending) document.getElementById('pending-text').textContent = `Łączenie: ${endText(pending)} · ${cableOf(pending.type).name} → kliknij port docelowy`;
  renderProjects();
  document.getElementById('toggle-plan').classList.toggle('on', viewMode === 'plan');
  document.body.classList.toggle('plan-mode', viewMode === 'plan');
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
      ...(r.plan && typeof r.plan === 'object' ? {
        plan: {
          x: Math.max(0, Math.round(Number(r.plan.x)) || 0), y: Math.max(0, Math.round(Number(r.plan.y)) || 0),
          rot: [0, 90, 180, 270].includes(r.plan.rot) ? r.plan.rot : 0,
          w: [60, 80].includes(r.plan.w) ? r.plan.w : 60, d: [60, 80, 100, 120].includes(r.plan.d) ? r.plan.d : 100,
        },
      } : {}),
      ...(Number(r.powerLimit) > 0 ? { powerLimit: Math.round(Number(r.powerLimit)) } : {}),
      ...(Number(r.maxWeight) > 0 ? { maxWeight: Math.round(Number(r.maxWeight)) } : {}),
      ...(Array.isArray(r.sensors) ? {
        sensors: r.sensors.filter(x => x && SENSOR_TYPES[x.type])
          .map(x => ({ id: String(x.id || uid()), type: x.type, value: String(x.value == null ? '' : x.value).slice(0, 12) })),
      } : {}),
      devices: (Array.isArray(r.devices) ? r.devices : []).map(d => ({
        id: String(d.id || uid()),
        type: String(d.type || 'blank'),
        ...(d.type === 'small' ? { kind: SMALL_BY_KIND[d.kind] ? d.kind : 'rpi5', shelf: String(d.shelf), slot: Math.min(SHELF_SLOTS - 1, Math.max(0, Math.round(Number(d.slot)) || 0)) } : {}),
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
        ...(d.power != null && Number(d.power) >= 0 ? { power: Math.round(Number(d.power) * 10) / 10 } : {}),
        ...(d.weight != null && Number(d.weight) >= 0 ? { weight: Math.round(Number(d.weight) * 10) / 10 } : {}),
        ...(d.info && typeof d.info === 'object' ? {
          info: Object.fromEntries(INFO_FIELDS.filter(([k]) => typeof d.info[k] === 'string' && d.info[k].trim())
            .map(([k, , type]) => [k, d.info[k].trim().slice(0, type === 'area' ? 1000 : 120)])),
        } : {}),
        ...(d.leds && typeof d.leds === 'object' ? {
          leds: Object.fromEntries(Object.entries(d.leds).filter(([, v]) => LED_STATES.includes(v))),
        } : {}),
      })),
    }));
  // małe urządzenia: tylko na istniejącej półce w tej samej szafie; pozycję biorą z półki
  racks.forEach(r => {
    r.devices = r.devices.filter(d => {
      if (d.type !== 'small') return true;
      const shelf = r.devices.find(s => s.id === d.shelf && s.type === 'shelf');
      if (shelf) Object.assign(d, { u: shelf.u, height: shelf.height, side: shelf.side, fullDepth: false });
      return !!shelf;
    });
  });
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
      ...(Number(l.length) > 0 ? { length: Math.round(Number(l.length) * 10) / 10 } : {}),
    }));
  const dim = v => Math.min(6000, Math.max(120, Math.round(Number(v)) || 0));
  const room = data.room && typeof data.room === 'object' ? { room: { w: dim(data.room.w), d: dim(data.room.d) } } : {};
  return { id: String(data.id || uid()), name: String(data.name || 'Serwerownia 1').slice(0, 60), ...room, racks, links };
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
  const x = (ev.clientX - r.left) / zoom, y = (ev.clientY - r.top) / zoom;
  const v = views.find(v => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h);
  if (!v || drag.height > v.rack.units) return null;
  if (drag.small) {  // małe urządzenie: trzeba trafić w półkę zamontowaną po tej stronie
    const row = Math.floor((y - v.y) / U_H), u = v.rack.units - row;
    const shelf = v.rack.devices.find(s => s.type === 'shelf' && s.side === v.side && u >= s.u && u < s.u + s.height);
    const slot = Math.max(0, Math.min(SHELF_SLOTS - drag.w, Math.floor((x - slotX(v.x, 0)) / SLOT_W - (drag.w - 1) / 2)));
    return { v, u, row, small: true, shelf, slot, ok: !!shelf && slotFree(v.rack, shelf, slot, drag.w, drag.devId) };
  }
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

// rozmiar pomieszczenia przy ciągnięciu ściany: skok 10 cm, nie mniej niż zajmują szafy
function roomTarget(ev) {
  const fit = key => Math.max(120, ...state.racks.filter(r => r.plan).map(r => { const b = planBox(r.plan); return key === 'w' ? b.x + b.w : b.y + b.h; }));
  const dim = (key, start, delta) => Math.min(6000, Math.max(fit(key), Math.round((start + delta / PLAN_S / zoom) / SNAP) * SNAP));
  return {
    w: drag.room.includes('w') ? dim('w', drag.w0, ev.clientX - drag.sx) : drag.w0,
    d: drag.room.includes('d') ? dim('d', drag.d0, ev.clientY - drag.sy) : drag.d0,
  };
}

// pozycja szafy na planie wynikająca z położenia kursora (ze skokiem i w granicach pomieszczenia)
function planTarget(ev) {
  const rack = findRack(drag.rackId);
  const p = clampPlan({
    ...rack.plan,
    x: Math.round((drag.px + (ev.clientX - drag.sx) / PLAN_S / zoom) / SNAP) * SNAP,
    y: Math.round((drag.py + (ev.clientY - drag.sy) / PLAN_S / zoom) / SNAP) * SNAP,
  });
  return { rack, p, ok: planFree(rack, p) };
}

window.addEventListener('pointermove', ev => {
  if (!drag) return;
  if (!drag.moved) {
    if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
    drag.moved = true;
    document.body.classList.add('dragging');
  }
  if (drag.room) {
    state.room = roomTarget(ev);
    renderPlan();
    dragTag.hidden = false;
    dragTag.textContent = `Pomieszczenie: ${(state.room.w / 100).toFixed(1)} × ${(state.room.d / 100).toFixed(1)} m`;
    dragTag.style.left = ev.clientX + 14 + 'px';
    dragTag.style.top = ev.clientY + 14 + 'px';
    return;
  }
  if (drag.plan) {
    const t = planTarget(ev), el = svg.querySelector(`.prack[data-rack="${CSS.escape(drag.rackId)}"]`);
    if (el) {
      el.setAttribute('transform', `translate(${(t.p.x - drag.px) * PLAN_S},${(t.p.y - drag.py) * PLAN_S})`);
      el.classList.toggle('bad', !t.ok);
    }
    dragTag.hidden = false;
    dragTag.textContent = `${t.rack.name}: ${(t.p.x / 100).toFixed(1)} m × ${(t.p.y / 100).toFixed(1)} m${t.ok ? '' : ' (zajęte)'}`;
    dragTag.style.left = ev.clientX + 14 + 'px';
    dragTag.style.top = ev.clientY + 14 + 'px';
    return;
  }
  const t = locate(ev);
  drag.target = t;
  const ghost = document.getElementById('ghost');
  if (t) {
    const onShelf = t.small && t.shelf;
    ghost.setAttribute('x', onShelf ? slotX(t.v.x, t.slot) + 1 : t.v.x + 1);
    ghost.setAttribute('y', onShelf ? t.v.y + (t.v.rack.units - (t.shelf.u + t.shelf.height - 1)) * U_H + 1 : t.v.y + t.row * U_H + 1);
    ghost.setAttribute('width', onShelf ? drag.w * SLOT_W - 2 : RACK_W - 2);
    ghost.setAttribute('height', (onShelf ? t.shelf.height : drag.height) * U_H - 2);
    ghost.setAttribute('class', 'ghost' + (t.ok ? '' : ' bad'));
    ghost.setAttribute('visibility', 'visible');
  } else {
    ghost.setAttribute('visibility', 'hidden');
  }
  dragTag.hidden = false;
  dragTag.textContent = !t ? drag.label
    : t.small ? `${drag.label} → ${t.shelf ? `${t.v.rack.name}, półka „${t.shelf.label}”, miejsce ${t.slot + 1}${t.ok ? '' : ' (zajęte)'}` : 'najpierw wstaw półkę 19″ – to urządzenie nie ma formatu rack'}`
      : `${drag.label} → ${t.v.rack.name}, ${SIDE_LABEL[t.v.side].toLowerCase()}, U${t.u}${t.ok ? '' : ' (zajęte)'}`;
  dragTag.style.left = ev.clientX + 14 + 'px';
  dragTag.style.top = ev.clientY + 14 + 'px';
});

window.addEventListener('pointercancel', () => { if (drag) endDrag(); });
window.addEventListener('dragstart', ev => ev.preventDefault());

window.addEventListener('pointerup', ev => {
  if (!drag) return;
  const dr = drag;
  const moved = dr.moved || Math.hypot(ev.clientX - dr.sx, ev.clientY - dr.sy) >= 4;
  if (dr.room) {
    const next = moved ? roomTarget(ev) : { w: dr.w0, d: dr.d0 };
    endDrag();
    if (dr.hadRoom) state.room = { w: dr.w0, d: dr.d0 }; else delete state.room;  // stan sprzed ciągnięcia, żeby Cofnij działało
    if (next.w === dr.w0 && next.d === dr.d0) return refresh();
    mutate(() => { state.room = next; });
    return setStatus('');
  }
  if (dr.plan) {
    const t = moved ? planTarget(ev) : null;
    endDrag();
    if (!t) return;
    if (!t.ok) return fail('Tu stoi już inna szafa');
    mutate(() => { t.rack.plan = t.p; });
    return setStatus('');
  }
  const t = moved ? locate(ev) : null;  // pozycja z chwili puszczenia, nie z ostatniego ruchu
  endDrag();
  if (moved && t && t.small && !t.shelf) return fail('To urządzenie nie ma formatu 19″ – najpierw wstaw do szafy półkę i połóż je na niej');
  if (!moved || !t || !t.ok) return;
  mutate(() => {
    let d, from;
    const to = findRack(t.v.rack.id);
    if (dr.devId) {
      from = findRack(dr.rackId);
      d = from.devices.find(x => x.id === dr.devId);
      from.devices = from.devices.filter(x => x !== d);
    } else {
      d = { id: uid(), type: dr.tpl.type, label: dr.tpl.label, height: dr.tpl.height, fullDepth: dr.tpl.fullDepth, color: dr.tpl.color };
      if (dr.tpl.model) d.model = dr.tpl.model;
      if (dr.tpl.kind) d.kind = dr.tpl.kind;
    }
    if (t.small) Object.assign(d, { shelf: t.shelf.id, slot: t.slot, u: t.shelf.u, height: t.shelf.height, side: t.shelf.side });
    else { d.u = t.u; d.side = t.v.side; }
    to.devices.push(d);
    if (d.type === 'shelf') syncShelf(to, d, from);
    selected = { kind: 'device', rackId: t.v.rack.id, deviceId: d.id };
  });
  setStatus('');
});

svg.addEventListener('pointerdown', ev => {
  if (ev.button !== 0) return;
  if (viewMode === 'plan') {
    const handle = ev.target.closest('.rhandle');
    if (handle) {
      const room = roomOf();
      selected = null;
      drag = { room: handle.dataset.h, w0: room.w, d0: room.d, hadRoom: !!state.room, sx: ev.clientX, sy: ev.clientY, moved: false };
      ev.preventDefault();
      return refresh();
    }
    const el = ev.target.closest('.prack');
    selected = null;
    if (el) {
      const rack = findRack(el.dataset.rack), now = performance.now();
      const dbl = lastClick.id === rack.id && now - lastClick.t < 400;
      lastClick = dbl ? {} : { id: rack.id, t: now };
      selected = { kind: 'rack', rackId: rack.id };
      ev.preventDefault();
      if (dbl) return setViewMode('racks');
      drag = { plan: true, rackId: rack.id, px: rack.plan.x, py: rack.plan.y, sx: ev.clientX, sy: ev.clientY, moved: false };
    }
    return refresh();
  }
  const linkEl = ev.target.closest('.link');
  const devEl = ev.target.closest('.dev');
  const titleEl = ev.target.closest('.rack-title');
  if (linkEl) {
    selected = { kind: 'link', linkId: linkEl.dataset.link };
  } else if (devEl) {
    const rack = findRack(devEl.dataset.rack);
    const d = rack.devices.find(x => x.id === devEl.dataset.dev);
    const y = (ev.clientY - svg.getBoundingClientRect().top) / zoom;
    const now = performance.now();
    const dbl = lastClick.id === d.id && now - lastClick.t < 400;
    lastClick = dbl ? {} : { id: d.id, t: now };
    selected = { kind: 'device', rackId: rack.id, deviceId: d.id };
    ev.preventDefault();
    if (dbl) { refresh(); openDeviceView(rack, d); return; }
    drag = {
      devId: d.id, rackId: rack.id, label: d.label, height: d.height, fullDepth: d.fullDepth, small: isSmall(d), w: smallW(d),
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
    el.innerHTML = `<span class="pal-swatch" style="background:${tpl.color}${tpl.accent ? ';border-left:4px solid ' + tpl.accent : ''}"></span><span>${esc(tpl.label)}</span><span class="pal-u">${tpl.small ? 'półka' : tpl.height + 'U'}</span>`;
    el.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      drag = { tpl, label: tpl.label, height: tpl.height, fullDepth: tpl.fullDepth, small: !!tpl.small, w: tpl.w || 1, grabRow: 0, sx: ev.clientX, sy: ev.clientY, moved: false, target: null };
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
function setViewMode(mode) {
  viewMode = mode;
  localStorage.setItem('virtualrack.viewMode', mode);
  if (selected && selected.kind !== 'rack') selected = null;
  pending = null;
  refresh();
}
document.getElementById('zoom-in').onclick = () => setZoom(zoom * 1.2);
document.getElementById('zoom-out').onclick = () => setZoom(zoom / 1.2);
document.getElementById('zoom-val').onclick = () => setZoom(1);
document.getElementById('zoom-fit').onclick = zoomFit;
document.getElementById('zoom-val').textContent = Math.round(zoom * 100) + '%';
// Ctrl / Cmd + kółko (oraz gest szczypania na gładziku) powiększa wokół kursora
document.getElementById('stage').addEventListener('wheel', ev => {
  if (!ev.ctrlKey && !ev.metaKey) return;
  ev.preventDefault();
  setZoom(zoom * Math.exp(-ev.deltaY * 0.01), { x: ev.clientX, y: ev.clientY });
}, { passive: false });
document.getElementById('toggle-plan').onclick = () => setViewMode(viewMode === 'plan' ? 'racks' : 'plan');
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
function exportSvg() {
  const keep = selected, keepZoom = zoom;
  selected = null;
  zoom = 1;  // plik zawsze w skali 1:1, niezależnie od powiększenia na ekranie
  render();
  const text = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
  selected = keep;
  zoom = keepZoom;
  render();
  download(viewMode === 'plan' ? 'plan.svg' : 'szafy.svg', text, 'image/svg+xml');
}
const exportJson = () => download(`${state.name}.json`, JSON.stringify(state, null, 2), 'application/json');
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
  if (!document.getElementById('report').hidden) return;  // otwarty raport / etykiety
  if (isDeviceViewOpen()) { if (ev.key === 'Escape') closeDeviceView(); return; }
  if (ev.key === 'Escape' && drag) return endDrag();
  if (ev.key === 'Escape' && pending) { pending = null; return refresh(); }
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
  if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); deleteSelected(); }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); undo(); }
  else if (ev.ctrlKey || ev.metaKey || ev.altKey) return;  // skróty przeglądarki (np. Cmd +) zostawiamy w spokoju
  else if (ev.key === '+' || ev.key === '=') setZoom(zoom * 1.2);
  else if (ev.key === '-') setZoom(zoom / 1.2);
  else if (ev.key === '0') zoomFit();
  else if (ev.key.toLowerCase() === 'r' && viewMode === 'plan' && selected && selected.kind === 'rack') rotateRack(findRack(selected.rackId));
});

buildPalette();
load();
