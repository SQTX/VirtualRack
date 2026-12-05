'use strict';
// Wyszukiwarka po wszystkich serwerowniach oraz eksporty: CSV, raport do druku, etykiety kabli.
// Korzysta z globali z app.js i device-view.js.

// ---------- Wyszukiwarka ----------
const searchInput = document.getElementById('search');
const searchBox = document.getElementById('search-results');
let searchHits = [];

function searchAll(q) {
  const hits = [];
  const has = (...parts) => parts.some(p => p && String(p).toLowerCase().includes(q));
  for (const project of doc.projects) {
    const devName = {};
    for (const rack of project.racks) {
      if (has(rack.name)) hits.push({ project, rack, title: rack.name, sub: `Szafa · ${rack.units}U` });
      for (const d of rack.devices) {
        devName[d.id] = d.label;
        const info = d.info || {};
        const ports = Object.values(d.ports || {}).map(p => p.label);
        const match = [d.label, d.model, DV_TYPE[d.type], ...Object.values(info)].find(v => has(v)) || ports.find(v => has(v));
        if (match === undefined) continue;
        const extra = [info.hostname, info.ip, info.serial && 'S/N ' + info.serial].filter(Boolean).join(' · ');
        hits.push({
          project, rack, device: d, title: d.label,
          sub: `${d.model || DV_TYPE[d.type] || d.type} · ${rack.name} U${d.u}${extra ? ' · ' + extra : ''}${match !== d.label && !extra.includes(match) ? ' · „' + trunc(String(match), 40) + '”' : ''}`,
        });
      }
    }
    for (const l of project.links) {
      if (!has(l.name, l.b.ext)) continue;
      hits.push({
        project, link: l, title: l.name || l.b.ext,
        sub: `Połączenie · ${devName[l.a.dev] || '?'} ↔ ${l.b.ext !== undefined ? l.b.ext : devName[l.b.dev] || '?'} · ${cableOf(l.type).name}`,
      });
    }
  }
  return hits.slice(0, 40);
}

function renderSearch() {
  const q = searchInput.value.trim().toLowerCase();
  if (q.length < 2) { searchBox.hidden = true; return; }
  searchHits = searchAll(q);
  searchBox.innerHTML = searchHits.length
    ? searchHits.map((h, i) => `<div data-i="${i}"><b>${esc(h.title)}</b><small>${esc(h.sub)}${doc.projects.length > 1 ? ' · ' + esc(h.project.name) : ''}</small></div>`).join('')
    : '<p>Nic nie znaleziono.</p>';
  searchBox.hidden = false;
}

function openHit(h) {
  searchBox.hidden = true;
  if (h.project !== state) switchProject(h.project);
  if (h.device || h.link) viewMode = 'racks';
  localStorage.setItem('virtualrack.viewMode', viewMode);
  if (h.link && !showLinks) { showLinks = true; localStorage.setItem('virtualrack.showLinks', '1'); }
  selected = h.link ? { kind: 'link', linkId: h.link.id }
    : h.device ? { kind: 'device', rackId: h.rack.id, deviceId: h.device.id }
      : { kind: 'rack', rackId: h.rack.id };
  refresh();
  const el = h.device ? svg.querySelector(`.dev[data-dev="${CSS.escape(h.device.id)}"]`)
    : h.rack ? svg.querySelector(`[data-rack="${CSS.escape(h.rack.id)}"]`) : null;
  if (el) el.scrollIntoView({ block: 'center', inline: 'center' });
}

searchInput.addEventListener('input', renderSearch);
searchInput.addEventListener('focus', renderSearch);
searchInput.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && !searchBox.hidden && searchHits.length) openHit(searchHits[0]);
  if (ev.key === 'Escape') { searchBox.hidden = true; searchInput.blur(); }
});
searchBox.addEventListener('pointerdown', ev => {
  const el = ev.target.closest('[data-i]');
  if (el) { ev.preventDefault(); openHit(searchHits[Number(el.dataset.i)]); }
});
document.addEventListener('pointerdown', ev => { if (!ev.target.closest('#search-box')) searchBox.hidden = true; });

// ---------- Dane do eksportu (bieżąca serwerownia) ----------
const SIDE_NAME = { front: 'przód', rear: 'tył' };
const num = v => String(v).replace('.', ',');

function deviceRows() {
  const rows = [];
  for (const rack of state.racks) {
    for (const d of [...rack.devices].sort((a, b) => b.u - a.u)) {
      const info = d.info || {};
      rows.push([
        rack.name, d.height > 1 ? `${d.u}-${d.u + d.height - 1}` : String(d.u), d.height, SIDE_NAME[d.side], d.label,
        DV_TYPE[d.type] || d.type, d.model || (isSmall(d) ? SMALL_BY_KIND[d.kind].label : ''), num(devPower(d)) + (d.power == null ? ' (szac.)' : ''),
        num(devWeight(d)) + (d.weight == null ? ' (szac.)' : ''),
        info.hostname || '', info.ip || '', info.serial || '', info.owner || '', info.warranty || '', info.notes || '',
      ]);
    }
  }
  return rows;
}
const DEVICE_HEAD = ['Szafa', 'U', 'Wys. (U)', 'Strona', 'Etykieta', 'Typ', 'Model', 'Moc (W)', 'Waga (kg)',
  'Hostname', 'IP', 'Nr seryjny', 'Właściciel', 'Gwarancja do', 'Notatki'];

