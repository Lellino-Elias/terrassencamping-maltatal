/* Terrassencamping & Hotel Maltatal · Startseite in Marke 2 (Entwurf)
   Rechnen tut rechner-kern.js (unverändert aus vorschau-r3), hier wird nur angezeigt und bedient. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Menü ---------- */
  const knopf = $('.kopf-menue'), nav = $('#menue'), knopfText = $('span', knopf);
  const menue = (auf) => { nav.classList.toggle('offen', auf); knopf.setAttribute('aria-expanded', String(auf)); knopfText.textContent = auf ? 'Schließen' : 'Menü'; };
  knopf.addEventListener('click', () => menue(!nav.classList.contains('offen')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menue(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('offen')) { menue(false); knopf.focus(); } });

  /* ---------- Kopf schrumpft nach dem ersten Bildschirm (92 auf 76 px, am Handy Symbol statt Logo) ---------- */
  const kopf = $('#kopf'), hero = $('#oben');
  let wartet = false;
  const kopfStand = () => { wartet = false; kopf.classList.toggle('kompakt', scrollY > Math.max(120, hero.offsetHeight - 160)); };
  addEventListener('scroll', () => { if (!wartet) { wartet = true; requestAnimationFrame(kopfStand); } }, { passive: true });
  kopfStand();

  /* ---------- Aktiver Menüpunkt: Linie unter dem Punkt des Abschnitts, der gerade im Bild ist ---------- */
  const spy = $$('.kopf-nav a[data-spy]');
  if ('IntersectionObserver' in window) {
    const zuLink = new Map();
    spy.forEach((a) => a.dataset.spy.split(' ').forEach((id) => { const s = document.getElementById(id); if (s) zuLink.set(s, a); }));
    const sichtbar = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? sichtbar.add(e.target) : sichtbar.delete(e.target)));
      const oben = [...sichtbar].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
      spy.forEach((a) => a.removeAttribute('aria-current'));
      if (oben) zuLink.get(oben).setAttribute('aria-current', 'true');
    }, { rootMargin: '-40% 0px -55% 0px' });
    zuLink.forEach((_, s) => io.observe(s));
  }

  /* ---------- Pinselkreis „Hier sind wir“ erscheint, sobald das Foto da ist ---------- */
  const pin = $('#pin'), heroImg = $('#hero-img');
  const zeigPin = () => pin.classList.add('da');
  if (ruhig || heroImg.complete) zeigPin(); else { heroImg.addEventListener('load', zeigPin, { once: true }); heroImg.addEventListener('error', zeigPin, { once: true }); setTimeout(zeigPin, 2500); }

  /* ---------- Inhalte einblenden ---------- */
  const zeig = $$('.zeig');
  if ('IntersectionObserver' in window && !ruhig) {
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

  /* ---------- Preisrechner (Anzeige; gerechnet wird in rechner-kern.js) ---------- */
  const K = window.MaltaPreis;
  const euro = K.euro;
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const TAGE = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const tagText = (t, mitJahr) => { const d = new Date(t); return `${TAGE[d.getUTCDay()]} ${d.getUTCDate()}. ${MONATE[d.getUTCMonth()]}${mitJahr ? ' ' + d.getUTCFullYear() : ''}`; };
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  const liste = (teile) => (teile.length < 2 ? teile.join('') : `${teile.slice(0, -1).join(', ')} und ${teile[teile.length - 1]}`);
  const STROMTEXT = { klein: 'Zelt, Van, Bus oder V-Wagen', gross: 'Wohnwagen oder Wohnmobil' };

  const werText = (e) => {
    const p = [mehrzahl(e.erw, 'Erwachsenen', 'Erwachsene')];
    if (e.jug) p.push(mehrzahl(e.jug, 'Jugendlichen', 'Jugendliche'));
    if (e.kind) p.push(mehrzahl(e.kind, 'Kind', 'Kinder'));
    if (e.hunde) p.push(mehrzahl(e.hunde, 'Hund', 'Hunde'));
    const a = `${K.AUSRUESTUNG[e.ausr].name} ${e.strom ? 'mit' : 'ohne'} Strom${e.auto2 ? ' und zweitem Auto' : ''}`;
    return `${liste(p)}, ${a}`;
  };

  function aufschluesselung(r) {
    const e = r.eingabe, g = r.gruppen;
    const je = (k) => liste(g.map((x) => `${x.n} × ${euro(K.PREISE[k][x.z])}`));
    const z = [];
    z.push([`Platz ${K.PLATZ[e.platz].name}`, je(e.platz), r.posten.platz]);
    z.push([mehrzahl(e.erw, 'Erwachsener', 'Erwachsene'), `je Person ${je('pers')}`, r.posten.erw]);
    if (e.jug) z.push([`${mehrzahl(e.jug, 'Jugendlicher', 'Jugendliche')}, 14 bis 17`, `je Person ${je('pers')}`, r.posten.jug]);
    if (e.kind) z.push([`${mehrzahl(e.kind, 'Kind', 'Kinder')}, 2 bis 13`, `je Kind ${je('kind')}`, r.posten.kind]);
    if (e.hunde) z.push([mehrzahl(e.hunde, 'Hund', 'Hunde'), `je Hund ${je('hund')}`, r.posten.hund]);
    if (e.strom) z.push([`Strom für ${K.AUSRUESTUNG[e.ausr].name}`, `${r.naechte} × ${euro(K.PREISE.strom[K.AUSRUESTUNG[e.ausr].strom])}`, r.posten.strom]);
    if (e.auto2) z.push(['Zweites Auto', je('auto'), r.posten.auto]);
    z.push(['Umweltabgabe pro Familie', `${r.naechte} × ${euro(K.PREISE.umwelt)}`, r.posten.umwelt]);
    z.push(['Ortstaxe ab 18 Jahren (Stand 2025)', `${e.erw} × ${r.naechte} × ${euro(K.PREISE.taxe)}`, r.posten.taxe]);
    let html = z.map(([t, d, c]) => `<div><dt>${t}<small>${d}</small></dt><dd>${euro(c)}</dd></div>`).join('');
    html += `<div class="pe-gesamt"><dt>Gesamt</dt><dd>${euro(r.summe)}</dd></div>`;
    if (r.rabatt) html += `<div class="pe-bar"><dt>Bei Barzahlung: ${r.rabatt.prozent} % auf Platz und Personen</dt><dd>${euro(-r.rabatt.cent)}</dd></div>`;
    return html;
  }

  function ergebnisHtml(r, detailsOffen) {
    const e = r.eingabe;
    const knopf2 = '<a class="knopf pe-knopf" href="#anfrage" data-r="anfragen">Mit diesen Angaben anfragen</a>';
    const platzHinweis = (['ww', 'womo'].includes(e.ausr) && ['k2', 'k3'].includes(e.platz))
      ? `<p class="pe-notiz">Kategorie 2 und 3 sind vor allem für Zelte und Faltwagen gedacht. Kategorie 1 passt für jede Campingausrüstung.</p>` : '';
    if (r.status === 'ohne-datum') {
      return `<p class="pe-titel">Pro Nacht, je nach Zeitraum</p>
        <p class="pe-summe pe-spanne"><strong>${euro(r.spanne[0], true)} bis ${euro(r.spanne[1])}</strong></p>
        <p class="pe-zeit">für ${werText(e)}, auf ${e.platz === 'dp' ? 'einem Doppelplatz' : `einem Platz der ${K.PLATZ[e.platz].name}`}, mit Umweltabgabe und Ortstaxe.</p>
        <p class="pe-tipp">Wählen Sie Anreise und Abreise, dann rechnen wir Ihren ganzen Aufenthalt.</p>${platzHinweis}${knopf2}`;
    }
    if (r.status === 'reihenfolge') {
      return `<p class="pe-titel">Bitte prüfen Sie die Tage</p><p class="pe-tipp">Die Abreise liegt vor der Anreise oder am selben Tag. Wählen Sie bitte einen späteren Abreisetag.</p>`;
    }
    if (r.status === 'geschlossen') {
      return `<p class="pe-titel">${r.teilweise ? 'Ein Teil Ihrer Tage liegt außerhalb der Saison' : 'In dieser Zeit haben wir geschlossen'}</p>
        <p class="pe-tipp">Unser Campingplatz öffnet wieder am 19. April. Die Saison endet mit der letzten Abreise am 27. Oktober. Wählen Sie bitte Tage dazwischen, dann sehen Sie hier Ihren Preis.</p>`;
    }
    const an = K.datum(e.an), ab = K.datum(e.ab);
    const gruppen = liste(r.gruppen.map((g) => `${mehrzahl(g.n, 'Nacht', 'Nächte')} zu ${euro(g.proNacht)}`));
    const rabatt = r.rabatt ? `<div class="pe-rabatt"><p><b>Bei Barzahlung ${euro(r.rabatt.summeBar)}</b></p><p>Laut Preisliste gibt es ab ${r.rabatt.prozent === 10 ? '21 Tagen 10' : '11 Tagen 5'}&nbsp;% Nachlass auf Platz und Personen, bei Anreise bis 5. Juli oder nach dem 17. August. Bei Rabatten ist nur Barzahlung möglich.</p></div>` : '';
    return `<p class="pe-titel">Ihr Aufenthalt</p>
      <p class="pe-summe"><strong>${euro(r.summe)}</strong></p>
      <p class="pe-zeit">${mehrzahl(r.naechte, 'Nacht', 'Nächte')}, ${tagText(an)} bis ${tagText(ab, true)}</p>
      <p class="pe-gruppen">${gruppen}${r.naechte > 1 ? `<span>Im Schnitt ${euro(r.schnitt)} pro Nacht</span>` : ''}</p>
      ${rabatt}
      <details class="pe-details"${detailsOffen ? ' open' : ''}><summary>So setzt sich der Preis zusammen</summary><dl>${aufschluesselung(r)}</dl></details>
      <p class="pe-hinweis">Richtpreis nach Preisliste 2026, inklusive Mehrwertsteuer. Den verbindlichen Preis nennt Ihnen Familie Pirker im Angebot.</p>${platzHinweis}${knopf2}`;
  }

  let letzte = null;   // zuletzt bediente Eingaben, für die Übergabe ins Anfrageformular
  function bindeRechner(root) {
    const st = { an: '', ab: '', erw: 2, jug: 0, kind: 0, hunde: 0, platz: 'k1', ausr: 'womo', strom: true, auto2: false };
    const q = (s) => $(s, root), qq = (s) => $$(s, root);
    const an = q('[data-r="an"]'), ab = q('[data-r="ab"]'), aus = q('[data-r="ergebnis"]');
    const anfasst = () => { letzte = st; };
    let detailsOffen = true;   // der Aufklapper „So setzt sich der Preis zusammen“ merkt sich, ob er offen ist
    aus.addEventListener('toggle', (ev) => { if (ev.target.matches('.pe-details')) detailsOffen = ev.target.open; }, true);

    function zeichne() {
      const r = K.rechne(st);
      root._ergebnis = r;
      aus.innerHTML = ergebnisHtml(r, detailsOffen);
      const n = q('[data-r="naechte"]');
      if (n) n.textContent = r.status === 'ok' ? `${mehrzahl(r.naechte, 'Nacht', 'Nächte')}` : '';
      const sz = K.AUSRUESTUNG[st.ausr].strom;
      const stext = q('[data-r="strom-text"]');
      if (stext) stext.textContent = st.strom ? `Strompauschale ${euro(K.PREISE.strom[sz])} pro Nacht für ${STROMTEXT[sz]}.` : 'Ohne Strom fällt keine Strompauschale an. Strom haben aber alle Plätze.';
      // Preise je Platz: ohne Datum „ab“ pro Nacht, mit gültigen Tagen der ganze Aufenthalt
      qq('[data-preis-fuer]').forEach((el) => {
        const rk = K.rechne({ ...st, platz: el.dataset.preisFuer });
        el.innerHTML = rk.status === 'ok' ? `<span>Ihr Aufenthalt</span>${euro(rk.summe)}` : `<span>pro Nacht ab</span>${euro(rk.spanne[0])}`;
      });
    }

    an.addEventListener('change', () => {
      st.an = an.value;
      const t = K.datum(an.value);
      if (t !== null) ab.min = iso(t + 86400000);
      anfasst(); zeichne();
    });
    an.addEventListener('input', () => { st.an = an.value; zeichne(); });
    ab.addEventListener('change', () => { st.ab = ab.value; anfasst(); zeichne(); });
    ab.addEventListener('input', () => { st.ab = ab.value; zeichne(); });

    qq('.zaehler').forEach((z) => {
      const feld = z.dataset.feld === 'hund' ? 'hunde' : z.dataset.feld, min = +z.dataset.min, max = +z.dataset.max;
      const [minus, plus] = $$('button', z), wert = $('output', z);
      const setze = (v) => { st[feld] = Math.min(max, Math.max(min, v)); wert.textContent = st[feld]; minus.disabled = st[feld] <= min; plus.disabled = st[feld] >= max; anfasst(); zeichne(); };
      minus.addEventListener('click', () => setze(st[feld] - 1));
      plus.addEventListener('click', () => setze(st[feld] + 1));
      minus.disabled = st[feld] <= min;
      z._setze = setze;
    });
    qq('[data-r="ausr"] input').forEach((i) => i.addEventListener('change', () => { st.ausr = i.value; anfasst(); zeichne(); }));
    qq('[data-r="strom"] input').forEach((i) => i.addEventListener('change', () => { st.strom = i.value === 'ja'; anfasst(); zeichne(); }));
    const auto = q('[data-r="auto2"]');
    auto.addEventListener('change', () => { st.auto2 = auto.checked; anfasst(); zeichne(); });
    const platzWahl = (v) => {
      st.platz = v;
      qq('input[name^="platz-"]').forEach((i) => { i.checked = i.value === v; });
      anfasst(); zeichne();
    };
    qq('input[name^="platz-"]').forEach((i) => i.addEventListener('change', () => platzWahl(i.value)));
    root.addEventListener('click', (ev) => { if (ev.target.closest('[data-r="anfragen"]')) { letzte = st; uebergebe(st); } });

    // Für Selbstprüfung und Screenshots: Eingaben von außen setzen
    root._setze = (w) => {
      Object.assign(st, w);
      if (w.an !== undefined) an.value = w.an;
      if (w.ab !== undefined) ab.value = w.ab;
      qq('.zaehler').forEach((z) => { const f = z.dataset.feld === 'hund' ? 'hunde' : z.dataset.feld; z._setze(st[f]); });
      qq('[data-r="ausr"] input').forEach((i) => { i.checked = i.value === st.ausr; });
      qq('[data-r="strom"] input').forEach((i) => { i.checked = (i.value === 'ja') === st.strom; });
      auto.checked = st.auto2;
      platzWahl(st.platz);
    };
    zeichne();
  }
  const rechner = $('[data-rechner]');
  bindeRechner(rechner);
  window.__rechner = (werte) => { rechner._setze(werte); return rechner._ergebnis; };

  /* ---------- Anfrage: Rechner-Angaben übernehmen, Daten prüfen, E-Mail fertig schreiben ---------- */
  const form = $('[data-anfrage-form]');
  const zeigePlatzFelder = () => {
    const box = $('.anf-nur-platz', form);
    box.hidden = (new FormData(form)).get('unterkunft') !== 'Stellplatz';
  };
  function uebergebe(st) {
    const r = K.rechne(st), e = r.eingabe;
    if (K.datum(e.an) !== null) form.anreise.value = e.an;
    if (K.datum(e.ab) !== null) form.abreise.value = e.ab;
    form.erwachsene.value = e.erw;
    form.kinder.value = e.jug + e.kind;
    form.hunde.value = e.hunde;
    const platz = K.PLATZ[e.platz].name;
    $$('input[name="unterkunft"]', form).forEach((i) => { i.checked = i.value === 'Stellplatz'; });
    zeigePlatzFelder();
    form.platzwunsch.value = platz;
    form.ausruestung.value = `${K.AUSRUESTUNG[e.ausr].name}${e.strom ? ', mit Strom' : ', ohne Strom'}`;
    const alter = [e.jug ? `${e.jug} × 14 bis 17 Jahre` : '', e.kind ? `${e.kind} × 2 bis 13 Jahre` : ''].filter(Boolean).join(', ');
    const teile = [`${platz}`, `${K.AUSRUESTUNG[e.ausr].name} ${e.strom ? 'mit' : 'ohne'} Strom`];
    if (e.auto2) teile.push('zweites Auto');
    if (alter) teile.push(`Kinder: ${alter}`);
    form.nachricht.value = r.status === 'ok'
      ? `Laut Preisrechner: ${teile.join(', ')}, ${mehrzahl(r.naechte, 'Nacht', 'Nächte')}, Richtpreis ${euro(r.summe)} (Preisliste 2026).`
      : `Laut Preisrechner: ${teile.join(', ')}.`;
  }
  const UNTERKUNFT = { 4: 'Mobile Home', 5: 'Hotel' };
  $$('[data-unterkunft]').forEach((a) => a.addEventListener('click', () => {
    $$('input[name="unterkunft"]', form).forEach((i) => { i.checked = i.value === UNTERKUNFT[a.dataset.unterkunft]; });
    zeigePlatzFelder();
  }));

  const datum = (v) => (v ? v.split('-').reverse().join('.') : '');
  const fehler = $('[data-f="fehler"]', form);
  $$('input[name="unterkunft"]', form).forEach((i) => i.addEventListener('change', zeigePlatzFelder));
  zeigePlatzFelder();
  const markiere = (felder) => ['anreise', 'abreise', 'name'].forEach((n) => { if (felder.includes(n)) form[n].setAttribute('aria-invalid', 'true'); else form[n].removeAttribute('aria-invalid'); });
  const pruefe = () => {
    const an = form.anreise.value, ab = form.abreise.value;
    let text = '', felder = [];
    if (!an || !ab) { text = 'Bitte wählen Sie Anreise und Abreise.'; felder = [!an && 'anreise', !ab && 'abreise'].filter(Boolean); }
    else if (ab <= an) { text = 'Die Abreise muss nach der Anreise liegen. Bitte prüfen Sie die beiden Tage.'; felder = ['abreise']; }
    else if (!form.name.value.trim()) { text = 'Bitte tragen Sie Ihren Namen ein.'; felder = ['name']; }
    fehler.textContent = text; fehler.hidden = !text;
    markiere(felder);
    return !text;
  };
  form.anreise.addEventListener('change', () => { if (form.anreise.value) form.abreise.min = form.anreise.value; if (!fehler.hidden) pruefe(); });
  form.abreise.addEventListener('change', () => { if (!fehler.hidden) pruefe(); });
  form.name.addEventListener('input', () => { if (!fehler.hidden) pruefe(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pruefe()) { fehler.scrollIntoView({ block: 'center' }); return; }
    const fd = new FormData(form), wert = (n) => (fd.get(n) || '').toString().trim();
    const unterkunft = wert('unterkunft') + (wert('unterkunft') === 'Stellplatz' && wert('platzwunsch') ? `, ${wert('platzwunsch')}` : '');
    const text = [
      'Guten Tag,', '', 'wir möchten gerne anfragen:', '',
      `Anreise: ${datum(wert('anreise'))}`, `Abreise: ${datum(wert('abreise'))}`,
      `Erwachsene: ${wert('erwachsene')}`, `Kinder: ${wert('kinder')}`,
      `Hunde: ${wert('hunde')}`, `Unterkunft: ${unterkunft}`,
      wert('ausruestung') && wert('unterkunft') === 'Stellplatz' ? `Ausrüstung: ${wert('ausruestung')}` : null,
      wert('nachricht') ? `Nachricht: ${wert('nachricht')}` : null,
      '', 'Freundliche Grüße', wert('name'),
    ].filter((z) => z !== null).join('\n');
    const betreff = `Anfrage ${datum(wert('anreise'))} bis ${datum(wert('abreise'))}`;
    $('[data-f="kopie-text"]', form).value = `An: info@maltacamp.at\nBetreff: ${betreff}\n\n${text}`;
    $('[data-f="kopie"]', form).hidden = false;
    window.__letzteMail = { betreff, text };   // für die Selbstprüfung
    location.href = `mailto:info@maltacamp.at?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
  });
  $('[data-f="kopie-knopf"]', form).addEventListener('click', async (ev) => {
    const feld = $('[data-f="kopie-text"]', form), k2 = ev.currentTarget;
    feld.select();
    try { await navigator.clipboard.writeText(feld.value); } catch (err) { document.execCommand('copy'); }
    k2.textContent = 'Kopiert';
  });

  /* ---------- Feste Leiste am Handy: verschwindet, solange das Anfrage-Formular im Bild ist ---------- */
  const leiste = $('.leiste');
  if (leiste && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => { leiste.classList.toggle('weg', es[0].isIntersecting); }, { threshold: 0.12 }).observe(form);
  }

  /* ---------- „i“ bei Kategorie 1 und 2: kleines Fenster mit einem Foto der Terrassen-Stellplätze ----------
     Öffnen und Schließen macht der Browser (Popover: Klick, Tippen, Enter, Leertaste; schließt mit Escape und Klick daneben).
     Hier wird es nur neben das „i“ gesetzt. Ältere Browser ohne Popover bekommen dasselbe Verhalten von Hand. */
  const foto = $('#pr-foto');
  if (foto) {
    const infos = $$('.pr-info');
    const zu = $('.pr-foto-zu', foto);
    const nativ = typeof foto.showPopover === 'function';
    let ausloeser = null;
    const istOffen = () => (nativ ? foto.matches(':popover-open') : foto.classList.contains('offen'));
    const platziere = () => {
      if (!ausloeser || !istOffen()) return;
      const r = ausloeser.getBoundingClientRect(), b = foto.offsetWidth, h = foto.offsetHeight, rand = 12;
      let x = innerWidth < 760 ? (innerWidth - b) / 2 : r.left + r.width / 2 - 34;
      x = Math.max(rand, Math.min(x, innerWidth - b - rand));
      let y = r.bottom + 4;
      if (y + h > innerHeight - rand) y = r.top - h - 4;          // unten kein Platz: über dem „i“
      if (y < rand) y = Math.max(rand, (innerHeight - h) / 2);    // auch oben nicht: mittig
      foto.style.left = `${Math.round(x)}px`;
      foto.style.top = `${Math.round(y)}px`;
    };
    const zeigeZustand = () => infos.forEach((k) => k.setAttribute('aria-expanded', String(istOffen() && k === ausloeser)));
    const nachOeffnen = (perTastatur) => { platziere(); requestAnimationFrame(platziere); zeigeZustand(); if (perTastatur) zu.focus({ preventScroll: true }); };
    const nachSchliessen = () => {
      zeigeZustand();
      if (ausloeser && (foto.contains(document.activeElement) || document.activeElement === document.body)) ausloeser.focus({ preventScroll: true });
    };
    let perTastatur = false;
    infos.forEach((k) => {
      k.setAttribute('aria-expanded', 'false');
      k.addEventListener('click', (ev) => {
        ausloeser = k; perTastatur = ev.detail === 0;   // detail 0: mit Enter oder Leertaste ausgelöst
        if (!nativ) { ev.preventDefault(); const auf = !istOffen(); foto.classList.toggle('offen', auf); if (auf) nachOeffnen(perTastatur); else nachSchliessen(); }
      });
    });
    if (nativ) {
      foto.addEventListener('toggle', (ev) => { if (ev.newState === 'open') nachOeffnen(perTastatur); else nachSchliessen(); });
    } else {
      zu.addEventListener('click', () => { foto.classList.remove('offen'); nachSchliessen(); });
      document.addEventListener('pointerdown', (ev) => { if (istOffen() && !foto.contains(ev.target) && !ev.target.closest('.pr-info')) { foto.classList.remove('offen'); nachSchliessen(); } });
      addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && istOffen()) { foto.classList.remove('offen'); nachSchliessen(); } });
    }
    addEventListener('resize', platziere);
    addEventListener('scroll', platziere, { passive: true });
  }
})();
