'use strict';
// Katalog modeli producentów. Każdy model opisuje panel przedni i tylny listą elementów
// układanych od lewej do prawej (rysuje je dvFlow w device-view.js).
// Panel może być też obiektem { rows: [lista, lista] } - wtedy każdy rząd to osobna linia
// (sprzęt 2U z portami tylko w dolnej połowie itp.).
//
// Układy na podstawie instrukcji/datasheetów producentów, uproszczone. Pewne: rodzaje i liczba
// portów, zatok, zasilaczy. Orientacyjne: dokładna kolejność drobnych elementów i kolory.
//
// Elementy: rj45 | sfp | qsfp {n, rows, label, g} · console · mgmt {label} · usb {n} · leds {labels}
//           bays {n, rows, bw} · slot {w, label} · psu {n, from} · fans {n} · vent {w} · pci {n, w}
//           power · vga · c14 {n, label} · brush {w} · lcd {w} · note {t} · gap {w}
//           spacer (wszystko po nim dosunięte do prawej). Opcja names: własne nazwy portów w bloku.

const VENDOR_STYLE = {
  Cisco:    { color: '#d3dadd', accent: '#049fd9' },
  Dell:     { color: '#2f3439', accent: '#007db8' },
  Fortinet: { color: '#eceeef', accent: '#da291c' },
  APC:      { color: '#2b2e31', accent: '#3dcd58' },
  Eaton:    { color: '#2a2d30', accent: '#005eb8' },
  HPE:      { color: '#33383d', accent: '#01a982' },
  MikroTik: { color: '#e9eaeb', accent: '#293239' },
  Ubiquiti: { color: '#dfe2e5', accent: '#006fff' },
  Synology: { color: '#2a2c2f', accent: '#f5a623' },
};
const CISCO_DARK = '#454c52';

const P = {
  con: { k: 'console' }, usb: { k: 'usb' }, usb2: { k: 'usb', n: 2 }, sp: { k: 'spacer' },
  pwr: { k: 'power' }, vga: { k: 'vga' }, c14: { k: 'c14' },
  mgmt: label => ({ k: 'mgmt', label: label || 'MGMT' }),
  rj: (n, label, rows, g) => ({ k: 'rj45', n, label, rows, g }),
  sfp: (n, label, rows, g) => ({ k: 'sfp', n, label, rows: rows || 2, g }),
  qsfp: (n, label) => ({ k: 'qsfp', n, label, rows: 2 }),
  leds: (...labels) => ({ k: 'leds', labels }),
  bays: (n, rows, bw) => ({ k: 'bays', n, rows, bw }),
  slot: (w, label) => ({ k: 'slot', w, label }),
  psu: (n, from) => ({ k: 'psu', n, from }), fans: n => ({ k: 'fans', n }), vent: w => ({ k: 'vent', w }),
  gap: w => ({ k: 'gap', w }),
  c14n: (n, label) => ({ k: 'c14', n, label }),
  note: t => ({ k: 'note', t }),
  named: (item, names) => ({ ...item, names }),
};
const FG_LEDS = P.leds('STA', 'ALM', 'HA', 'PWR');