// opis końca połączenia: [szafa, urządzenie, port, etykieta portu]
function endParts(e) {
  if (e.ext !== undefined) return ['', e.ext, '', ''];
  const f = findDevice(e.dev);
  if (!f) return ['', '?', '', ''];
  const p = dvPorts(f.d)[e.port];
  return [f.rack.name, f.d.label, p ? p.name : e.port, portLabel(f.d, e.port)];
}
const linkId = (l, i) => l.name || `K-${String(i + 1).padStart(3, '0')}`;
function linkRows() {
  return state.links.map((l, i) => [linkId(l, i), ...endParts(l.a), ...endParts(l.b), cableOf(l.type).name, lengthText(l)]);
}
const LINK_HEAD = ['Kabel', 'A: szafa', 'A: urządzenie', 'A: port', 'A: opis', 'B: szafa', 'B: urządzenie / końcówka', 'B: port', 'B: opis', 'Rodzaj', 'Długość'];

// ---------- CSV (średnik + BOM, żeby Excel otwierał od razu) ----------
function toCsv(head, rows) {
  // Wartość zaczynającą się od = + - @ (lub tabulatora / CR) arkusz potraktowałby jako formułę -
  // apostrof na początku wymusza zwykły tekst (ochrona przed CSV injection, np. z zaimportowanego pliku).
  const cell = v => {
    let t = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[";\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return '﻿' + [head, ...rows].map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';
}

// ---------- Raport i etykiety (nakładka na stronie, drukowana przez przeglądarkę -> PDF) ----------
const reportEl = document.getElementById('report');
const table = (head, rows) => `<table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>`
  + rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') + '</tbody></table>';

function showReport(title, hint, body) {
  reportEl.innerHTML = `<div class="bar"><button id="report-print">Drukuj / zapisz jako PDF</button><button id="report-close">Zamknij</button><span>${esc(hint)}</span></div>`
    + `<h1>${esc(title)}</h1><small>${esc(state.name)} · ${new Date().toLocaleDateString('pl-PL')}</small>` + body;
  reportEl.hidden = false;
  document.getElementById('report-print').onclick = () => window.print();
  document.getElementById('report-close').onclick = closeReport;
}
function closeReport() { reportEl.hidden = true; reportEl.innerHTML = ''; }

function openReport() {
  const balance = state.racks.map(r => {
    const st = rackStats(r);
    return [r.name, `${r.units} U`, `${st.usedU} U`, `${st.freeU} U`, r.devices.length,
      `${num(st.power)} W z ${st.powerLimit} W (${Math.round(st.power / st.powerLimit * 100)}%)${st.power > st.powerLimit ? ' – PRZEKROCZONE' : ''}`,
      `${num(st.weight)} kg${st.maxWeight ? ` z ${st.maxWeight} kg${st.weight > st.maxWeight ? ' – PRZEKROCZONE' : ''}` : ''}`];
  });
  showReport('Dokumentacja serwerowni', 'W oknie druku wybierz „Zapisz jako PDF”. Układ poziomy mieści więcej kolumn.',
    '<h2>Bilans szaf</h2>' + table(['Szafa', 'Wysokość', 'Zajęte', 'Wolne', 'Urządzeń', 'Pobór mocy', 'Waga sprzętu'], balance)
    + `<h2>Urządzenia (${deviceRows().length})</h2>` + table(DEVICE_HEAD, deviceRows())
    + `<h2>Połączenia (${state.links.length})</h2>` + (state.links.length ? table(LINK_HEAD, linkRows()) : '<p>Brak połączeń.</p>')
    + '<p><small>Wartości „szac.” i długości z „~” są szacunkowe (z typu urządzenia i położenia na planie).</small></p>');
}

// dwie etykiety na kabel - po jednej na każdy koniec; na etykiecie: dokąd kabel prowadzi
function openLabels() {
  const end = e => { const [rack, dev, port] = endParts(e); return [rack, dev, port].filter(Boolean).join(' / '); };
  const labels = state.links.flatMap((l, i) => {
    const id = linkId(l, i), meta = [cableOf(l.type).name, lengthText(l)].filter(Boolean).join(' · ');
    const one = (here, there) => `<div class="lab" style="border-left-color:${esc(linkColor(l))}"><b>${esc(id)}</b>`
      + `${esc(end(here))}<br>→ ${esc(end(there))}<br><small>${esc(meta)}</small></div>`;
    return [one(l.a, l.b), one(l.b, l.a)];
  });
  showReport('Etykiety kabli', 'Dwie etykiety na kabel (po jednej na koniec), 62 × 24 mm. Drukuj w skali 100%.',
    labels.length ? `<div class="labels">${labels.join('')}</div>` : '<p>Brak połączeń w tej serwerowni.</p>');
}

// ---------- Menu eksportu ----------
document.getElementById('export-menu').onchange = e => {
  const what = e.target.value;
  e.target.value = '';
  if (what === 'report') openReport();
  else if (what === 'labels') openLabels();
  else if (what === 'csv-devices') download(`${state.name} - urządzenia.csv`, toCsv(DEVICE_HEAD, deviceRows()), 'text/csv;charset=utf-8');
  else if (what === 'csv-links') download(`${state.name} - połączenia.csv`, toCsv(LINK_HEAD, linkRows()), 'text/csv;charset=utf-8');
  else if (what === 'svg') exportSvg();
  else if (what === 'json') exportJson();
};
window.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !reportEl.hidden) closeReport(); });
