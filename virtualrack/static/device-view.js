'use strict';
// Rysunek panelu przedniego/tylnego urządzenia + okno "widok fizyczny" z portami.
// Panele są opisane listą elementów w models.js; tu jest silnik, który je układa i rysuje.
// Korzysta z funkcji i stanu z app.js (esc, isDark, findDevice, linkAt, mutate, pending...).

const DV_W = 760, DV_UH = 72, DV_EAR = 34, DV_IX = 46, DV_RX = DV_W - 46, DV_GAP = 8;

const DV_CSS = `
text{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;fill:#1f2933}
.cap{font-size:12px;font-weight:600;fill:#6b7785}
.ear{fill:#b8c0c8;stroke:#3e4852}
.hole{fill:#fff;stroke:#3e4852;stroke-width:.8}
.chassis{stroke:#2a3138;stroke-width:1.5}
.port{fill:#20262c;stroke:#0d1114}
.pin{fill:#c9a227}
.sfp{fill:#59636d;stroke:#20262c}
.dark{fill:#2a3138;stroke:#0d1114}
.plate{fill:#eef1f4;stroke:#3e4852;stroke-width:.8}
.line{stroke:#3e4852;stroke-width:.8;fill:none}
.led{fill:#7d8792;stroke:#3e4852;stroke-width:.5;cursor:pointer}
.led.on,.led.blink{fill:#2fd15a}
.led.amber{fill:#f0a020}
.led.red{fill:#e5383b}
.pt.up .pin{fill:#39e75f}
.pt.up .sfp{fill:#3d9a5c}
.btn{fill:#dfe4e9;stroke:#3e4852}
.blue{fill:#3b6fb5;stroke:#22446f}
.tiny{font-size:8px;fill:#3e4852}
.tiny.inv{fill:#dfe4e9}
.note{font-size:12px;fill:#6b7785;font-style:italic}
.dv-kid{cursor:pointer}
.dv-kid .kbody{stroke:#3e4852;stroke-width:1.2}
.dv-kid:hover .kbody{stroke:#3b82f6;stroke-width:2.5}
.dv-kid .klabel{font-size:9px;font-weight:600}
.dv-kid .kinner{pointer-events:none}
.kpt .hit{fill:transparent;stroke:none}
.kfree{fill:#fff;fill-opacity:.55;stroke:#8a949e;stroke-dasharray:4 3}
.onDark .tiny{fill:#dfe4e9}
.onDark .note{fill:#c3cbd3}
.onDark .port{stroke:#8793a0}
.onDark .sfp{stroke:#aab4bd}
.onDark .dark{stroke:#8793a0}
.pt{cursor:pointer}
.pt .hit{fill:transparent;stroke:none}
.pt:hover .hit{stroke:#3b82f6;stroke-width:1.5}
.pt.lab .hit{stroke:#3b82f6;stroke-width:1.5;stroke-dasharray:2 2}
.pt.linked .hit{stroke-width:2.5;stroke-dasharray:none}
.pt.pend .hit{stroke:#e8590c;stroke-width:3;stroke-dasharray:3 2}
.pt.sel .hit{fill:rgba(59,130,246,.25);stroke:#3b82f6;stroke-width:2.5;stroke-dasharray:none}
`;

// ---------- Elementy graficzne ----------
const dvRj45 = (x, y) =>
  `<rect class="port" x="${x}" y="${y}" width="18" height="15" rx="1.5"/><rect class="pin" x="${x + 4}" y="${y + 2}" width="10" height="3"/>`;