const VENDOR_MODELS = [
  // ---------- Cisco ----------
  ['Cisco', 'Catalyst 9200L-48P-4X', 'switch', 1,
    [P.leds('SYST'), P.con, P.usb, P.rj(48, 'PoE+ 1-48', 2, 12), P.sfp(4, 'SFP+ 1-4', 1)],
    [P.con, P.mgmt(), P.fans(2), P.sp, P.slot(70, 'STACK'), P.psu(2)]],
  ['Cisco', 'Catalyst 9300-24T', 'switch', 1,
    [P.leds('SYST'), P.con, P.usb, P.rj(24, 'GE 1-24', 2, 12), P.sp, P.slot(150, 'NM 4x10G')],
    [P.slot(70, 'STACK'), P.con, P.mgmt(), P.fans(3), P.sp, P.psu(2)]],
  ['Cisco', 'Catalyst 2960X-48TS-L', 'switch', 1,
    [P.leds('SYST'), P.con, P.usb2, P.mgmt(), P.rj(48, 'GE 1-48', 2, 12), P.sfp(4, 'SFP')],
    [P.slot(90, 'FlexStack'), P.vent(220), P.sp, P.slot(60, 'RPS'), P.c14]],
  ['Cisco', 'Nexus 93180YC-FX', 'switch', 1,
    [P.leds('STS'), P.sfp(48, '25G SFP28 1-48', 2, 12), P.qsfp(6, '100G QSFP28')],
    [P.psu(1), P.fans(4), P.mgmt(), P.con, P.usb, P.sp, P.psu(1, 2)], CISCO_DARK],
  ['Cisco', 'ISR 4331', 'router', 1,
    [P.rj(2, 'GE', 2), P.sfp(2, 'SFP'), P.slot(130, 'NIM 1'), P.slot(130, 'NIM 2'), P.slot(220, 'SM-X')],
    [P.con, P.mgmt('AUX'), P.usb, P.mgmt(), P.leds('PWR', 'STAT'), P.vent(240), P.sp, P.c14, P.pwr], CISCO_DARK],
  ['Cisco', 'ISR 4451-X', 'router', 2,
    { rows: [
      [P.mgmt('GE0'), P.mgmt('AUX'), P.rj(4, 'GE 0/0/0-3', 1), P.sfp(4, 'SFP', 1), P.slot(130, 'NIM 1'), P.slot(130, 'NIM 2'), P.slot(130, 'NIM 3')],
      [P.slot(260, 'SM-X 1'), P.slot(260, 'SM-X 2'), P.sp, P.con, P.usb2],
    ] },
    [P.vent(300), P.leds('PWR', 'STAT'), P.pwr, P.sp, P.psu(2)], CISCO_DARK],
  ['Cisco', 'ASR 1001-X', 'router', 1,
    [P.leds('PWR', 'STAT'), P.con, P.mgmt('AUX'), P.mgmt(), P.usb2, P.sfp(6, 'GE SFP'), P.sfp(2, '10GE'), P.slot(170, 'SPA'), P.slot(140, 'NIM')],
    [P.psu(1), P.vent(380), P.sp, P.psu(1, 2)], '#56626b'],
  ['Cisco', 'Firepower 2110', 'firewall', 1,
    [P.mgmt(), P.leds('PWR', 'SYS'), P.usb, P.con, P.rj(12, 'ETH 1/1-12', 2), P.sfp(4, 'SFP 1/13-16', 1), P.sp, P.bays(2, 1, 60)],
    [P.fans(2), P.vent(220), P.sp, P.pwr, P.c14], CISCO_DARK],

  // ---------- Dell ----------
  ['Dell', 'PowerEdge R640', 'server', 1,
    [P.bays(2, 1, 100), P.vga, P.bays(6, 2, 100), P.sp, P.usb, P.pwr],
    [P.mgmt('iDRAC'), P.vga, P.usb2, P.rj(4, 'NDC', 1), P.slot(70, 'PCIe 1'), P.slot(70, 'PCIe 2'), P.slot(70, 'PCIe 3'), P.sp, P.psu(2)]],
  ['Dell', 'PowerEdge R650', 'server', 1,
    [P.bays(10, 2, 100), P.vga, P.sp, P.usb, P.pwr],
    [P.slot(50, 'BOSS'), P.psu(1), P.rj(2, 'LOM', 1), P.slot(90, 'OCP'), P.slot(90, 'PCIe'), P.mgmt('iDRAC'), P.usb2, P.vga, P.sp, P.psu(1, 2)]],
  ['Dell', 'PowerEdge R740xd', 'server', 2,
    [P.bays(12, 3, 136), P.sp, P.vga, P.usb2, P.pwr],
    { rows: [
      [P.slot(210, 'Riser 1'), P.slot(150, 'Riser 2'), P.slot(210, 'Riser 3')],
      [P.mgmt('iDRAC'), P.vga, P.usb2, P.rj(4, 'NDC', 1), P.sp, P.psu(2)],
    ] }],
  ['Dell', 'PowerEdge R750', 'server', 2,
    [P.bays(24, 1, 21), P.sp, P.usb, P.pwr],
    { rows: [
      [P.slot(150, 'Riser 1'), P.slot(60, 'BOSS'), P.slot(150, 'Riser 3'), P.slot(150, 'Riser 4')],
      [P.psu(1), P.rj(2, 'LOM', 1), P.slot(100, 'OCP'), P.mgmt('iDRAC'), P.usb2, P.vga, P.sp, P.psu(1, 2)],
    ] }],
  ['Dell', 'PowerSwitch N3248TE-ON', 'switch', 1,
    [P.leds('STK'), P.con, P.mgmt(), P.usb, P.rj(48, 'GE 1-48'), P.sfp(4, 'SFP+')],
    [P.qsfp(2, 'STACK'), P.fans(3), P.sp, P.psu(2)]],
  ['Dell', 'PowerSwitch S5248F-ON', 'switch', 1,
    [P.leds('STK'), P.sfp(48, '25G SFP28 1-48', 2, 8), P.qsfp(2, 'DD'), P.qsfp(4, '100G')],
    [P.psu(1), P.fans(2), P.mgmt(), P.con, P.usb, P.fans(2), P.sp, P.psu(1, 2)]],
  ['Dell', 'PowerVault ME5024', 'storage', 2,
    [P.leds('ID'), P.bays(24, 1, 21)],
    [P.psu(1), P.slot(400, 'CTRL A (góra) · CTRL B (dół)'), P.sp, P.psu(1, 2)]],

  // ---------- Fortinet ----------
  ['Fortinet', 'FortiGate 100F', 'firewall', 1,
    [FG_LEDS, P.usb, P.con, P.named(P.rj(2, 'DMZ/MGMT', 2), ['DMZ', 'MGMT']), P.named(P.rj(8, 'WAN·HA·1-4', 2), ['WAN1', 'WAN2', 'HA1', 'HA2', '1', '2', '3', '4']), P.rj(8, '5-12', 2), P.sfp(2, 'X1-2'), P.sfp(8, 'SFP 13-20'), P.rj(4, 'RJ 17-20', 2)],
    [P.c14, P.vent(420), P.sp, P.c14]],
  ['Fortinet', 'FortiGate 200F', 'firewall', 1,
    [FG_LEDS, P.usb, P.con, P.named(P.rj(2, 'HA/MGMT', 2), ['HA', 'MGMT']), P.rj(8, '1-8', 2), P.rj(8, '9-16', 2), P.sfp(4, 'X1-4'), P.sfp(8, 'SFP 17-24')],
    [P.c14, P.vent(300), P.vent(100), P.sp, P.c14]],
  ['Fortinet', 'FortiGate 600F', 'firewall', 1,
    [P.leds('STA', 'ALM', 'HA'), P.usb2, P.con, P.named(P.rj(2, 'HA/MGMT', 2), ['HA', 'MGMT']), P.rj(8, '1-8', 2), P.rj(8, '9-16', 2), P.sfp(8, 'SFP 17-24'), P.sfp(4, 'X1-4'), P.sfp(4, 'ULL X5-8'), P.sp, P.vent(70)],
    [P.slot(100, 'SSD'), P.fans(5), P.sp, P.psu(2)]],
  ['Fortinet', 'FortiGate 1800F', 'firewall', 2,
    { rows: [
      [P.vent(155), P.vent(155), P.vent(155), P.vent(155)],
      [P.leds('STA', 'ALM', 'HA'), P.con, P.usb, P.rj(2, 'MGMT1-2', 2), P.sfp(2, 'HA1-2'), P.rj(8, '1-8', 2), P.rj(8, '9-16', 2), P.sfp(8, 'SFP 17-24'), P.sfp(12, 'SFP28 25-36'), P.qsfp(4, 'QSFP28')],
    ] },
    [P.vent(135), P.vent(135), P.vent(135), P.sp, P.psu(2)]],
  ['Fortinet', 'FortiSwitch 148F-POE', 'switch', 1,
    [P.con, P.usb, P.leds('PWR', 'ALM'), P.rj(48, 'PoE 1-48'), P.sfp(4, 'SFP+ 49-52')],
    [P.gap(250), P.c14]],
  ['Fortinet', 'FortiSwitch 424E', 'switch', 1,
    [P.mgmt(), P.usb, P.leds('PWR', 'ALM', 'PSU', 'MGT'), P.sp, P.rj(24, '1-24'), P.sfp(4, 'SFP+ 25-28', 1)],
    [P.gap(200), P.con, P.fans(1), P.gap(60), P.c14, P.c14]],

  // Poniższe układy (APC, Eaton, HPE, MikroTik, Ubiquiti, Synology) są orientacyjne:
  // liczba i rodzaj portów wg specyfikacji, rozmieszczenie uproszczone.
  // ---------- APC ----------
  ['APC', 'Smart-UPS SMT1500RMI2U', 'ups', 2,
    [P.vent(180), { k: 'lcd', w: 140 }, P.leds('ONLINE', 'BATT', 'FAULT'), P.pwr, P.vent(180)],
    [P.c14n(1, 'IN'), P.slot(90, 'SmartSlot'), P.usb, P.mgmt('SERIAL'), P.sp, P.c14n(4, 'OUT 1-4')]],
  ['APC', 'Smart-UPS SRT3000RMXLI', 'ups', 2,
    [P.vent(175), { k: 'lcd', w: 150 }, P.leds('ONLINE', 'BATT', 'FAULT'), P.pwr, P.vent(175)],
    [P.c14n(1, 'IN'), P.slot(90, 'SmartSlot'), P.mgmt('NET'), P.usb, P.mgmt('SERIAL'), P.sp, P.c14n(8, 'OUT 1-8')]],
  ['APC', 'Rack PDU AP7921B (8×C13)', 'pdu', 1,
    [P.c14n(1, 'IN'), { k: 'lcd', w: 70 }, P.mgmt('NET'), P.mgmt('SERIAL'), P.leds('STATUS'), P.sp, P.c14n(8, 'OUT 1-8')],
    [P.note('Brak złączy z tej strony')]],
  // ---------- Eaton ----------
  ['Eaton', '5PX 1500i RT2U', 'ups', 2,
    [P.vent(230), { k: 'lcd', w: 150 }, P.pwr, P.vent(230)],
    [P.c14n(1, 'IN'), P.slot(90, 'Network-MS'), P.usb, P.mgmt('RS232'), P.sp, P.c14n(8, 'OUT 1-8')]],
  ['Eaton', '9PX 3000i RT2U', 'ups', 2,
    [P.vent(230), { k: 'lcd', w: 150 }, P.pwr, P.vent(230)],
    [P.c14n(1, 'IN'), P.slot(90, 'Network-M2'), P.usb, P.mgmt('RS232'), P.fans(1), P.sp, P.c14n(8, 'OUT 1-8')]],
  ['Eaton', 'ATS 16 (EATS16N)', 'ats', 1,
    [P.c14n(2, 'IN A/B'), { k: 'lcd', w: 80 }, P.leds('A', 'B', 'OUT'), P.mgmt('NET'), P.sp, P.c14n(8, 'OUT 1-8')],
    [P.note('Brak złączy z tej strony')]],
  // ---------- HPE ----------
  ['HPE', 'ProLiant DL360 Gen10', 'server', 1,
    [P.bays(8, 1, 62), P.sp, P.usb, P.leds('UID', 'HEALTH', 'NIC'), P.pwr],
    [P.slot(120, 'PCIe 1'), P.slot(120, 'PCIe 2'), P.rj(4, 'NIC 1-4', 1), P.mgmt('iLO'), P.vga, P.usb2, P.sp, P.psu(2)]],
  ['HPE', 'ProLiant DL380 Gen10', 'server', 2,
    [P.bays(24, 3, 26), P.sp, P.usb, P.leds('UID', 'HEALTH', 'NIC'), P.pwr],
    { rows: [
      [P.slot(190, 'PCIe riser 1'), P.slot(190, 'PCIe riser 2'), P.slot(190, 'PCIe riser 3')],
      [P.rj(4, 'NIC 1-4', 1), P.mgmt('iLO'), P.vga, P.usb2, P.sp, P.psu(2)],
    ] }],
  // ---------- MikroTik ----------
  ['MikroTik', 'CCR2004-16G-2S+', 'router', 1,
    [P.con, P.usb, P.leds('PWR', 'USR'), P.rj(16, 'ether 1-16', 2, 8), P.sfp(2, 'SFP+ 1-2', 1), P.sp, { k: 'lcd', w: 60 }],
    [P.fans(2), P.vent(300), P.sp, P.c14, P.c14]],
  ['MikroTik', 'CRS326-24G-2S+RM', 'switch', 1,
    [P.con, P.leds('PWR', 'USR'), P.rj(24, 'ether 1-24', 2, 12), P.sfp(2, 'SFP+ 1-2', 1)],
    [P.vent(420), P.sp, P.c14]],
  // ---------- Ubiquiti ----------
  ['Ubiquiti', 'UniFi USW-Pro-48', 'switch', 1,
    [{ k: 'lcd', w: 46 }, P.rj(48, '1-48', 2, 12), P.sfp(4, 'SFP+ 49-52')],
    [P.fans(2), P.vent(300), P.sp, P.slot(60, 'RPS'), P.c14]],
  ['Ubiquiti', 'UniFi Dream Machine Pro', 'router', 1,
    [{ k: 'lcd', w: 46 }, P.slot(110, 'HDD 3,5"'), P.rj(8, 'LAN 1-8', 2), P.named(P.rj(1, 'WAN', 1), ['WAN 9']), P.named(P.sfp(2, 'SFP+', 1), ['WAN 10', 'LAN 11'])],
    [P.vent(380), P.sp, P.slot(60, 'RPS'), P.c14]],
  // ---------- Synology ----------
  ['Synology', 'RackStation RS1221+', 'storage', 2,
    [P.bays(8, 2, 120), P.sp, P.leds('STATUS', 'ALERT'), P.pwr],
    [P.fans(3), P.rj(4, 'LAN 1-4', 1), P.usb2, P.slot(90, 'PCIe'), P.slot(50, 'eSATA'), P.sp, P.c14]],
].map(([vendor, name, type, height, front, rear, color]) => ({
  vendor, model: `${vendor} ${name}`, label: name, type, height, front, rear,
  color: color || VENDOR_STYLE[vendor].color, accent: VENDOR_STYLE[vendor].accent,
  fullDepth: type === 'server' || type === 'storage' || type === 'ups',
}));

