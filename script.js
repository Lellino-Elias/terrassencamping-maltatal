/* Terrassencamping & Hotel Maltatal · Startseite (Entwurf) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Menü ---------- */
  const knopf = $('.kopf-menue'), nav = $('#menue');
  const menue = (auf) => { nav.classList.toggle('offen', auf); knopf.setAttribute('aria-expanded', String(auf)); knopf.textContent = auf ? 'Schließen' : 'Menü'; };
  knopf.addEventListener('click', () => menue(!nav.classList.contains('offen')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menue(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') menue(false); });

  /* ---------- Punkt „Hier sind wir“: folgt dem Freibad im Foto, egal wie das Bild beschnitten wird ---------- */
  const pin = $('#pin'), heroImg = $('#hero-img'), heroBox = $('#hero-bild');
  const setzePin = () => {
    const handy = matchMedia('(max-width: 759px)').matches;
    const fx = +pin.dataset[handy ? 'hx' : 'x'], fy = +pin.dataset[handy ? 'hy' : 'y'];
    const bw = heroBox.clientWidth, bh = heroBox.clientHeight;
    const nw = heroImg.naturalWidth || (handy ? 1656 : 2232), nh = heroImg.naturalHeight || (handy ? 1722 : 1660);
    const k = Math.max(bw / nw, bh / nh), iw = nw * k, ih = nh * k;
    const [px, py] = getComputedStyle(heroImg).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    pin.style.left = `${(bw - iw) * px + fx * iw}px`;
    pin.style.top = `${(bh - ih) * py + fy * ih}px`;
  };
  setzePin();
  heroImg.addEventListener('load', setzePin);
  addEventListener('resize', setzePin);

  /* ---------- Fotos aufdecken ---------- */
  const zeig = $$('.zeig');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('da'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    zeig.forEach((el) => io.observe(el));
  } else {
    zeig.forEach((el) => el.classList.add('da'));
  }

  /* ---------- Bilder im Hintergrund vorladen ----------
     Der erste Bildschirm hat Vorrang. Danach werden die übrigen Bilder in Seitenreihenfolge geholt,
     immer drei auf einmal. Wer Daten spart oder im 2G-Netz ist, lädt weiter erst beim Scrollen. */
  const vorladen = () => {
    const netz = navigator.connection || {};
    if (netz.saveData || /(^|-)2g$/.test(netz.effectiveType || '')) return;
    const rest = $$('img[loading="lazy"]');
    const naechste = () => {
      const gruppe = rest.splice(0, 3);
      if (!gruppe.length) return;
      let offen = gruppe.length;
      const fertig = () => { if (--offen === 0) naechste(); };
      gruppe.forEach((img) => {
        img.loading = 'eager';
        if (img.complete) { fertig(); return; }
        img.addEventListener('load', fertig, { once: true });
        img.addEventListener('error', fertig, { once: true });
      });
    };
    naechste();
  };
  const wennRuhig = () => ('requestIdleCallback' in window ? requestIdleCallback(vorladen, { timeout: 1200 }) : setTimeout(vorladen, 300));
  if (document.readyState === 'complete') wennRuhig(); else addEventListener('load', wennRuhig, { once: true });

  /* ---------- Die Preis-Terrassen ----------
     Preisliste 2026, alle Beträge in Cent. Stufen A bis D in dieser Reihenfolge. */
  const P = {
    pers: [980, 1230, 1360, 1530],      // pro Person ab 14 Jahren
    kind: [570, 780, 870, 1030],        // Kind 2 bis 13 Jahre
    k1: [1330, 1550, 1750, 1980],
    k2: [1190, 1330, 1530, 1680],
    k3: [1190, 1230, 1320, 1480],
    dp: [1990, 2590, 3950, 4450],
    hund: [410, 570, 680, 750],
    auto: [280, 450, 550, 550],
    umwelt: 380,                        // pro Familie und Tag
    taxe: 240,                          // Ortstaxe pro Person ab 18 Jahren (Stand 2025)
  };
  const STUFEN = [
    { n: 'A', zeit: '18.04. bis 13.05. und 31.08. bis 27.10.' },
    { n: 'B', zeit: '13.05. bis 11.07. und 23.08. bis 31.08.' },
    { n: 'C', zeit: '11.07. bis 18.07. und 17.08. bis 23.08.' },
    { n: 'D', zeit: '18.07. bis 17.08., Hochsommer' },
  ];
  // Saison 2026 als sieben Abschnitte: [Stufe, Tage, Beginn]
  const ABSCHNITTE = [[0, 25, '18.04.'], [1, 59, '13.05.'], [2, 7, '11.07.'], [3, 30, '18.07.'], [2, 6, '17.08.'], [1, 8, '23.08.'], [0, 57, '31.08.']];
  const TAGE = ABSCHNITTE.reduce((s, a) => s + a[1], 0);
  const PLATZ = { k1: 'Platz Kategorie 1', k2: 'Platz Kategorie 2', k3: 'Platz Kategorie 3', dp: 'Doppelplatz' };
  const euro = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';

  const FARBE = ['#CADCEA', '#9FBDD8', '#5C8CBB', '#14284B'];
  const stand = { erw: 2, jug: 0, kind: 0, hund: 0, platz: 'k1', strom: 550, auto: false, stufe: null };

  const zeilen = (i) => {
    const z = [[PLATZ[stand.platz], P[stand.platz][i]]];
    z.push([`${stand.erw} ${stand.erw === 1 ? 'Erwachsener' : 'Erwachsene'} × ${euro(P.pers[i])}`, stand.erw * P.pers[i]]);
    if (stand.jug) z.push([`${stand.jug} ${stand.jug === 1 ? 'Jugendlicher' : 'Jugendliche'} × ${euro(P.pers[i])}`, stand.jug * P.pers[i]]);
    if (stand.kind) z.push([`${stand.kind} ${stand.kind === 1 ? 'Kind' : 'Kinder'} × ${euro(P.kind[i])}`, stand.kind * P.kind[i]]);
    if (stand.hund) z.push([`${stand.hund} ${stand.hund === 1 ? 'Hund' : 'Hunde'} × ${euro(P.hund[i])}`, stand.hund * P.hund[i]]);
    if (stand.strom) z.push(['Strompauschale', stand.strom]);
    if (stand.auto) z.push(['Zweites Auto', P.auto[i]]);
    z.push(['Umweltabgabe pro Familie', P.umwelt]);
    z.push([`Ortstaxe, ${stand.erw} × ${euro(P.taxe)}`, stand.erw * P.taxe]);
    return z;
  };
  const summe = (i) => zeilen(i).reduce((s, z) => s + z[1], 0);

  const profil = $('#profil'), stufen = $('#stufen'), beleg = $('#beleg');
  // Profil aufbauen: sieben Abschnitte, Breite nach Tagen. Breite Abschnitte tragen Name und Summe, schmale nur den Buchstaben.
  let bisher = 0;
  ABSCHNITTE.forEach(([s, tage, beginn], k) => {
    const seg = document.createElement('div');
    seg.className = 'seg'; seg.dataset.s = s; seg.style.setProperty('--tage', tage);
    // Jede Stufe zeigt ihre Summe: A, B und D über den breiten Abschnitten, C über dem schmalen rechts von D. Schmale Abschnitte tragen unten den Buchstaben.
    if ([0, 1, 3, 6].includes(k)) seg.innerHTML = `<span class="seg-preis"></span><span class="seg-name">Stufe ${STUFEN[s].n}</span>`;
    else if (k === 4) seg.innerHTML = `<span class="seg-preis"></span><span class="seg-name kurz">C</span>`;
    else seg.innerHTML = `<span class="seg-name kurz">${STUFEN[s].n}</span>`;
    seg.dataset.k = k;
    seg.addEventListener('click', () => { stand.stufe = s; zeichne(); });
    profil.append(seg);
    const t = document.createElement('div');
    t.className = 'tick' + (k === 0 ? ' erst' : '') + (k === 5 ? ' tief' : '') + ([2, 6].includes(k) ? ' tiefer' : '');
    t.style.setProperty('--l', `${(bisher / TAGE) * 100}%`);
    t.innerHTML = `<span>${beginn}</span>`;
    profil.append(t);
    bisher += tage;
  });
  const ende = document.createElement('div');
  ende.className = 'tick letzt'; ende.style.setProperty('--l', 'calc(100% - 2px)'); ende.innerHTML = '<span>27.10.</span>';
  profil.append(ende);
  // Stufenliste aufbauen
  STUFEN.forEach((st, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.s = i; b.style.setProperty('--c', FARBE[i]);
    b.innerHTML = `<i></i><b>Stufe ${st.n}</b><span>${st.zeit}</span><strong></strong>`;
    b.addEventListener('click', () => { stand.stufe = i; zeichne(); });
    stufen.append(b);
  });

  function zeichne() {
    const s = STUFEN.map((_, i) => summe(i)), max = Math.max(...s), fuss = 0.62 * Math.min(...s);
    const hoehe = (c) => (c - fuss) / (max - fuss);   // Stufen deutlich zeigen: die Grundlinie liegt nicht bei 0 €, die Beträge stehen daneben
    $$('.seg', profil).forEach((seg) => {
      const i = +seg.dataset.s;
      seg.style.setProperty('--p', hoehe(s[i]).toFixed(4));
      seg.classList.toggle('an', i === stand.stufe);
      const p = $('.seg-preis', seg); if (p) p.textContent = euro(s[i]);
    });
    // Die Summe über dem ersten, schmalen A-Abschnitt nur zeigen, wenn sie hineinpasst (A steht rechts noch einmal)
    const a1 = $('.seg[data-k="0"]', profil), a1p = $('.seg-preis', a1);
    if (a1.offsetWidth) a1p.style.visibility = a1p.offsetWidth + 6 <= a1.offsetWidth ? '' : 'hidden';
    $$('button', stufen).forEach((b, i) => {
      b.setAttribute('aria-checked', String(i === stand.stufe));
      b.tabIndex = i === (stand.stufe ?? 0) ? 0 : -1;
      b.style.setProperty('--p', (s[i] / max).toFixed(4));
      $('strong', b).textContent = euro(s[i]);
    });
    const i = stand.stufe, offen = i !== null;
    $('#beleg-box').hidden = !offen; $('#beleg-tipp').hidden = offen;
    if (!offen) return;
    $('#beleg-titel').textContent = `Stufe ${STUFEN[i].n}: so setzt sich der Preis zusammen`;
    beleg.innerHTML = zeilen(i).map(([t, c]) => `<div><dt>${t}</dt><dd>${euro(c)}</dd></div>`).join('');
    $('#beleg-summe').textContent = euro(s[i]);
  }
  stufen.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    stand.stufe = ((stand.stufe ?? (d > 0 ? -1 : 0)) + d + 4) % 4; zeichne();
    $$('button', stufen)[stand.stufe].focus();
  });
  $$('.zaehler').forEach((z) => {
    const feld = z.dataset.feld, min = +z.dataset.min, max = +z.dataset.max;
    const [minus, plus] = $$('button', z), aus = $('output', z);
    const setze = (v) => { stand[feld] = Math.min(max, Math.max(min, v)); aus.textContent = stand[feld]; minus.disabled = stand[feld] <= min; plus.disabled = stand[feld] >= max; zeichne(); };
    minus.addEventListener('click', () => setze(stand[feld] - 1));
    plus.addEventListener('click', () => setze(stand[feld] + 1));
    minus.disabled = stand[feld] <= min;
  });
  $('#r-platz').addEventListener('change', (e) => { stand.platz = e.target.value; zeichne(); });
  $('#r-strom').addEventListener('change', (e) => { stand.strom = +e.target.value; zeichne(); });
  $('#r-auto').addEventListener('change', (e) => { stand.auto = e.target.checked; zeichne(); });
  zeichne();
  // Die Stufen wachsen einmal von der Achse hoch, wenn das Profil ins Bild kommt
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    profil.classList.add('flach');
    const po = new IntersectionObserver((es) => { if (es[0].isIntersecting) { profil.classList.remove('flach'); po.disconnect(); } }, { threshold: 0.35 });
    po.observe(profil);
  }
  window.__preis = { summe, stand, zeichne };   // für die Selbstprüfung

  /* ---------- Anfrage: Rechner-Angaben übernehmen, Datum prüfen, E-Mail fertig schreiben ---------- */
  const form = $('#anfrage-form'), fehler = $('#datum-fehler');
  const STROM = { 550: 'Strom für Wohnwagen oder Wohnmobil', 370: 'Strom für Zelt, Van oder Faltwagen', 0: 'ohne Strom' };
  $('#beleg-knopf').addEventListener('click', () => {
    form.erwachsene.value = stand.erw + stand.jug;
    form.kinder.value = stand.kind;
    form.hunde.value = stand.hund;
    form.unterkunft.selectedIndex = { k1: 0, k2: 1, k3: 2, dp: 3 }[stand.platz];
    const i = stand.stufe;
    $('#mehr').open = true;
    form.nachricht.value = `Laut Preisrechner: Stufe ${STUFEN[i].n} (${STUFEN[i].zeit.replace(', Hochsommer', '')}), ${PLATZ[stand.platz]}, ${STROM[stand.strom]}${stand.auto ? ', zweites Auto' : ''}, ${euro(summe(i)).replace(' ', ' ')} pro Nacht.`;
  });
  $$('[data-unterkunft]').forEach((a) => a.addEventListener('click', () => { form.unterkunft.selectedIndex = +a.dataset.unterkunft; }));
  const datum = (v) => (v ? v.split('-').reverse().join('.') : '');
  const pruefe = () => {
    const an = form.anreise.value, ab = form.abreise.value;
    let text = '';
    if (!an || !ab) text = 'Bitte wählen Sie Anreise und Abreise.';
    else if (ab <= an) text = 'Die Abreise muss nach der Anreise liegen. Bitte prüfen Sie die beiden Tage.';
    else if (!form.name.value.trim()) text = 'Bitte tragen Sie Ihren Namen ein.';
    fehler.textContent = text; fehler.hidden = !text;
    return !text;
  };
  form.anreise.addEventListener('change', () => { if (form.anreise.value) form.abreise.min = form.anreise.value; if (!fehler.hidden) pruefe(); });
  form.abreise.addEventListener('change', () => { if (!fehler.hidden) pruefe(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pruefe()) { fehler.scrollIntoView({ block: 'center' }); return; }
    const f = form;
    const text = [
      'Guten Tag,', '', 'wir möchten gerne anfragen:', '',
      `Anreise: ${datum(f.anreise.value)}`, `Abreise: ${datum(f.abreise.value)}`,
      `Erwachsene: ${f.erwachsene.value}`, `Kinder: ${f.kinder.value}${f.kinderalter.value ? ` (Alter: ${f.kinderalter.value})` : ''}`,
      `Hunde: ${f.hunde.value}`, `Unterkunft: ${f.unterkunft.value}`,
      f.ausruestung.value ? `Ausrüstung: ${f.ausruestung.value}` : null,
      f.nachricht.value ? `Nachricht: ${f.nachricht.value}` : null,
      '', 'Freundliche Grüße', f.name.value,
    ].filter((z) => z !== null).join('\n');
    const betreff = `Anfrage ${datum(f.anreise.value)} bis ${datum(f.abreise.value)}`;
    $('#kopie-text').value = `An: info@maltacamp.at\nBetreff: ${betreff}\n\n${text}`;
    $('#kopie').hidden = false;
    location.href = `mailto:info@maltacamp.at?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
  });
  $('#kopie-knopf').addEventListener('click', async () => {
    const feld = $('#kopie-text'), knopf2 = $('#kopie-knopf');
    feld.select();
    try { await navigator.clipboard.writeText(feld.value); } catch (err) { document.execCommand('copy'); }
    knopf2.textContent = 'Kopiert';
  });
})();