const dvUsb = (x, y) => `<rect class="port" x="${x}" y="${y}" width="16" height="8" rx="1"/>`;
const dvTxt = (x, y, t, inv) => `<text class="tiny${inv ? ' inv' : ''}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;

function dvFan(cx, cy, r) {
  let o = `<circle class="dark" cx="${cx}" cy="${cy}" r="${r}"/>`;
  for (let k = 1; k <= 2; k++) o += `<circle class="line" style="stroke:#8793a0" cx="${cx}" cy="${cy}" r="${(r * k) / 3}"/>`;
  return o + `<circle class="btn" cx="${cx}" cy="${cy}" r="${r / 6}"/>`;
}

function dvVent(x, y, w, h) {
  let o = '';
  for (let yy = y; yy <= y + h - 4; yy += 8)
    for (let xx = x; xx <= x + w - 14; xx += 20) o += `<rect class="dark" x="${xx}" y="${yy}" width="14" height="4" rx="2"/>`;
  return o;
}

// gniazdo zasilania IEC C14 (34 x 24)
const dvC14 = (x, y) =>
  `<rect class="dark" x="${x}" y="${y}" width="34" height="24" rx="3"/>`
  + [8, 17, 26].map(dx => `<rect class="btn" x="${x + dx - 1.5}" y="${y + 8}" width="3" height="8"/>`).join('');

// ---------- Kontekst rysowania: zbiera porty (id, nazwa, rodzaj, położenie) ----------
function dvCtx(face) {
  return {
    face, dy: 0, ports: [], seen: {}, ac: 0, ledSeen: {},
    // dioda: domyślnie zgaszona, chyba że to zasilanie (on). Stan per urządzenie trzyma d.leds.
    led(name, x, y, on) {
      const count = (this.ledSeen[name] = (this.ledSeen[name] || 0) + 1);
      const nm = count > 1 ? `${name} #${count}` : name;
      return `<circle class="led${on ? ' on' : ''}" data-led="${esc(this.face[0] + ':' + nm)}" data-name="${esc(nm)}" data-on="${on ? 1 : 0}" cx="${x}" cy="${y}" r="3"><title>${esc(nm)}</title></circle>`;
    },
    port(kind, name, x, y, w, h, shape) {
      const count = (this.seen[name] = (this.seen[name] || 0) + 1);
      const nm = count > 1 ? `${name} #${count}` : name;
      const id = `${this.face[0]}:${nm}`;
      this.ports.push({ id, name: nm, kind, face: this.face, x: x + w / 2, y: this.dy + y + h / 2 });
      return `<g class="pt" data-port="${esc(id)}"><title>${esc(nm)}</title>${shape}`
        + `<rect class="hit" x="${x - 1.5}" y="${y - 1.5}" width="${w + 3}" height="${h + 3}" rx="2"/></g>`;
    },
  };
}

// nazwa i-tego portu w bloku: własna lista, zakres z etykiety ("GE 1-24" -> "GE 5") albo "RJ45 5"
function dvPortName(it, i, fallback) {
  if (it.names && it.names[i]) return it.names[i];
  if (!it.label) return `${fallback} ${i + 1}`;
  const m = /^(.*?)(\d+)-(\d+)$/.exec(it.label);
  if (m) return m[1] + (Number(m[2]) + i);
  return (it.n || 1) > 1 ? `${it.label} ${i + 1}` : it.label;
}

function dvPsu(x, y, w, h, n, ctx) {
  const cy = y + h / 2;
  return `<rect class="plate" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`
    + dvFan(x + 28, cy, Math.min(20, h / 2 - 5))
    + ctx.port('power', 'PSU' + n, x + 58, cy - 12, 34, 24, dvC14(x + 58, cy - 12))
    + ctx.led('PSU' + n, x + w - 10, y + 9, true) + dvTxt(x + w - 16, y + h - 5, 'PSU' + n);
}

// ---------- Elementy paneli ----------
const dvRows = it => it.rows || (it.n >= 16 ? 2 : 1);
const dvCell = { rj45: [18, 15, 20], sfp: [19, 13, 21], qsfp: [30, 15, 33] };  // szer., wys., podziałka
const dvGridW = (cols, cw, pitch, g) => cols * pitch - (pitch - cw) + Math.floor((cols - 1) / g) * 6;

function dvGridItem(kind, shape) {
  const [cw, ch, pitch] = dvCell[kind];
  return {
    w: it => dvGridW(Math.ceil(it.n / dvRows(it)), cw, pitch, it.g || 6),
    draw(it, x, H, ctx) {
      const rows = dvRows(it), cols = Math.ceil(it.n / rows), rp = ch + 4, g = it.g || 6;
      const bh = rows * rp - 4, y0 = H / 2 - bh / 2;
      let o = '';
      // numeracja kolumnami: nieparzyste u góry, parzyste na dole - jak na prawdziwym sprzęcie
      for (let c = 0; c < cols; c++)
        for (let r = 0; r < rows && c * rows + r < it.n; r++) {
          const px = x + c * pitch + Math.floor(c / g) * 6, py = y0 + r * rp;
          o += ctx.port(kind, dvPortName(it, c * rows + r, kind.toUpperCase()), px, py, cw, ch, shape(px, py));
        }
      return o + (it.label ? dvTxt(x + this.w(it) / 2, H / 2 + bh / 2 + 11, esc(it.label)) : '');
    },
  };
}