const MODEL_BY_ID = Object.fromEntries(VENDOR_MODELS.map(m => [m.model, m]));

// ---------- Urządzenia ogólne (bez producenta): panel zależny od typu i wysokości ----------
function genericModel(type, height) {
  const none = [P.note('Brak złączy z tej strony')];
  const netRear = [P.fans(3), P.vent(190), P.sp, P.psu(1)];
  switch (type) {
    case 'switch': return { front: [P.con, P.leds('SYS'), P.rj(48, 'Port 1-48'), P.sfp(4, 'SFP 1-4')], rear: netRear };
    case 'router': return { front: [P.con, P.mgmt('AUX'), P.usb, P.rj(2, 'GE 0/0/0-1', 2), P.sfp(2, 'SFP 1-2'), P.slot(170, 'Moduł 1'), P.slot(170, 'Moduł 2')], rear: netRear };
    case 'firewall': return { front: [P.con, P.usb, P.mgmt(), P.rj(16, 'Port 1-16'), P.sfp(4, 'SFP 1-4'), P.sp, P.leds('PWR', 'STA', 'HA', 'ALM')], rear: netRear };
    case 'patch': return { front: [P.gap(70), P.rj(24, '1-24', 1)], rear: [P.note('Zakończenia LSA – wyprowadzenia opisz etykietami portów')] };
    case 'server': return {
      front: [P.bays(8 * height, height, 62), P.sp, P.usb, P.pwr],
      rear: [P.vga, P.usb2, P.mgmt('iLO'), P.rj(4, 'ETH 1-4', 1), P.sp, P.psu(2)],
    };
    case 'storage': return {
      front: [P.bays(12 * height, height, 50)],
      rear: [P.sfp(4, 'A 1-4'), P.mgmt('MGMT A'), P.sfp(4, 'B 1-4'), P.mgmt('MGMT B'), P.sp, P.psu(2)],
    };
    case 'organizer': return { front: [{ k: 'brush', w: 668 }], rear: none };
    case 'kvm': return { front: [P.slot(660, 'KONSOLA KVM – WYSUŃ')], rear: [P.vga, P.usb2, P.sp, P.c14] };
    case 'ups': return {
      front: [{ k: 'lcd', w: 150 }, P.pwr, P.pwr, P.pwr, P.vent(320)],
      rear: [P.fans(1), P.c14n(6, 'OUT 1-6'), P.sp, P.mgmt('SNMP'), P.c14n(1, 'IN')],
    };
    case 'pdu': return { front: [P.pwr, P.c14n(8, 'OUT 1-8')], rear: [P.c14n(1, 'IN')] };
    case 'strip': return { front: [P.pwr, P.c14n(9, 'Gniazdo 1-9'), P.sp, P.leds('PWR')], rear: [P.c14n(1, 'IN')] };
    case 'ats': return { front: [P.c14n(2, 'IN A/B'), { k: 'lcd', w: 80 }, P.leds('A', 'B', 'OUT'), P.mgmt('NET'), P.sp, P.c14n(6, 'OUT 1-6')], rear: none };
    case 'cooling': return { front: [P.fans(height > 1 ? 6 : 4), P.sp, P.leds('PWR', 'ALM'), { k: 'lcd', w: 70 }], rear: [P.mgmt('TEMP'), P.sp, P.c14n(1, 'IN')] };
    case 'monitor': return {
      front: [P.leds('PWR', 'ALM', 'NET'), { k: 'lcd', w: 110 }, P.mgmt('NET'), P.con, P.usb, P.sp, P.rj(8, 'Czujnik 1-8', 1)],
      rear: [P.slot(200, 'Styki bezpotencjałowe'), P.sp, P.c14n(1, 'IN')],
    };
    case 'rpi': return { front: [{ k: 'boards', n: 4, label: 'Pi' }], rear: none };
    case 'modem': return {
      front: [P.leds('PWR', 'WAN', 'LAN', 'WLAN'), P.vent(360)],
      rear: [P.named(P.rj(1, 'WAN', 1), ['WAN']), P.rj(4, 'LAN 1-4', 1), P.named(P.sfp(1, 'PON', 1), ['PON']), P.usb, P.sp, P.c14n(1, 'DC IN')],
    };
    case 'shelf': return { front: [P.vent(660)], rear: none };
    default: return { front: [P.note('Panel zaślepiający')], rear: none };
  }
}

