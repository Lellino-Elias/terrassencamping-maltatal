/* Terrassencamping & Hotel Maltatal · Rechenkern für den Preisrechner (Preisliste 2026)
   Reine Rechenlogik ohne Seite: läuft im Browser (window.MaltaPreis) und in Node (module.exports, siehe tools/rechentest.mjs).
   Alle Beträge in Cent. Quelle: quellen/pdf/preisliste-2026-maerz.txt, übertragen in FAKTEN.md „PREISE 2026“.

   Rechenregel: Jede Nacht kostet den Tagespreis des Zeitraums, in dem ihr Anreisedatum liegt.
   Das Enddatum eines Zeitraums laut Preisliste ist der Abreisetag und gehört nicht mehr dazu.
   Gerechnet wird nur mit Tag und Monat, das Jahr spielt keine Rolle. */
(function (wurzel) {
  'use strict';

  // Spalten in dieser Reihenfolge: Zeitraum 0, 1, 2, 3 (in der Preisliste A, B, C, D)
  const PREISE = {
    pers:  [980, 1230, 1360, 1530],   // pro Person ab 14 Jahren
    kind:  [570, 780, 870, 1030],     // pro Kind von 2 bis 13 Jahren
    k3:    [1190, 1230, 1320, 1480],  // Platz Kategorie 3
    k2:    [1190, 1330, 1530, 1680],  // Platz Kategorie 2
    k1:    [1330, 1550, 1750, 1980],  // Platz Kategorie 1 mit Zu- und Abwasser
    dp:    [1990, 2590, 3950, 4450],  // Doppelplatz ca. 140 m²
    hund:  [410, 570, 680, 750],
    auto:  [280, 450, 550, 550],      // 2. Auto pro Tag
    umwelt: 380,                      // Umweltabgabe pro Tag und Familie
    taxe:   240,                      // Ortstaxe ab 18 Jahren pro Tag (Stand 2025)
    strom: { klein: 370, gross: 550 } // Zelt, Van, Bus oder V-Wagen | Wohnwagen oder Wohnmobil
  };

  // Nächte je Zeitraum, als Monat*100+Tag, beide Grenzen eingeschlossen
  const NAECHTE = [
    [[418, 512], [831, 1026]],  // 0
    [[513, 710], [823, 830]],   // 1
    [[711, 717], [817, 822]],   // 2
    [[718, 816]],               // 3
  ];
  // Für Übersichten: dieselben Nächte als Text
  const ZEITRAUM_TEXT = [
    ['18.04. bis 12.05.', '31.08. bis 26.10.'],
    ['13.05. bis 10.07.', '23.08. bis 30.08.'],
    ['11.07. bis 17.07.', '17.08. bis 22.08.'],
    ['18.07. bis 16.08.'],
  ];

  const PLATZ = {
    k1: { name: 'Kategorie 1', text: 'Terrassen- oder Randlage. Strom, Wasser und Abwasser direkt am Platz. Für jede Campingausrüstung.' },
    k2: { name: 'Kategorie 2', text: 'Terrassen- und Randlage mit Strom. Vor allem für Zelte und Faltwagen.' },
    k3: { name: 'Kategorie 3', text: 'Mittellage oder nahe der Straße, mit Strom. Vor allem für Zelte und Faltwagen.' },
    dp: { name: 'Doppelplatz', text: 'Rund 140 m², für alle, die mehr Raum möchten.' },
  };
  const AUSRUESTUNG = {
    zelt: { name: 'Zelt', strom: 'klein' },
    van:  { name: 'Van, Bus oder V-Wagen', strom: 'klein' },
    ww:   { name: 'Wohnwagen', strom: 'gross' },
    womo: { name: 'Wohnmobil', strom: 'gross' },
  };

  const TAG = 86400000;

  /** Zeitraum (0 bis 3) für eine Nacht mit diesem Anreisedatum, -1 außerhalb der Saison. */
  function zeitraum(monat, tag) {
    const md = monat * 100 + tag;
    for (let z = 0; z < NAECHTE.length; z++) {
      for (const [von, bis] of NAECHTE[z]) if (md >= von && md <= bis) return z;
    }
    return -1;
  }

  /** "2026-07-08" → Zeitstempel (UTC, Mitternacht) oder null */
  function datum(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(t);
    if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return t;
  }

  /** Preis einer einzelnen Nacht im Zeitraum z (ohne Rabatt), aufgeteilt */
  function nacht(z, e) {
    const p = {
      platz: PREISE[e.platz][z],
      erw: e.erw * PREISE.pers[z],
      jug: e.jug * PREISE.pers[z],
      kind: e.kind * PREISE.kind[z],
      hund: e.hunde * PREISE.hund[z],
      strom: e.strom ? PREISE.strom[AUSRUESTUNG[e.ausr].strom] : 0,
      auto: e.auto2 ? PREISE.auto[z] : 0,
      umwelt: PREISE.umwelt,
      taxe: e.erw * PREISE.taxe,
    };
    p.summe = Object.values(p).reduce((s, c) => s + c, 0);
    return p;
  }

  /** Eingaben vervollständigen und begrenzen */
  function eingabe(e) {
    const zahl = (v, min, max, std) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : std; };
    return {
      an: e.an || '', ab: e.ab || '',
      erw: zahl(e.erw, 1, 8, 2), jug: zahl(e.jug, 0, 6, 0), kind: zahl(e.kind, 0, 6, 0), hunde: zahl(e.hunde, 0, 3, 0),
      platz: PLATZ[e.platz] ? e.platz : 'k1',
      ausr: AUSRUESTUNG[e.ausr] ? e.ausr : 'womo',
      strom: e.strom !== false, auto2: !!e.auto2,
    };
  }

  /**
   * Rechnet einen Aufenthalt.
   * Ergebnis.status: 'ok' | 'ohne-datum' | 'reihenfolge' | 'geschlossen'
   */
  function rechne(roh) {
    const e = eingabe(roh);
    const proNacht = [0, 1, 2, 3].map((z) => nacht(z, e).summe);
    const basis = { eingabe: e, proNacht, spanne: [Math.min(...proNacht), Math.max(...proNacht)] };
    const an = datum(e.an), ab = datum(e.ab);
    if (an === null || ab === null) return { ...basis, status: 'ohne-datum' };
    const n = Math.round((ab - an) / TAG);
    if (n <= 0) return { ...basis, status: 'reihenfolge' };

    // Jede Nacht einzeln zuordnen. Mehr als 200 Nächte reichen immer über die Schließzeit.
    const zeiten = [];
    let geschlossen = 0;
    for (let i = 0; i < Math.min(n, 200); i++) {
      const d = new Date(an + i * TAG);
      const z = zeitraum(d.getUTCMonth() + 1, d.getUTCDate());
      if (z < 0) geschlossen++;
      zeiten.push(z);
    }
    if (n > 200) geschlossen += n - 200;
    if (geschlossen) return { ...basis, status: 'geschlossen', naechte: n, geschlossen, teilweise: geschlossen < n };

    // Nächte je Zeitraum, in der Reihenfolge, in der sie im Aufenthalt vorkommen
    const gruppen = [];
    zeiten.forEach((z) => { let g = gruppen.find((x) => x.z === z); if (!g) { g = { z, n: 0 }; gruppen.push(g); } g.n++; });
    gruppen.forEach((g) => { g.proNacht = proNacht[g.z]; g.teile = nacht(g.z, e); });

    const summeVon = (k) => gruppen.reduce((s, g) => s + g.n * g.teile[k], 0);
    const posten = {};
    ['platz', 'erw', 'jug', 'kind', 'hund', 'strom', 'auto', 'umwelt', 'taxe'].forEach((k) => { posten[k] = summeVon(k); });
    const summe = Object.values(posten).reduce((s, c) => s + c, 0);

    // Rabatt laut Preisliste: 5 % ab 11 Tagen, 10 % ab 21 Tagen auf Stellplatz und Personengebühren,
    // bei Anreise bis 5. Juli bzw. Anreise nach 17.8. Nur bei Barzahlung. „Tage“ = berechnete Tage (Nächte).
    const ad = new Date(an), amd = (ad.getUTCMonth() + 1) * 100 + ad.getUTCDate();
    const anreiseOk = amd <= 705 || amd > 817;
    const prozent = !anreiseOk ? 0 : n >= 21 ? 10 : n >= 11 ? 5 : 0;
    let rabatt = null;
    if (prozent) {
      const grund = posten.platz + posten.erw + posten.jug + posten.kind;
      const cent = Math.round((grund * prozent) / 100);
      rabatt = { prozent, grund, cent, summeBar: summe - cent };
    }
    return { ...basis, status: 'ok', naechte: n, gruppen, posten, summe, rabatt, schnitt: Math.round(summe / n) };
  }

  /** 123456 → "1.234,56 €" */
  function euro(c, ohneZeichen) {
    const neg = c < 0; c = Math.abs(Math.round(c));
    const ganz = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '− ' : '') + ganz + ',' + String(c % 100).padStart(2, '0') + (ohneZeichen ? '' : ' €');
  }

  const api = { PREISE, NAECHTE, ZEITRAUM_TEXT, PLATZ, AUSRUESTUNG, zeitraum, datum, nacht, rechne, euro };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else wurzel.MaltaPreis = api;
})(typeof window !== 'undefined' ? window : globalThis);