const DV_ITEMS = {
  rj45: dvGridItem('rj45', dvRj45),
  sfp: dvGridItem('sfp', (x, y) => `<rect class="sfp" x="${x}" y="${y}" width="19" height="13" rx="1.5"/>`),
  qsfp: dvGridItem('qsfp', (x, y) => `<rect class="sfp" x="${x}" y="${y}" width="30" height="15" rx="1.5"/>`),
  console: {
    w: () => 18,
    draw: (it, x, H, ctx) => ctx.port('console', 'CON', x, H / 2 - 8, 18, 15, `<rect class="blue" x="${x}" y="${H / 2 - 8}" width="18" height="15" rx="1.5"/>`)
      + dvTxt(x + 9, H / 2 + 19, 'CON'),
  },
  mgmt: {
    w: () => 18,
    draw: (it, x, H, ctx) => ctx.port('mgmt', it.label, x, H / 2 - 8, 18, 15, dvRj45(x, H / 2 - 8)) + dvTxt(x + 9, H / 2 + 19, esc(it.label)),
  },
  usb: { w: () => 16, draw: (it, x, H) => (it.n === 2 ? dvUsb(x, H / 2 - 11) + dvUsb(x, H / 2 + 3) : dvUsb(x, H / 2 - 4)) },
  leds: {
    w: it => it.labels.length * 26,
    draw: (it, x, H, ctx) => it.labels.map((t, k) => ctx.led(t, x + 13 + k * 26, H / 2 - 4, /^(PWR|POWER)$/.test(t)) + dvTxt(x + 13 + k * 26, H / 2 + 12, esc(t))).join(''),
  },
  bays: {
    w: it => Math.ceil(it.n / it.rows) * (it.bw + 4) - 4,
    draw(it, x, H, ctx) {
      const cols = Math.ceil(it.n / it.rows), bh = (H - 16) / it.rows - 4;
      let o = '';
      for (let r = 0; r < it.rows; r++)
        for (let c = 0; c < cols && r * cols + c < it.n; c++) {
          const bx = x + c * (it.bw + 4), by = 10 + r * (bh + 4);
          o += `<rect class="plate" x="${bx}" y="${by}" width="${it.bw}" height="${bh}" rx="2"/>`
            + (it.bw > 30 ? `<rect class="dark" x="${bx + 4}" y="${by + 4}" width="7" height="${bh - 8}" rx="1"/>`
              : `<rect class="dark" x="${bx + 3}" y="${by + bh - 12}" width="${it.bw - 6}" height="8" rx="1"/>`)
            + ctx.led('Dysk ' + (r * cols + c + 1), bx + it.bw - 7, by + 7, false);
        }
      return o;
    },
  },
  slot: {
    w: it => it.w,
    draw: (it, x, H) => `<rect class="dark" x="${x}" y="10" width="${it.w}" height="${H - 20}" rx="2"/>` + dvTxt(x + it.w / 2, H / 2 + 3, esc(it.label), true),
  },
  psu: {
    w: it => it.n * 116 - 4,
    draw(it, x, H, ctx) {
      const ph = Math.min(H - 16, 90);
      let o = '';
      for (let k = 0; k < it.n; k++) o += dvPsu(x + k * 116, (H - ph) / 2, 112, ph, k + (it.from || 1), ctx);
      return o;
    },
  },
  fans: {
    w: (it, H) => it.n * (2 * Math.min(24, H / 2 - 10) + 10) - 10,
    draw(it, x, H) {
      const r = Math.min(24, H / 2 - 10);
      let o = '';
      for (let k = 0; k < it.n; k++) o += dvFan(x + r + k * (2 * r + 10), H / 2, r);
      return o;
    },
  },
  vent: { w: it => it.w, draw: (it, x, H) => dvVent(x, 16, it.w, H - 30) },
  power: { w: () => 20, draw: (it, x, H, ctx) => `<circle class="btn" cx="${x + 10}" cy="${H / 2}" r="9"/>` + ctx.led('Zasilanie', x + 10, H / 2, true) },
  // płytki na półce (np. Raspberry Pi): każda z portem Ethernet, USB i diodami
  boards: {
    w: it => it.n * 150 - 10,
    draw(it, x, H, ctx) {
      let o = '';
      for (let k = 0; k < it.n; k++) {
        const bx = x + k * 150, cy = H / 2;
        o += `<rect x="${bx}" y="${cy - 24}" width="140" height="48" rx="3" fill="#2f8f4e" stroke="#1d5c32"/>`
          + ctx.port('rj45', `${it.label || 'Pi'} ${k + 1} ETH`, bx + 8, cy - 8, 18, 15, dvRj45(bx + 8, cy - 8))
          + dvUsb(bx + 34, cy - 11) + dvUsb(bx + 34, cy + 3)
          + `<rect class="dark" x="${bx + 62}" y="${cy - 12}" width="34" height="24" rx="2"/>`
          + ctx.led(`${it.label || 'Pi'} ${k + 1} PWR`, bx + 110, cy - 8, true) + ctx.led(`${it.label || 'Pi'} ${k + 1} ACT`, bx + 110, cy + 8, false)
          + dvTxt(bx + 124, cy + 3, (it.label || 'Pi') + ' ' + (k + 1), true);
      }
      return o;
    },
  },
  vga: { w: () => 34, draw: (it, x, H) => `<rect class="blue" x="${x}" y="${H / 2 - 9}" width="34" height="17" rx="3"/>` + dvTxt(x + 17, H / 2 + 20, 'VGA') },
  c14: {
    w: it => (it.n || 1) * 40 - 6,
    draw(it, x, H, ctx) {
      let o = '';
      for (let k = 0; k < (it.n || 1); k++) {
        const name = it.label ? dvPortName(it, k, 'AC') : `AC ${++ctx.ac}`;
        o += ctx.port('power', name, x + k * 40, H / 2 - 12, 34, 24, dvC14(x + k * 40, H / 2 - 12));
      }
      return o + (it.label ? dvTxt(x + this.w(it) / 2, H / 2 + 23, esc(it.label)) : '');
    },
  },
  brush: {
    w: it => it.w,
    draw(it, x, H) {
      let o = '';
      for (let y = DV_UH / 2; y < H; y += DV_UH) {
        o += `<rect class="dark" x="${x}" y="${y - 9}" width="${it.w}" height="18" rx="9"/>`;
        for (let lx = x + 12; lx < x + it.w - 8; lx += 8) o += `<line class="line" style="stroke:#8793a0" x1="${lx}" y1="${y - 7}" x2="${lx}" y2="${y + 7}"/>`;
      }
      return o;
    },
  },
  lcd: {
    w: it => it.w,
    draw: (it, x, H) => `<rect class="dark" x="${x}" y="${H / 2 - 30}" width="${it.w}" height="60" rx="3"/>`
      + `<rect class="blue" x="${x + 10}" y="${H / 2 - 22}" width="${it.w - 20}" height="44" rx="2"/>` + dvTxt(x + it.w / 2, H / 2 + 3, 'ON-LINE  100%', true),
  },
  note: { w: () => 0, draw: (it, x, H) => `<text class="note" x="${DV_W / 2}" y="${H / 2 + 4}" text-anchor="middle">${esc(it.t)}</text>` },
  gap: { w: it => it.w, draw: () => '' },
};