// ---------- Małe urządzenia (nie 19") - stawiane na półce ----------
// w: ile z 4 miejsc na półce zajmuje. Moc [W] i waga [kg] orientacyjne.
const SMALL_MODELS = [
  { kind: 'rpi5', short: 'Pi 5', label: 'Raspberry Pi 5', w: 1, color: '#2f8f4e', power: 12, weight: 0.1,
    front: [P.leds('PWR', 'ACT'), P.named(P.rj(1, 'ETH', 1), ['ETH']), P.usb2, P.usb2] },
  { kind: 'rpi4', short: 'Pi 4', label: 'Raspberry Pi 4', w: 1, color: '#3a9a5a', power: 8, weight: 0.1,
    front: [P.leds('PWR', 'ACT'), P.usb2, P.usb2, P.named(P.rj(1, 'ETH', 1), ['ETH'])] },
  { kind: 'minipc', short: 'NUC', label: 'Mini PC / NUC', w: 1, color: '#3a3f45', power: 30, weight: 0.6,
    front: [P.pwr, P.usb2, P.named(P.rj(1, 'LAN', 1), ['LAN'])] },
  { kind: 'sw5', short: 'SW 5p', label: 'Switch 5-port', w: 1, color: '#dfe3e6', power: 5, weight: 0.3,
    front: [P.leds('PWR'), P.rj(5, 'Port 1-5', 1)] },
  { kind: 'sw8', short: 'Switch 8p', label: 'Switch 8-port', w: 2, color: '#dfe3e6', power: 8, weight: 0.5,
    front: [P.leds('PWR'), P.rj(8, 'Port 1-8', 1)] },
  { kind: 'ont', short: 'ONT', label: 'Modem / ONT', w: 2, color: '#e8e8e2', power: 10, weight: 0.3,
    front: [P.leds('PWR', 'PON', 'LAN'), P.named(P.sfp(1, 'PON', 1), ['PON']), P.rj(4, 'LAN 1-4', 1)] },
  { kind: 'srouter', short: 'Router', label: 'Mały router', w: 2, color: '#e8e8e2', power: 12, weight: 0.4,
    front: [P.leds('PWR', 'WAN', 'WLAN'), P.named(P.rj(1, 'WAN', 1), ['WAN']), P.rj(4, 'LAN 1-4', 1), P.usb] },
  { kind: 'nas2', short: 'NAS', label: 'NAS 2-dyskowy', w: 2, color: '#2a2c2f', power: 30, weight: 2.5,
    front: [P.bays(2, 1, 60), P.leds('STATUS'), P.pwr, P.rj(2, 'LAN 1-2', 1)] },
].map(m => ({ ...m, rear: [P.note('Brak złączy z tej strony')] }));
const SMALL_BY_KIND = Object.fromEntries(SMALL_MODELS.map(m => [m.kind, m]));