// Układa elementy od lewej; wszystko po ostatnim 'spacer' dosuwa do prawej krawędzi.
function dvFlow(items, H, ctx) {
  if (!Array.isArray(items)) {  // { rows: [...] } - kilka linii jedna pod drugą
    const rh = H / items.rows.length, base = ctx.dy;
    const out = items.rows.map((row, i) => {
      ctx.dy = base + i * rh;
      return `<g transform="translate(0,${i * rh})">${dvFlow(row, rh, ctx)}</g>`;
    }).join('');
    ctx.dy = base;
    return out;
  }
  const split = items.map(it => it.k).lastIndexOf('spacer');
  const place = (list, x) => list.map(it => {
    const def = DV_ITEMS[it.k], o = def.draw(it, x, H, ctx);
    x += def.w(it, H) + DV_GAP;
    return o;
  }).join('');
  const left = items.slice(0, split < 0 ? items.length : split).filter(it => it.k !== 'spacer');
  const right = split < 0 ? [] : items.slice(split + 1);
  const rightW = right.reduce((s, it) => s + DV_ITEMS[it.k].w(it, H) + DV_GAP, -DV_GAP);
  return place(left, DV_IX) + place(right, DV_RX - rightW);
}

// ---------- Model urządzenia i jego porty ----------
function dvModelOf(d) { return (d.type === 'small' && SMALL_BY_KIND[d.kind]) || MODEL_BY_ID[d.model] || genericModel(d.type, d.height); }

const dvPortCache = {};
// { idPortu: {id, name, kind, face, x, y} } - położenie w układzie rysunku panelu
function dvPorts(d) {
  const key = (d.type === 'small' ? 's:' + d.kind : MODEL_BY_ID[d.model] ? d.model : 'g:' + d.type) + ':' + d.height;
  if (!dvPortCache[key]) {
    const model = dvModelOf(d), map = {};
    for (const face of ['front', 'rear']) {
      const ctx = dvCtx(face);
      dvFlow(model[face], d.height * DV_UH, ctx);
      ctx.ports.forEach(p => { map[p.id] = p; });
    }
    dvPortCache[key] = map;
  }
  return dvPortCache[key];
}

// ---------- Obudowa + składanie rysunku ----------
function dvFace(d, y0, caption, face) {
  const H = d.height * DV_UH, model = dvModelOf(d);
  let o = `<text class="cap" x="0" y="${y0 - 8}">${caption}</text><g transform="translate(0,${y0})">`;
  for (const ex of d.type === 'small' ? [] : [0, DV_W - DV_EAR]) {  // małe urządzenie nie ma uszu 19"
    o += `<rect class="ear" x="${ex}" y="0" width="${DV_EAR}" height="${H}" rx="2"/>`;
    for (let r = 0; r < d.height; r++)
      for (const dy of [14, DV_UH - 14]) o += `<ellipse class="hole" cx="${ex + DV_EAR / 2}" cy="${r * DV_UH + dy}" rx="7" ry="4.5"/>`;
  }
  o += `<rect class="chassis" x="${DV_EAR}" y="0" width="${DV_W - 2 * DV_EAR}" height="${H}" rx="3" fill="${esc(d.color)}"/>`;
  if (model.accent) o += `<rect x="${DV_EAR + 1}" y="1.5" width="5" height="${H - 3}" fill="${model.accent}"/>`;
  return o + `<g${isDark(d.color) ? ' class="onDark"' : ''}>` + dvFlow(model[face], H, dvCtx(face)) + '</g></g>';
}

// Półka: w miejscach, gdzie leżą małe urządzenia, rysuje ich przednie panele (pomniejszone do miejsca).
// Klik w takie urządzenie otwiera jego własny widok; porty i diody są tu tylko poglądowe.
function dvShelfKids(d, H) {
  const f = findDevice(d.id);
  if (!f) return '';
  const slotW = (DV_RX - DV_IX) / SHELF_SLOTS, kids = shelfKids(f.rack, d);
  let o = '';
  for (let s = 0; s < SHELF_SLOTS; s++) {
    if (kids.some(k => s >= k.slot && s < k.slot + smallW(k))) continue;
    o += `<rect class="kfree" x="${DV_IX + s * slotW + 3}" y="6" width="${slotW - 6}" height="${H - 12}" rx="3"/>`
      + `<text class="tiny" x="${DV_IX + s * slotW + slotW / 2}" y="${H / 2 + 3}" text-anchor="middle">wolne ${s + 1}</text>`;
  }
  for (const k of kids) {
    const m = SMALL_BY_KIND[k.kind], x = DV_IX + k.slot * slotW + 3, w = m.w * slotW - 6;
    const row = m.front.filter(it => it.k !== 'spacer');
    const cw = row.reduce((n, it) => n + DV_ITEMS[it.k].w(it, H) + DV_GAP, -DV_GAP);
    const sc = Math.min(1, (w - 10) / cw, (H - 26) / H);
    const inner = dvFlow(row, H, dvCtx('front')).replace(/class="pt" data-port=/g, 'class="kpt" data-kport=').replace(/data-led=/g, 'data-kled=');
    o += `<g class="dv-kid" data-kid="${esc(k.id)}"><title>${esc(k.label)} – kliknij, żeby otworzyć</title>`
      + `<rect class="kbody" x="${x}" y="5" width="${w}" height="${H - 10}" rx="3" fill="${esc(k.color)}"/>`
      + `<text class="klabel" x="${x + 5}" y="15" fill="${isDark(k.color) ? '#fff' : '#1f2933'}">${esc(trunc(k.label, Math.floor(w / 5.6)))}</text>`
      + `<g class="kinner${isDark(k.color) ? ' onDark' : ''}" transform="translate(${x + (w - cw * sc) / 2 - DV_IX * sc},${H - 5 - H * sc}) scale(${sc})">${inner}</g></g>`;
  }
  return o;
}

function dvSvg(d) {
  const H = d.height * DV_UH, gap = 44, top = 24;
  const model = MODEL_BY_ID[d.model];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DV_W} ${top + H + gap + H + 8}"><style>${DV_CSS}</style>`
    + dvFace(d, top, 'PANEL PRZEDNI' + (model ? ' · ' + esc(model.model) : ''), 'front')
    + (d.type === 'shelf' ? `<g transform="translate(0,${top})">${dvShelfKids(d, H)}</g>` : '')
    + dvFace(d, top + H + gap, 'PANEL TYLNY', 'rear') + '</svg>';
}