// ---------- Rodzaje kabli ----------
// media decyduje, do jakich portów kabel pasuje (MEDIA_KINDS).
const CABLES = [
  { id: 'cat5e',   group: 'Miedź',       name: 'Skrętka Cat5e',              media: 'copper',  color: '#8a949e' },
  { id: 'cat6',    group: 'Miedź',       name: 'Skrętka Cat6',               media: 'copper',  color: '#2f6fde' },
  { id: 'cat6a',   group: 'Miedź',       name: 'Skrętka Cat6a',              media: 'copper',  color: '#1f9d55' },
  { id: 'cat8',    group: 'Miedź',       name: 'Skrętka Cat8',               media: 'copper',  color: '#7b4fd6' },
  { id: 'cross',   group: 'Miedź',       name: 'Skrętka skrosowana',         media: 'copper',  color: '#e8590c', dash: '7 4' },
  { id: 'console', group: 'Miedź',       name: 'Kabel konsolowy (rollover)', media: 'console', color: '#35b8d6', dash: '2 4' },
  { id: 'os2',     group: 'Światłowód',  name: 'Światłowód SM OS2',          media: 'fiber',   color: '#e6b800', width: 1.6 },
  { id: 'om3',     group: 'Światłowód',  name: 'Światłowód MM OM3',          media: 'fiber',   color: '#12b5b0', width: 1.6 },
  { id: 'om4',     group: 'Światłowód',  name: 'Światłowód MM OM4',          media: 'fiber',   color: '#c2379b', width: 1.6 },
  { id: 'om5',     group: 'Światłowód',  name: 'Światłowód MM OM5',          media: 'fiber',   color: '#7cb518', width: 1.6 },
  { id: 'dac',     group: 'Bezpośrednie', name: 'DAC (twinax)',              media: 'dac',     color: '#22272c', width: 3 },
  { id: 'aoc',     group: 'Bezpośrednie', name: 'AOC (aktywny optyczny)',    media: 'dac',     color: '#ff7a1a', width: 3 },
  { id: 'power',   group: 'Zasilanie',   name: 'Zasilanie C13/C14',          media: 'power',   color: '#6b4a2f', dash: '10 3' },
];
const MEDIA_KINDS = {
  copper: ['rj45', 'mgmt'], console: ['console', 'rj45', 'mgmt'],
  fiber: ['sfp', 'qsfp'], dac: ['sfp', 'qsfp'], power: ['power'],
};
const PORT_KIND_NAME = { rj45: 'RJ45', mgmt: 'RJ45 (zarządzanie)', console: 'konsola', sfp: 'SFP', qsfp: 'QSFP', power: 'zasilanie' };