// ---------- Okno ----------
const DV_TYPE = {
  server: 'Serwer', storage: 'Macierz dyskowa', switch: 'Switch', router: 'Router', firewall: 'Firewall',
  patch: 'Patch panel', organizer: 'Organizator kabli', kvm: 'Konsola KVM', ups: 'UPS', pdu: 'Listwa PDU',
  shelf: 'Półka', blank: 'Zaślepka', strip: 'Listwa zasilająca', ats: 'Przełącznik ATS', cooling: 'Chłodzenie',
  monitor: 'Monitoring środowiska', rpi: 'Raspberry Pi', modem: 'Modem / router', small: 'Małe urządzenie (na półce)',
};
let dvZoom = 1;
let dvCur = null;     // id oglądanego urządzenia
let dvSel = null;     // id wybranego portu
let dvNote = '';      // komunikat w panelu portu
let dvCable = {};     // ostatnio wybrany kabel dla danego rodzaju portu

const dvEl = id => document.getElementById(id);
const DV_LED_NAME = { off: 'zgaszona', on: 'świeci (zielona)', amber: 'pomarańczowa', red: 'czerwona', blink: 'miga' };
const dvLedState = (d, el) => (d.leds && d.leds[el.dataset.led]) || (el.dataset.on === '1' ? 'on' : 'off');

function dvApplyZoom() {
  const el = document.querySelector('#dv-stage svg');
  // 100% = dopasuj do okna (max. rozmiar bazowy); inne poziomy w pikselach, z przewijaniem
  if (el) el.style.width = dvZoom === 1 ? `min(100%, ${DV_W}px)` : DV_W * dvZoom + 'px';
  dvEl('dv-zoom-val').textContent = Math.round(dvZoom * 100) + '%';
}

function isDeviceViewOpen() { return !dvEl('dv-modal').hidden; }
function closeDeviceView() { dvEl('dv-modal').hidden = true; dvCur = null; }

function openDeviceView(rack, d) {
  dvZoom = 1; dvCur = d.id; dvSel = null; dvNote = '';
  dvEl('dv-modal').hidden = false;
  dvRender();
}

const dvCablesFor = kind => CABLES.filter(c => MEDIA_KINDS[c.media].includes(kind));
const dvCableOptions = (list, current) => list.map(c => `<option value="${c.id}"${c.id === current ? ' selected' : ''}>${esc(c.name)}</option>`).join('');

function dvRender() {
  const found = dvCur && findDevice(dvCur);
  if (!found) return closeDeviceView();
  const { rack, d } = found, ports = dvPorts(d);
  if (dvSel && !ports[dvSel]) dvSel = null;

  dvEl('dv-title').textContent = d.label;
  dvEl('dv-stage').innerHTML = dvSvg(d);
  dvApplyZoom();

  // oznaczenie portów: połączone (kolor kabla), opisane, wybrany, początek łączenia
  dvEl('dv-stage').querySelectorAll('.pt').forEach(g => {
    const id = g.dataset.port, link = linkAt(d.id, id), label = portLabel(d, id);
    if (label) g.classList.add('lab');
    if (link) { g.classList.add('linked', 'up'); g.querySelector('.hit').style.stroke = linkColor(link); }
    if (pending && pending.dev === d.id && pending.port === id) g.classList.add('pend');
    if (id === dvSel) g.classList.add('sel');
    g.querySelector('title').textContent = ports[id].name + (label ? ` – ${label}` : '')
      + (link ? ` → ${endText(otherEnd(link, d.id, id))}` : '');
  });

  // diody: stan zapisany dla urządzenia albo domyślny (zasilanie świeci, reszta zgaszona)
  dvEl('dv-stage').querySelectorAll('[data-led]').forEach(el => {
    const st = dvLedState(d, el);
    el.setAttribute('class', 'led' + (st === 'off' ? '' : ' ' + st));
    el.querySelector('title').textContent = `${el.dataset.name}: ${DV_LED_NAME[st]} (kliknij, żeby zmienić)`;
  });

  const pend = dvEl('dv-pending');
  pend.hidden = !pending;
  if (pending) pend.textContent = `Łączenie z: ${endText(pending)} · ${cableOf(pending.type).name}. Kliknij port docelowy – tutaj albo w innym urządzeniu (zamknij okno, dwuklik na urządzenie).`;

  dvRenderPort(d, ports);
  dvRenderTable(d, ports);

  const model = MODEL_BY_ID[d.model];
  const range = d.height > 1 ? `U${d.u}–U${d.u + d.height - 1}` : `U${d.u}`;
  const attrs = [
    ...(model ? [['Producent', model.vendor], ['Model', model.label]] : []),
    ['Typ', DV_TYPE[d.type] || d.type], ['Wysokość', d.height + 'U'], ['Szafa', rack.name], ['Pozycja', range],
    ['Montaż', SIDE_LABEL[d.side]], ['Głębokość', d.fullDepth ? 'pełna' : 'połowa'],
  ];
  dvEl('dv-attrs').innerHTML = attrs.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
}

function dvRenderPort(d, ports) {
  const box = dvEl('dv-port');
  if (!dvSel) {
    box.innerHTML = `<p class="hint">${dvNote ? `<b class="dv-note">${esc(dvNote)}</b><br>` : ''}${d.type === 'shelf' ? 'Kliknij urządzenie leżące na półce, żeby otworzyć jego porty i diody.'
      : d.type === 'small' ? 'Kliknij port na rysunku, żeby go podpisać albo połączyć. Kliknij diodę, żeby przełączyć jej stan. <a href="#" id="dv-to-shelf">← wróć do półki</a>'
        : 'Kliknij port na rysunku, żeby go podpisać albo połączyć. Kliknij diodę, żeby przełączyć jej stan.'}</p>`;
    const back = document.getElementById('dv-to-shelf');
    if (back) back.onclick = ev => {
      ev.preventDefault();
      const f = findDevice(d.shelf);
      if (f) openDeviceView(f.rack, f.d);
    };
    return;
  }
  const p = ports[dvSel], link = linkAt(d.id, p.id), cables = dvCablesFor(p.kind);
  let html = `<div class="dv-port-head"><b>${esc(p.name)}</b><span>${PORT_KIND_NAME[p.kind]} · panel ${p.face === 'front' ? 'przedni' : 'tylny'}</span></div>`
    + `<label class="field row"><span>Etykieta</span><input id="dv-label" type="text" placeholder="np. PC1, pokój 12" value="${esc(portLabel(d, p.id))}"></label>`;
  if (link) {
    const usable = cables.filter(c => linkAllows(link, c));
    html += `<div class="field row"><span>Połączono z</span><b>${esc(endText(otherEnd(link, d.id, p.id)))}</b></div>`
      + `<div class="field row"><span>Kabel</span><select id="dv-type">${dvCableOptions(usable, link.type)}</select>`
      + `<button id="dv-unlink" class="danger">Rozłącz</button></div>`
      + `<div class="field row"><span>Nazwa</span><input id="dv-lname" type="text" maxlength="60" placeholder="nazwa połączenia, np. uplink-1" value="${esc(link.name || '')}">`
      + `<input id="dv-lcolor" type="color" title="Kolor kabla" value="${esc(linkColor(link))}">`
      + `<button id="dv-lcolor-reset"${link.color ? '' : ' disabled'} title="Wróć do koloru rodzaju kabla">Domyślny</button></div>`;
  } else {
    const cur = dvCable[p.kind] || cables[0].id;
    html += `<div class="field row"><span>Kabel</span><select id="dv-type">${dvCableOptions(cables, cur)}</select>`
      + `<button id="dv-start">Połącz z portem…</button></div>`
      + `<div class="field row"><span>Końcówka</span><input id="dv-ext" type="text" placeholder="urządzenie spoza szafy, np. PC1"><button id="dv-ext-add">Podłącz</button></div>`;
  }
  if (dvNote) html += `<p class="dv-note">${esc(dvNote)}</p>`;
  box.innerHTML = html;

  dvEl('dv-label').onchange = e => mutate(() => {
    const v = e.target.value.trim();
    d.ports = d.ports || {};
    if (v) d.ports[p.id] = { label: v }; else delete d.ports[p.id];
  });
  const typeSel = dvEl('dv-type');
  if (link) {
    typeSel.onchange = () => mutate(() => { link.type = typeSel.value; });
    dvEl('dv-lname').onchange = e => mutate(() => {
      const v = e.target.value.trim();
      if (v) link.name = v; else delete link.name;
    });
    dvEl('dv-lcolor').onchange = e => mutate(() => { link.color = e.target.value; });
    dvEl('dv-lcolor-reset').onclick = () => mutate(() => { delete link.color; });
    dvEl('dv-unlink').onclick = () => { dvNote = ''; mutate(() => { state.links = state.links.filter(l => l !== link); }); };
  } else {
    typeSel.onchange = () => { dvCable[p.kind] = typeSel.value; };
    dvEl('dv-start').onclick = () => {
      dvCable[p.kind] = typeSel.value;
      pending = { dev: d.id, port: p.id, type: typeSel.value };
      dvNote = '';
      refresh();
    };
    const addExt = () => {
      const v = dvEl('dv-ext').value.trim();
      if (!v) return;
      dvCable[p.kind] = typeSel.value;
      dvNote = '';
      mutate(() => { state.links.push({ id: uid(), a: { dev: d.id, port: p.id }, b: { ext: v }, type: typeSel.value }); });
    };
    dvEl('dv-ext-add').onclick = addExt;
    dvEl('dv-ext').onkeydown = e => { if (e.key === 'Enter') addExt(); };
  }
}

function dvRenderTable(d, ports) {
  const rows = Object.values(ports).filter(p => portLabel(d, p.id) || linkAt(d.id, p.id));
  if (!rows.length) { dvEl('dv-table').innerHTML = ''; return; }
  dvEl('dv-table').innerHTML = '<table><thead><tr><th>Port</th><th>Etykieta</th><th>Połączenie</th><th>Kabel</th><th>Nazwa</th></tr></thead><tbody>'
    + rows.map(p => {
      const link = linkAt(d.id, p.id), c = link && cableOf(link.type);
      return `<tr data-port="${esc(p.id)}"${p.id === dvSel ? ' class="sel"' : ''}><td>${esc(p.name)}</td><td>${esc(portLabel(d, p.id))}</td>`
        + `<td>${link ? esc(endText(otherEnd(link, d.id, p.id))) : ''}</td>`
        + `<td>${c ? `<i class="swatch" style="background:${esc(linkColor(link))}"></i>${esc(c.name)}` : ''}</td><td>${link ? esc(link.name || '') : ''}</td></tr>`;
    }).join('') + '</tbody></table>';
}

// klik w port: dokończ rozpoczęte połączenie albo wybierz port
function dvPortClick(portId) {
  const { d } = findDevice(dvCur), p = dvPorts(d)[portId];
  dvNote = '';
  if (pending && !(pending.dev === d.id && pending.port === portId)) {
    const cable = cableOf(pending.type);
    if (linkAt(d.id, portId)) dvNote = `Port ${p.name} jest już połączony.`;
    else if (!MEDIA_KINDS[cable.media].includes(p.kind)) dvNote = `${cable.name} nie pasuje do portu ${p.name} (${PORT_KIND_NAME[p.kind]}).`;
    else {
      const from = pending;
      pending = null;
      dvSel = portId;
      dvNote = 'Połączono.';
      return mutate(() => { state.links.push({ id: uid(), a: { dev: from.dev, port: from.port }, b: { dev: d.id, port: portId }, type: from.type }); });
    }
  } else {
    dvSel = portId;
  }
  dvRender();
}

dvEl('dv-stage').addEventListener('click', ev => {
  const kid = ev.target.closest('.dv-kid');
  if (kid) {  // urządzenie leżące na półce: przejdź do jego widoku
    const f = findDevice(kid.dataset.kid);
    if (f) { selected = { kind: 'device', rackId: f.rack.id, deviceId: f.d.id }; refresh(); openDeviceView(f.rack, f.d); }
    return;
  }
  const led = ev.target.closest('[data-led]');
  if (led) {  // klik w diodę przełącza jej stan: zgaszona -> zielona -> pomarańczowa -> czerwona -> miga
    const { d } = findDevice(dvCur);
    const next = LED_STATES[(LED_STATES.indexOf(dvLedState(d, led)) + 1) % LED_STATES.length];
    return mutate(() => { (d.leds = d.leds || {})[led.dataset.led] = next; });
  }
  const g = ev.target.closest('.pt');
  if (g) dvPortClick(g.dataset.port);
});
dvEl('dv-table').addEventListener('click', ev => { const tr = ev.target.closest('tr[data-port]'); if (tr) { dvSel = tr.dataset.port; dvNote = ''; dvRender(); } });
dvEl('dv-close').onclick = closeDeviceView;
dvEl('dv-modal').addEventListener('pointerdown', ev => { if (ev.target.id === 'dv-modal') closeDeviceView(); });
dvEl('dv-zoom-in').onclick = () => { dvZoom = Math.min(3, dvZoom + 0.25); dvApplyZoom(); };
dvEl('dv-zoom-out').onclick = () => { dvZoom = Math.max(0.5, dvZoom - 0.25); dvApplyZoom(); };
dvEl('dv-zoom-reset').onclick = () => { dvZoom = 1; dvApplyZoom(); };
