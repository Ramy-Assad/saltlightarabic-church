/* Salt & Light — the Bible on the website (same features as the church app):
 * reader with 5 translations + parallel, verse actions (highlight, bookmark, note, copy, share,
 * compare translations, commentaries, people & places, verse image, NIV), audio Bible with
 * verse follow, search, "My Bible", reading plans + church plan, Explore (3D map, journeys,
 * timeline, people, places). */
(() => {
'use strict';
const S = window.SL; if (!S) return;
const { pages, t, num, esc, store, toast, hubGet, hubPost, ownerId, share, booksData, $, $$ } = S;
const en = () => S.en();

// ------------------------------------------------------------------ constants
const TR = {
  ar: { ar: 'فاندايك', en: 'Van Dyke (Arabic)', rtl: true, full: 'ترجمة فاندايك (البستاني – فاندايك)' },
  tk: { ar: 'فاندايك بالتشكيل', en: 'Van Dyke + diacritics', rtl: true, full: 'ترجمة فاندايك بالتشكيل' },
  keh: { ar: 'كتاب الحياة', en: 'Ketab El Hayat (Arabic)', rtl: true, full: 'كتاب الحياة — Biblica Open New Arabic Version (CC BY-SA 4.0)' },
  en: { ar: 'BSB الإنجليزية', en: 'BSB', rtl: false, full: 'Berean Standard Bible (BSB) — public domain' },
  kjv: { ar: 'KJV الإنجليزية', en: 'KJV', rtl: false, full: 'King James Version (KJV) — public domain' },
};
const ONLINE = { web: 'World English Bible (WEB)', asv: 'American Standard Version (ASV)', bbe: 'Bible in Basic English (BBE)', ylt: "Young's Literal Translation (YLT)", darby: 'Darby Translation' };
const USFM = ['GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
  'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS',
  '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV'];
const TAKLA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 21, 22, 24, 25, 26, 29, 30, 31, 33, 34, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
  50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76];
const EW = ['genesis', 'exodus', 'leviticus', 'numbers', 'deuteronomy', 'joshua', 'judges', 'ruth', '1-samuel', '2-samuel', '1-kings', '2-kings',
  '1-chronicles', '2-chronicles', 'ezra', 'nehemiah', 'esther', 'job', 'psalm', 'proverbs', 'ecclesiastes', 'song-of-solomon', 'isaiah',
  'jeremiah', 'lamentations', 'ezekiel', 'daniel', 'hosea', 'joel', 'amos', 'obadiah', 'jonah', 'micah', 'nahum', 'habakkuk', 'zephaniah', 'haggai',
  'zechariah', 'malachi', 'matthew', 'mark', 'luke', 'john', 'acts', 'romans', '1-corinthians', '2-corinthians', 'galatians', 'ephesians', 'philippians',
  'colossians', '1-thessalonians', '2-thessalonians', '1-timothy', '2-timothy', 'titus', 'philemon', 'hebrews', 'james', '1-peter', '2-peter', '1-john',
  '2-john', '3-john', 'jude', 'revelation'];
const HL = ['#FFE082', '#A5D6A7', '#90CAF9', '#F48FB1', '#FFCC80'];
const PLANS = [
  { id: 'gospels30', ar: 'الأناجيل في ٣٠ يومًا', en: 'The Gospels in 30 days', dAr: 'متى ومرقس ولوقا ويوحنا — نحو ٣ إصحاحات يوميًا', dEn: 'Matthew, Mark, Luke and John — about 3 chapters a day', days: 30, books: [40, 41, 42, 43], color: '#2E7D6B', ic: '📖' },
  { id: 'nt90', ar: 'العهد الجديد في ٩٠ يومًا', en: 'New Testament in 90 days', dAr: 'من متى إلى الرؤيا — نحو ٣ إصحاحات يوميًا', dEn: 'Matthew to Revelation — about 3 chapters a day', days: 90, books: range(40, 66), color: '#16267A', ic: '✝️' },
  { id: 'psprov60', ar: 'المزامير والأمثال في ٦٠ يومًا', en: 'Psalms & Proverbs in 60 days', dAr: 'صلاة وحكمة كل يوم — ٣ إصحاحات يوميًا', dEn: 'Prayer and wisdom every day — 3 chapters a day', days: 60, books: [19, 20], color: '#8E5BB5', ic: '🎵' },
  { id: 'bible365', ar: 'الكتاب المقدس في سنة', en: 'The Bible in a year', dAr: 'الكتاب كله من التكوين إلى الرؤيا — نحو ٣–٤ إصحاحات يوميًا', dEn: 'The whole Bible, Genesis to Revelation — 3–4 chapters a day', days: 365, books: range(1, 66), color: '#B8902F', ic: '🌍' },
];
const ERAS = [['البدايات', 'Beginnings'], ['الآباء', 'Patriarchs'], ['الخروج والبرية', 'Exodus & wilderness'], ['يشوع والقضاة', 'Joshua & Judges'],
  ['المملكة المتحدة', 'United kingdom'], ['المملكة المنقسمة', 'Divided kingdom'], ['السبي والرجوع', 'Exile & return'], ['حياة المسيح', 'Life of Christ'], ['الكنيسة الأولى', 'Early church']];
const JOURNEY_EN = { abraham: ["Abraham's journey", 'From Ur to the Promised Land'], exodus: ['The Exodus', 'From Egypt through the wilderness to Canaan'],
  jesus: ['The life and ministry of Christ', 'From Bethlehem to the cross, resurrection and ascension'], paul1: ["Paul's first missionary journey", 'Acts 13–14'],
  paul2: ["Paul's second missionary journey", 'Acts 15:36 – 18:22'], paul3: ["Paul's third missionary journey", 'Acts 18:23 – 21:17'], rome: ["Paul's voyage to Rome", 'Acts 27–28'] };
const PLACE_T = { City: ['مدينة', 'City'], Region: ['منطقة', 'Region'], Water: ['مياه', 'Water'], Mountain: ['جبل', 'Mountain'], Landmark: ['معلم', 'Landmark'], Island: ['جزيرة', 'Island'], Road: ['طريق', 'Road'] };
function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }

// ------------------------------------------------------------------ state & data
const prefs = () => Object.assign({ tr: en() ? 'en' : 'ar', par: '', size: 0 }, store.get('sl_bv', {}));
const setPrefs = p => store.set('sl_bv', Object.assign(prefs(), p));
const key = (b, c, v) => `${b}.${c}.${v}`;
const hlOf = k => store.get('sl_hl', {})[k];
const noteOf = k => store.get('sl_notes', {})[k];
const isBm = k => store.get('sl_bm', []).includes(k);
const isRtl = tr => (TR[tr] || TR.ar).rtl;
const chapCache = {};
function bookData(tr, b) {
  const k = tr + b;
  if (!chapCache[k]) chapCache[k] = fetch(`/data/bible/${tr}/${b}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete chapCache[k]; throw e; });
  return chapCache[k];
}
async function verseText(tr, b, c, v) { const d = await bookData(tr, b); return ((d[c - 1] || [])[v - 1] || '').replace(/[«»]/g, '').trim(); }
let BOOKS = null;
const books = async () => (BOOKS ||= await booksData());
const bname = (b, l) => (l === 'en' || (l == null && en()) ? BOOKS[b - 1].en : BOOKS[b - 1].ar);
const ar = n => String(n).replace(/\d/g, d => S.AR_DIG[d]);
function refLabel(b, c, v, l) {
  const E = l === 'en' || (l == null && en());
  const n = E ? BOOKS[b - 1].en : BOOKS[b - 1].ar;
  if (E) return v ? `${n} ${c}:${v}` : `${n} ${c}`;
  return v ? `${n} ${ar(c)}: ${ar(v)}` : `${n} ${ar(c)}`;
}
function norm(s, E) {
  if (E) return s.toLowerCase();
  return s.replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}
const metaCache = {};
const meta = name => (metaCache[name] ||= fetch(`/data/meta/${name}.json`).then(r => r.json()));
async function metaIndex() {
  if (metaIndex._v) return metaIndex._v;
  const [people, places, events, journeys] = await Promise.all(['people', 'places', 'events', 'journeys'].map(meta));
  const P = {}, L = {}, E = {}, pv = {}, lv = {};
  people.forEach(p => { P[p.i] = p; (p.v || []).forEach(c => (pv[c] ||= []).push(p.i)); });
  places.forEach(p => { L[p.i] = p; (p.v || []).forEach(c => (lv[c] ||= []).push(p.i)); });
  events.forEach(e => { E[e.i] = e; });
  return (metaIndex._v = { people, places, events, journeys, P, L, E, pv, lv });
}
const code = (b, c, v) => b * 1e6 + c * 1e3 + v;
const decode = x => [Math.floor(x / 1e6), Math.floor(x / 1e3) % 1000, x % 1000];

// audio
let audioOn = null;
async function audioEnabled() {
  if (audioOn != null) return audioOn;
  try { const r = await hubGet('audio_status&v=2'); audioOn = !!(r && r.enabled); } catch (e) { audioOn = false; }
  return audioOn;
}

// ------------------------------------------------------------------ UI helpers
function sheet(html, cls = '') {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap'; wrap.id = 'sheet';
  wrap.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true"><button class="sheet-x" aria-label="close">✕</button>${html}</div>`;
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('.sheet-x')) closeSheet(); });
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  return wrap.querySelector('.sheet');
}
function closeSheet() { const s = $('#sheet'); if (s) s.remove(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
const subnav = active => `<nav class="bnav" aria-label="Bible">
  ${[['bible', 'اقرأ', 'Read', '📖'], ['search', 'بحث', 'Search', '🔍'], ['plans', 'خطط القراءة', 'Reading plans', '🗓'], ['explore', 'استكشف', 'Explore', '🧭'], ['mybible', 'علاماتي', 'My Bible', '🔖']]
    .map(([r, a, e, i]) => `<a href="#/${r}" class="${active === r ? 'on' : ''}">${i} ${t(a, e)}</a>`).join('')}</nav>`;
async function copyText(s) { try { await navigator.clipboard.writeText(s); toast(t('تم النسخ ✅', 'Copied ✅')); } catch (e) { toast(s.slice(0, 80)); } }
const shareBody = (text, ref) => `«${text}»\n— ${ref}\n\n${t('كنيسة ملح ونور العربية', 'Salt & Light Arabic Church')}\nhttps://saltlightarabic.church/#/bible/${ref ? '' : ''}`;

// ================================================================== READER
const player = { audio: null, b: 0, c: 0, ts: [], tr: 'ar', on: false };
pages.bible = async (main, args) => {
  await books();
  const p = prefs();
  let [b, c, v] = args.map(x => parseInt(x, 10));
  const last = store.get('sl_bible_pos', [43, 1]);
  if (!b || b < 1 || b > 66) { b = last[0]; c = last[1]; }
  if (!c || c < 1 || c > BOOKS[b - 1].ch) c = 1;
  store.set('sl_bible_pos', [b, c]);
  const tr = TR[p.tr] ? p.tr : 'ar', par = TR[p.par] && p.par !== tr ? p.par : '';
  const trOpts = sel => Object.keys(TR).map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${t(TR[k].ar, TR[k].en)}</option>`).join('');
  const bk = l => BOOKS.map((x, i) => `${i === 0 ? `<optgroup label="${t('العهد القديم', 'Old Testament')}">` : i === 39 ? `</optgroup><optgroup label="${t('العهد الجديد', 'New Testament')}">` : ''}<option value="${i + 1}">${esc(l ? x.en : x.ar)}</option>`).join('') + '</optgroup>';
  main.innerHTML = `<section class="sec bpage bible-page"><div class="wrap">${subnav('bible')}
    <div class="bible-bar">
      <select id="bkSel" aria-label="Book">${bk(!isRtl(tr))}</select>
      <select id="chSel" aria-label="Chapter">${range(1, BOOKS[b - 1].ch).map(i => `<option value="${i}">${t('أصحاح', 'Ch.')} ${num(i)}</option>`).join('')}</select>
      <select id="trSel" aria-label="Translation">${trOpts(tr)}</select>
      <select id="parSel" aria-label="Parallel"><option value="">${t('بدون ترجمة موازية', 'No parallel')}</option>${Object.keys(TR).filter(k => k !== tr).map(k => `<option value="${k}" ${k === par ? 'selected' : ''}>⇄ ${t(TR[k].ar, TR[k].en)}</option>`).join('')}</select>
      <span class="seg"><button data-sz="-1" aria-label="smaller">A−</button><button data-sz="1" aria-label="bigger">A+</button></span>
      <button class="pill pill-gold listen-btn" id="listenBtn" hidden>🎧 ${t('استمع', 'Listen')}</button>
      <button class="pill ${p.ws && canWords(tr) && !par ? 'pill-navy' : 'pill-line'} ws-btn" id="wsBtn" aria-pressed="${p.ws && canWords(tr) && !par ? 'true' : 'false'}"><svg class="vs-wico" style="color:inherit;width:17px;height:17px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VI.orig}</svg> ${t('أصل الكلمات', 'Original words')}</button>
    </div>
    <h1 class="display center" style="color:var(--navy);margin-top:22px">${esc(bname(b, isRtl(tr) ? 'ar' : 'en'))} ${isRtl(tr) ? ar(c) : c}</h1>
    <p class="note center" id="tapHint">${canWords(tr) && !par && p.ws ? t('اضغط على أي كلمة لمعرفة أصلها العبري أو اليوناني ومعناها — واضغط على رقم الآية للتلوين والمشاركة', '🔤 Tap any word to see its Hebrew or Greek original — tap the verse number for verse actions') : t('اضغط على أي آية للتلوين والملاحظات والمشاركة والتفسير', 'Tap any verse to highlight, note, share or see commentary')}</p>
    <div id="chap" class="${par ? 'chapter-par' : 'chapter ' + (isRtl(tr) ? 'ar' : 'en')}"><div class="skeleton"></div></div>
    <div class="ch-nav"><a class="pill pill-line" id="prevCh" href="#">${t('→ السابق', '← Previous')}</a><a class="pill pill-navy" id="nextCh" href="#">${t('التالي ←', 'Next →')}</a></div>
    <p class="note center" style="margin-top:22px">${esc(TR[tr].full)}${par ? ' · ' + esc(TR[par].full) : ''}</p>
  </div></section>`;
  $('#bkSel').value = b; $('#chSel').value = c;
  const go = (B, C, V) => { location.hash = `#/bible/${B}/${C}${V ? '/' + V : ''}`; };
  $('#bkSel').onchange = e => go(+e.target.value, 1);
  $('#chSel').onchange = e => go(b, +e.target.value);
  $('#trSel').onchange = e => { setPrefs({ tr: e.target.value }); S.route(); };
  $('#parSel').onchange = e => { setPrefs({ par: e.target.value }); S.route(); };
  if ($('#wsBtn')) $('#wsBtn').onclick = () => {
    const on = canWords(tr) && !par && prefs().ws;
    if (on) { setPrefs({ ws: false }); S.route(); return; }
    if (!canWords(tr) || par) {
      // أصل الكلمات متاح على فاندايك بس (الكلمات متربطة بأرقام سترونج)
      setPrefs({ ws: true, tr: tr === 'tk' ? 'tk' : 'ar', par: '' });
      toast(t('أصل الكلمات متاح على ترجمة فاندايك — اتحوّلت لفاندايك. اضغط على أي كلمة', 'Original words work with Van Dyck — switched. Tap any word'));
    } else { setPrefs({ ws: true }); toast(t('اضغط على أي كلمة لمعرفة أصلها', 'Tap any word to see its original')); }
    S.route();
  };
  const chapEl = $('#chap');
  const applySize = () => chapEl.style.setProperty('--fs', `${prefs().size * 0.12}rem`);
  applySize();
  $$('[data-sz]').forEach(x => x.onclick = () => { setPrefs({ size: Math.max(-3, Math.min(8, prefs().size + +x.dataset.sz)) }); applySize(); });
  const prev = c > 1 ? [b, c - 1] : b > 1 ? [b - 1, BOOKS[b - 2].ch] : null;
  const next = c < BOOKS[b - 1].ch ? [b, c + 1] : b < 66 ? [b + 1, 1] : null;
  $('#prevCh').style.visibility = prev ? '' : 'hidden'; $('#nextCh').style.visibility = next ? '' : 'hidden';
  $('#prevCh').onclick = e => { e.preventDefault(); if (prev) go(...prev); };
  $('#nextCh').onclick = e => { e.preventDefault(); if (next) go(...next); };
  let verses, pverses;
  try {
    [verses, pverses] = await Promise.all([bookData(tr, b).then(d => d[c - 1] || []), par ? bookData(par, b).then(d => d[c - 1] || []) : null]);
  } catch (e) { chapEl.innerHTML = `<p class="empty">${t('تعذّر التحميل', 'Could not load')}</p>`; return; }
  const vnum = (i, rtl) => (rtl ? ar(i) : i);
  const marks = k => `${isBm(k) ? '<span class="vm" title="bookmark">🔖</span>' : ''}${noteOf(k) ? '<span class="vm" title="note">📝</span>' : ''}`;
  const wsMode = canWords(tr) && !par && p.ws;
  let wtags = null;
  if (wsMode) { try { wtags = await wChap(b, c); } catch (e) { wtags = null; } }
  const span = (txt, i, rtl) => { const k = key(b, c, i); const h = hlOf(k); const tg = wtags && wtags[i - 1]; return `<span class="v" data-v="${i}" id="v${i}" ${h != null ? `style="--hl:${HL[h]}"` : ''}><sup>${vnum(i, rtl)}</sup>${tg ? wordSpans(txt, tr === 'tk' && tg.k ? tg.k : tg.a) : esc(txt)}${marks(k)} </span>`; };
  if (par) {
    const n = Math.max(verses.length, pverses.length);
    chapEl.innerHTML = range(1, n).map(i => `<div class="prow"><div class="pc ${isRtl(tr) ? 'ar' : 'en'}" dir="${isRtl(tr) ? 'rtl' : 'ltr'}">${verses[i - 1] != null ? span(verses[i - 1], i, isRtl(tr)) : ''}</div>
      <div class="pc ${isRtl(par) ? 'ar' : 'en'}" dir="${isRtl(par) ? 'rtl' : 'ltr'}">${pverses[i - 1] != null ? `<span class="v" data-v="${i}"><sup>${vnum(i, isRtl(par))}</sup>${esc(pverses[i - 1])}</span>` : ''}</div></div>`).join('');
  } else {
    chapEl.dir = isRtl(tr) ? 'rtl' : 'ltr';
    chapEl.innerHTML = verses.map((x, i) => span(x, i + 1, isRtl(tr))).join('');
  }
  if (wtags) chapEl.classList.add('wsmode');
  chapEl.onclick = e => { const s = e.target.closest('.v'); if (!s) return; const w = wtags && e.target.closest('.ww'); if (w) openWord(b, c, +s.dataset.v, tr, +w.dataset.wi); else verseSheet(b, c, +s.dataset.v, tr); };
  if (v) { const el = $('#v' + v); if (el) { el.classList.add('flash'); setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150); } }
  if (player.on && player.b === b && player.c === c) markPlaying();
  audioEnabled().then(ok => {
    const btn = $('#listenBtn'); if (!btn || !ok) return;
    btn.hidden = false; btn.onclick = () => playChapter(b, c, isRtl(tr) ? 'ar' : 'en', 1);
  });
};

// ------------------------------------------------------------------ verse sheet
// verse-sheet icons (Lucide, ISC licence)
const VI = {"listen": "<path d=\"M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3\" />", "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" /> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />", "share": "<circle cx=\"18\" cy=\"5\" r=\"3\" /> <circle cx=\"6\" cy=\"12\" r=\"3\" /> <circle cx=\"18\" cy=\"19\" r=\"3\" /> <line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\" /> <line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\" />", "bm": "<path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />", "bmoff": "<path d=\"M15 10H9\" /> <path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />", "note": "<path d=\"M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4\" /> <path d=\"M2 6h4\" /> <path d=\"M2 10h4\" /> <path d=\"M2 14h4\" /> <path d=\"M2 18h4\" /> <path d=\"M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z\" />", "orig": "<path d=\"M15 12h-5\" /> <path d=\"M15 8h-5\" /> <path d=\"M19 17V5a2 2 0 0 0-2-2H4\" /> <path d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\" />", "tr": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" /> <path d=\"M2 12h20\" />", "comm": "<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\" /> <path d=\"M9 18h6\" /> <path d=\"M10 22h4\" />", "meta": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\" />", "img": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\" /> <circle cx=\"9\" cy=\"9\" r=\"2\" /> <path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\" />", "niv": "<path d=\"M15 3h6v6\" /> <path d=\"M10 14 21 3\" /> <path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\" />"};
const vic = k => `<span class="vic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VI[k]}</svg></span>`;
async function verseSheet(b, c, v, tr) {
  const k = key(b, c, v);
  const text = await verseText(tr, b, c, v);
  const ref = refLabel(b, c, v, isRtl(tr) ? 'ar' : 'en');
  const body = `«${text}»\n— ${ref}\n\n${t('كنيسة ملح ونور العربية', 'Salt & Light Arabic Church')}\nhttps://saltlightarabic.church/#/bible/${b}/${c}/${v}`;
  const audio = await audioEnabled();
  const h = hlOf(k), bm = isBm(k), note = noteOf(k);
  const el = sheet(`
    <div class="vs-ref">${esc(ref)}</div>
    <div class="vs-text ${isRtl(tr) ? 'ar' : 'en'}" dir="${isRtl(tr) ? 'rtl' : 'ltr'}" id="vsText">${esc(text)}</div>
    ${canWords(tr) ? `<p class="note vs-whint"><svg class="vs-wico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VI.orig}</svg> ${t('اضغط على أي كلمة في الآية لمعرفة أصلها', 'Tap a word to see its original')}</p>` : ''}
    ${note ? `<div class="vs-note">📝 ${esc(note)}</div>` : ''}
    <div class="hl-row">${HL.map((col, i) => `<button class="hl-dot ${h === i ? 'on' : ''}" style="background:${col}" data-hl="${i}" aria-label="color ${i + 1}">${h === i ? '✓' : ''}</button>`).join('')}
      <button class="hl-dot clear" data-hl="-1" aria-label="clear">⌫</button></div>
    <div class="vs-actions">
      ${audio ? `<button data-a="listen">${vic('listen')}<span>${t('استمع', 'Listen')}</span></button>` : ''}
      <button data-a="copy">${vic('copy')}<span>${t('نسخ', 'Copy')}</span></button>
      <button data-a="share">${vic('share')}<span>${t('مشاركة', 'Share')}</span></button>
      <button data-a="bm">${vic(bm ? 'bmoff' : 'bm')}<span>${bm ? t('إزالة العلامة', 'Remove mark') : t('علامة', 'Bookmark')}</span></button>
      <button data-a="note">${vic('note')}<span>${t('ملاحظة', 'Note')}</span></button>
      <button data-a="orig">${vic('orig')}<span>${t('الكلمات الأصلية', 'Original words')}</span></button>
      <button data-a="tr">${vic('tr')}<span>${t('الترجمات', 'Translations')}</span></button>
      <button data-a="comm">${vic('comm')}<span>${t('التفسير', 'Commentary')}</span></button>
      <button data-a="meta">${vic('meta')}<span>${t('أشخاص وأماكن', 'People & places')}</span></button>
      <button data-a="img">${vic('img')}<span>${t('صورة الآية', 'Verse image')}</span></button>
      <a data-a="niv" href="https://www.bible.com/bible/111/${USFM[b - 1]}.${c}.${v}.NIV" target="_blank" rel="noopener">${vic('niv')}<span>NIV</span></a>
    </div>`);
  if (canWords(tr)) {
    Promise.all([verseTags(b, c, v, tr), bookData(tr, b)]).then(([tg, d]) => {
      const raw = ((d[c - 1] || [])[v - 1] || ''); const x = el.querySelector('#vsText');
      if (tg && x) { x.innerHTML = wordSpans(raw, tg.a); x.classList.add('wsmode'); }
    }).catch(() => {});
  }
  el.addEventListener('click', async e => {
    const ww = e.target.closest('#vsText .ww');
    if (ww) { openWord(b, c, v, tr, +ww.dataset.wi); return; }
    const d = e.target.closest('[data-hl]');
    if (d) {
      const all = store.get('sl_hl', {}); const i = +d.dataset.hl;
      if (i < 0) delete all[k]; else all[k] = i;
      store.set('sl_hl', all); closeSheet(); refreshVerse(b, c, v); return;
    }
    const a = e.target.closest('[data-a]'); if (!a) return;
    switch (a.dataset.a) {
      case 'listen': closeSheet(); playChapter(b, c, isRtl(tr) ? 'ar' : 'en', v); break;
      case 'copy': copyText(body); closeSheet(); break;
      case 'share': share(body); break;
      case 'bm': { let l = store.get('sl_bm', []); l = l.includes(k) ? l.filter(x => x !== k) : [k, ...l]; store.set('sl_bm', l); toast(l.includes(k) ? t('تم حفظ العلامة', 'Bookmark saved') : t('تمت إزالة العلامة', 'Bookmark removed')); closeSheet(); refreshVerse(b, c, v); break; }
      case 'note': noteSheet(b, c, v, ref); break;
      case 'orig': interlinearSheet(b, c, v, tr); break;
      case 'tr': compareSheet(b, c, v); break;
      case 'comm': commentarySheet(b, c, v); break;
      case 'meta': metaSheet(b, c, v); break;
      case 'img': imageSheet(text, ref, isRtl(tr)); break;
    }
  });
}
function refreshVerse(b, c, v) { if (location.hash.startsWith(`#/bible/${b}/${c}`) || location.hash === '#/bible') S.route(); }
function noteSheet(b, c, v, ref) {
  const k = key(b, c, v);
  const el = sheet(`<h3 class="vs-ref">${t('ملاحظتي', 'My note')} — ${esc(ref)}</h3>
    <textarea id="noteTa" class="note-ta" maxlength="3000" placeholder="${t('اكتب ملاحظتك هنا…', 'Write your note…')}">${esc(noteOf(k) || '')}</textarea>
    <p class="note">${t('تُحفظ ملاحظاتك على هذا الجهاز فقط.', 'Notes are saved on this device only.')}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="pill pill-navy" id="nSave">${t('حفظ', 'Save')}</button>
    ${noteOf(k) ? `<button class="pill pill-line" id="nDel" style="color:#C62828!important;border-color:#C62828">${t('حذف', 'Delete')}</button>` : ''}</div>`);
  $('#noteTa').focus();
  el.querySelector('#nSave').onclick = () => { const all = store.get('sl_notes', {}); const s = $('#noteTa').value.trim(); if (s) all[k] = s; else delete all[k]; store.set('sl_notes', all); closeSheet(); toast(t('تم الحفظ ✅', 'Saved ✅')); refreshVerse(b, c, v); };
  const del = el.querySelector('#nDel'); if (del) del.onclick = () => { const all = store.get('sl_notes', {}); delete all[k]; store.set('sl_notes', all); closeSheet(); refreshVerse(b, c, v); };
}
async function compareSheet(b, c, v) {
  const el = sheet(`<h3 class="vs-ref">${t('الترجمات', 'Translations')} — ${esc(refLabel(b, c, v))}</h3><div id="cmp" class="cmp"></div>`, 'wide');
  const box = el.querySelector('#cmp');
  const rows = Object.keys(TR).map(k => `<div class="cmp-row"><b>${esc(t(TR[k].ar, TR[k].en))}</b><p class="${TR[k].rtl ? 'ar' : 'en'}" dir="${TR[k].rtl ? 'rtl' : 'ltr'}" id="cmp_${k}">…</p></div>`).join('')
    + Object.keys(ONLINE).map(k => `<div class="cmp-row"><b>${esc(ONLINE[k])}</b><p class="en" dir="ltr" id="cmp_${k}">…</p></div>`).join('');
  box.innerHTML = rows;
  Object.keys(TR).forEach(k => verseText(k, b, c, v).then(x => { const p = $('#cmp_' + k); if (p) p.textContent = x || '—'; }).catch(() => {}));
  const q = encodeURIComponent(`${BOOKS[b - 1].en} ${c}:${v}`);
  Object.keys(ONLINE).forEach(k => fetch(`https://bible-api.com/${q}?translation=${k}`).then(r => r.json()).then(j => { const p = $('#cmp_' + k); if (p) p.textContent = (j.text || '—').replace(/\s+/g, ' ').trim(); })
    .catch(() => { const p = $('#cmp_' + k); if (p) p.textContent = '—'; }));
}
function commentarySheet(b, c, v) {
  const ew = `https://enduringword.com/bible-commentary/${EW[b - 1]}-${c}/`;
  const ewAr = `https://enduringword.com/bible-commentary/ar/${EW[b - 1]}-${c}/`;
  const hub = `https://biblehub.com/commentaries/${BOOKS[b - 1].en === 'Song of Solomon' ? 'songs' : BOOKS[b - 1].en.toLowerCase().replace(/ /g, '_')}/${c}-${v}.htm`;
  const takla = `https://st-takla.org/Bibles/BibleSearch/showChapter.php?book=${TAKLA[b - 1]}&chapter=${c}`;
  const L = (u, i, a, s) => `<a class="comm" href="${u}" target="_blank" rel="noopener"><span class="ic">${i}</span><span><b>${a}</b><small>${s}</small></span></a>`;
  sheet(`<h3 class="vs-ref">${t('تفسير الآية', 'Commentary')} — ${esc(refLabel(b, c, v))}</h3>
    ${L(takla, '📜', 'تفسير القمص تادرس يعقوب ملطي', 'موقع الأنبا تكلا — صفحة الإصحاح وروابط التفاسير')}
    ${L(ewAr, '📘', 'الكلمة الثابتة — القس ديفيد كوزيك', 'تفسير الإصحاح بالعربية (إن توفّر)')}
    ${L(ew, '📗', 'Enduring Word', 'David Guzik — verse by verse (English)')}
    ${L(hub, '📚', 'English commentaries', 'Matthew Henry, Barnes, Gill… (Bible Hub)')}`);
}
async function metaSheet(b, c, v) {
  const el = sheet(`<h3 class="vs-ref">${t('أشخاص وأماكن', 'People & places')} — ${esc(refLabel(b, c, v))}</h3><div id="mbox"><div class="skeleton" style="min-height:80px"></div></div>`);
  const M = await metaIndex(); const cd = code(b, c, v);
  const ppl = (M.pv[cd] || []).map(i => M.P[i]), pls = (M.lv[cd] || []).map(i => M.L[i]);
  const box = el.querySelector('#mbox');
  box.innerHTML = (!ppl.length && !pls.length) ? `<p class="empty">${t('لا يوجد أشخاص أو أماكن مذكورة في هذه الآية.', 'No people or places in this verse.')}</p>` :
    `${ppl.length ? `<h4>${t('الأشخاص', 'People')}</h4><div class="chip-row">${ppl.map(p => `<a class="chip" href="#/explore/person/${p.i}">${p.g === 'F' ? '👩' : '👤'} ${esc(en() ? p.e : p.a)}</a>`).join('')}</div>` : ''}
     ${pls.length ? `<h4>${t('الأماكن', 'Places')}</h4><div class="chip-row">${pls.map(p => `<a class="chip" href="#/explore/place/${p.i}">📍 ${esc(en() ? p.e : p.a)}</a>`).join('')}</div>` : ''}`;
  box.onclick = e => { if (e.target.closest('a')) closeSheet(); };
}

// ------------------------------------------------------------------ verse image
const IMG_STYLES = [
  { g: ['#0D1A5C', '#16267A', '#2B3FA0'], tx: '#fff', ac: '#E8C46A' }, { img: '/img/verse.jpg', tx: '#fff', ac: '#E8C46A' },
  { img: '/img/news_cross.jpg', tx: '#fff', ac: '#E8C46A' }, { img: '/img/news_bible.jpg', tx: '#fff', ac: '#FFE8A3' },
  { img: '/img/prayer.jpg', tx: '#fff', ac: '#E8C46A' }, { img: '/img/header_bg.jpg', tx: '#fff', ac: '#E8C46A' },
  { g: ['#FFF7E0', '#F6DD94', '#E8C46A'], tx: '#16267A', ac: '#8A6A1F' }, { g: ['#FFFFFF', '#F4F1EA'], tx: '#1F2937', ac: '#B8902F' },
  { g: ['#1E3A8A', '#9D4EDD', '#F59E0B'], tx: '#fff', ac: '#FFE8A3' }, { g: ['#FF9A62', '#E85D75', '#6B2D7B'], tx: '#fff', ac: '#FFF0C2' },
  { g: ['#0F766E', '#14B8A6', '#99F6E4'], tx: '#fff', ac: '#FFF3C4' }, { g: ['#BFE3FF', '#E8F4FF', '#FFFFFF'], tx: '#0D1A5C', ac: '#2563EB' },
];
function imageSheet(text, ref, rtl) {
  let si = 0;
  const el = sheet(`<h3 class="vs-ref">${t('صورة الآية', 'Verse image')}</h3>
    <canvas id="vimg" width="1080" height="1080" class="vimg"></canvas>
    <div class="styles">${IMG_STYLES.map((s, i) => `<button data-s="${i}" class="${i === 0 ? 'on' : ''}" style="background:${s.img ? `url(${s.img}) center/cover` : `linear-gradient(135deg,${s.g.join(',')})`}" aria-label="style ${i + 1}"></button>`).join('')}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="pill pill-navy" id="imgDl">⬇️ ${t('حفظ الصورة', 'Save image')}</button><button class="pill pill-line" id="imgSh">📤 ${t('مشاركة', 'Share')}</button></div>`, 'wide');
  const cv = el.querySelector('#vimg');
  const draw = async () => {
    const s = IMG_STYLES[si], x = cv.getContext('2d'), W = 1080;
    if (s.img) {
      const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s.img; });
      if (im) { const sc = Math.max(W / im.width, W / im.height); x.drawImage(im, (W - im.width * sc) / 2, (W - im.height * sc) / 2, im.width * sc, im.height * sc); }
      x.fillStyle = 'rgba(0,15,40,.55)'; x.fillRect(0, 0, W, W);
    } else { const g = x.createLinearGradient(0, 0, W, W); s.g.forEach((col, i) => g.addColorStop(i / (s.g.length - 1), col)); x.fillStyle = g; x.fillRect(0, 0, W, W); }
    await document.fonts.ready;
    const font = rtl ? '"Amiri","Cairo",serif' : 'Georgia,serif';
    let size = 64, lines;
    x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.fillStyle = s.tx;
    const wrapT = sz => { x.font = `${rtl ? 700 : 400} ${sz}px ${font}`; const words = `«${text}»`.split(/\s+/), out = []; let cur = '';
      words.forEach(w => { const tst = cur ? cur + ' ' + w : w; if (x.measureText(tst).width > W - 170 && cur) { out.push(cur); cur = w; } else cur = tst; }); if (cur) out.push(cur); return out; };
    for (; size >= 30; size -= 3) { lines = wrapT(size); if (lines.length * size * 1.65 < W - 330) break; }
    const lh = size * 1.65, top = (W - lines.length * lh) / 2 - 40;
    lines.forEach((l, i) => x.fillText(l, W / 2, top + (i + 0.8) * lh));
    x.fillStyle = s.ac; x.font = `700 40px "Cairo",sans-serif`; x.fillText(ref, W / 2, top + lines.length * lh + 70);
    x.globalAlpha = .85; x.font = `600 28px "Cairo",sans-serif`; x.fillStyle = s.tx;
    x.fillText(t('كنيسة ملح ونور العربية', 'Salt & Light Arabic Church') + '  •  saltlightarabic.church', W / 2, W - 60); x.globalAlpha = 1;
  };
  draw();
  el.querySelector('.styles').onclick = e => { const bt = e.target.closest('[data-s]'); if (!bt) return; si = +bt.dataset.s; $$('.styles button', el).forEach(z => z.classList.toggle('on', z === bt)); draw(); };
  const blob = () => new Promise(r => cv.toBlob(r, 'image/png'));
  el.querySelector('#imgDl').onclick = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = 'verse.png'; a.click(); };
  el.querySelector('#imgSh').onclick = async () => {
    const f = new File([await blob()], 'verse.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { return; }
    el.querySelector('#imgDl').click();
  };
}

// ------------------------------------------------------------------ audio Bible
function ensureBar() {
  let bar = $('#audioBar');
  if (bar) return bar;
  bar = document.createElement('div'); bar.id = 'audioBar'; bar.className = 'audio-bar';
  bar.innerHTML = `<button id="abPlay" aria-label="play">⏸</button><div class="ab-mid"><b id="abTitle"></b><input type="range" id="abSeek" min="0" max="100" value="0"><small class="ab-copy"><span id="abCopy"></span> <a href="https://www.digitalbibleplatform.com/terms-conditions" target="_blank" rel="noopener" id="abTerms"></a></small></div>
    <button id="abSpeed" aria-label="speed">1×</button><button id="abClose" aria-label="close">✕</button>`;
  document.body.appendChild(bar);
  const a = player.audio = new Audio(); a.preload = 'auto';
  $('#abPlay').onclick = () => (a.paused ? a.play() : a.pause());
  a.onplay = () => { $('#abPlay').textContent = '⏸'; }; a.onpause = () => { $('#abPlay').textContent = '▶'; };
  const speeds = [1, 1.25, 1.5, 0.75]; let si = 0;
  $('#abSpeed').onclick = () => { si = (si + 1) % speeds.length; a.playbackRate = speeds[si]; $('#abSpeed').textContent = speeds[si] + '×'; };
  $('#abClose').onclick = () => { a.pause(); bar.remove(); player.on = false; $$('.v.playing').forEach(x => x.classList.remove('playing')); };
  $('#abSeek').oninput = e => { if (a.duration) a.currentTime = a.duration * e.target.value / 100; };
  a.ontimeupdate = () => { if (a.duration) $('#abSeek').value = (a.currentTime / a.duration) * 100; markPlaying(); };
  a.onended = () => { const nb = player.c < BOOKS[player.b - 1].ch ? [player.b, player.c + 1] : player.b < 66 ? [player.b + 1, 1] : null; if (nb) { location.hash = `#/bible/${nb[0]}/${nb[1]}`; playChapter(nb[0], nb[1], player.lang, 1); } };
  return bar;
}
function markPlaying() {
  if (!player.on || !player.ts.length || !location.hash.startsWith(`#/bible/${player.b}/${player.c}`) && !(location.hash === '#/bible')) return;
  const tm = player.audio.currentTime; let cur = 0;
  for (const [v, s] of player.ts) { if (s <= tm + 0.2) cur = v; else break; }
  if (cur === player.cur) return; player.cur = cur;
  $$('.v.playing').forEach(x => x.classList.remove('playing'));
  const el = $('#v' + cur); if (el) { el.classList.add('playing'); const r = el.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 90) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
async function playChapter(b, c, lang, fromV) {
  ensureBar(); const a = player.audio;
  $('#abTitle').textContent = `${refLabel(b, c, null, lang)} — ${t('جاري التحميل…', 'loading…')}`;
  try {
    const r = await hubGet(`audio&lang=${lang}&book=${USFM[b - 1]}&chapter=${c}&t=${b <= 39 ? 'OT' : 'NT'}`);
    if (!r.ok || !r.url) throw new Error(r.error);
    Object.assign(player, { b, c, lang, ts: r.ts || [], on: true, cur: 0 });
    a.src = r.url; a.load();
    const start = fromV > 1 ? ((player.ts.find(x => x[0] === fromV) || [0, 0])[1]) : 0;
    a.onloadedmetadata = () => { if (start) a.currentTime = start; };
    await a.play().catch(() => {});
    $('#abTitle').textContent = refLabel(b, c, null, lang);
    const cp = String(r.copyright || '').trim(), ce = $('#abCopy');
    ce.textContent = cp ? '© ' + cp.replace(/^©\s*/, '').replace(/\s*\n+\s*/g, ' · ') : t('تسجيل صوتي: Faith Comes By Hearing', 'Audio: Faith Comes By Hearing');
    ce.title = cp; ce.onclick = () => ce.parentElement.classList.toggle('open');
    $('#abTerms').textContent = t('شروط الاستخدام', 'Terms of use');
  } catch (e) { $('#abTitle').textContent = t('الصوت غير متاح لهذا الإصحاح', 'Audio not available for this chapter'); }
}

// ================================================================== SEARCH
pages.search = async (main, args) => {
  await books();
  const p = prefs(); const q0 = decodeURIComponent(args.join('/') || '');
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('search')}
    <form class="search-form" id="sForm"><input id="sQ" type="search" value="${esc(q0)}" placeholder="${t('ابحث عن كلمة أو آية… مثال: محبة أو يوحنا ٣: ١٦', 'Search a word or reference… e.g. love or John 3:16')}" autocomplete="off" enterkeyhint="search">
      <select id="sTr">${Object.keys(TR).map(k => `<option value="${k}" ${k === (TR[p.tr] ? p.tr : 'ar') ? 'selected' : ''}>${t(TR[k].ar, TR[k].en)}</option>`).join('')}</select>
      <select id="sScope"><option value="all">${t('الكتاب كله', 'Whole Bible')}</option><option value="ot">${t('العهد القديم', 'Old Testament')}</option><option value="nt">${t('العهد الجديد', 'New Testament')}</option></select>
      <button class="pill pill-navy" type="submit">🔍 ${t('بحث', 'Search')}</button></form>
    <div id="sProg" class="prog" hidden><div></div></div><div id="sRes"></div></div></section>`;
  $('#sForm').onsubmit = e => { e.preventDefault(); const q = $('#sQ').value.trim(); if (q) { history.replaceState(null, '', '#/search/' + encodeURIComponent(q)); run(); } };
  async function run() {
    const q = $('#sQ').value.trim(), tr = $('#sTr').value, scope = $('#sScope').value, E = !isRtl(tr), res = $('#sRes');
    if (!q) return;
    // reference?  "يوحنا 3:16" / "John 3"
    const m = q.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/^(.+?)\s+(\d{1,3})(?:\s*[:.،,]\s*(\d{1,3}))?$/);
    if (m) {
      const nm = norm(m[1].trim(), false).toLowerCase();
      const bi = BOOKS.findIndex(x => norm(x.ar, false) === nm || x.en.toLowerCase() === nm) + 1 || BOOKS.findIndex(x => norm(x.ar, false).startsWith(nm) || x.en.toLowerCase().startsWith(nm)) + 1;
      if (bi && +m[2] <= BOOKS[bi - 1].ch) { location.hash = `#/bible/${bi}/${m[2]}${m[3] ? '/' + m[3] : ''}`; return; }
    }
    const words = norm(q, E).split(/\s+/).filter(Boolean);
    const list = scope === 'ot' ? range(1, 39) : scope === 'nt' ? range(40, 66) : range(1, 66);
    const prog = $('#sProg'); prog.hidden = false; let done = 0, out = [], total = 0;
    res.innerHTML = '';
    for (let i = 0; i < list.length; i += 8) {
      const chunk = list.slice(i, i + 8);
      const ds = await Promise.all(chunk.map(b => bookData(tr, b).catch(() => [])));
      ds.forEach((d, j) => d.forEach((ch, ci) => ch.forEach((vt, vi) => {
        const n = norm(vt, E); if (words.every(w => n.includes(w))) { total++; if (out.length < 400) out.push([chunk[j], ci + 1, vi + 1, vt]); }
      })));
      done += chunk.length; prog.firstElementChild.style.width = (done / list.length * 100) + '%';
    }
    prog.hidden = true;
    const mark = s => { let h = esc(s); if (E) words.forEach(w => { h = h.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), x => `<mark>${x}</mark>`); }); return h; };
    res.innerHTML = `<p class="muted">${t(`${num(total)} نتيجة`, `${total} results`)}${total > out.length ? t(` — أول ${num(out.length)} فقط`, ` — showing first ${out.length}`) : ''}</p>` +
      out.map(([b, c, v, vt]) => `<a class="sres" href="#/bible/${b}/${c}/${v}"><b>${esc(refLabel(b, c, v, E ? 'en' : 'ar'))}</b><span class="${E ? 'en' : 'ar'}" dir="${E ? 'ltr' : 'rtl'}">${mark(vt)}</span></a>`).join('') ||
      `<p class="empty">${t('لا توجد نتائج', 'No results')}</p>`;
  }
  if (q0) run(); else $('#sQ').focus();
};

// ================================================================== MY BIBLE
pages.mybible = async (main, args) => {
  await books();
  const tab = args[0] || 'bm', p = prefs(), tr = TR[p.tr] ? p.tr : 'ar';
  const bm = store.get('sl_bm', []), hl = store.get('sl_hl', {}), notes = store.get('sl_notes', {});
  const keys = tab === 'bm' ? bm : tab === 'hl' ? Object.keys(hl).sort(cmpKey) : Object.keys(notes).sort(cmpKey);
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('mybible')}
    <div class="chip-row" style="margin:6px 0 20px">${[['bm', 'العلامات', 'Bookmarks', bm.length], ['hl', 'الآيات الملونة', 'Highlights', Object.keys(hl).length], ['notes', 'ملاحظاتي', 'Notes', Object.keys(notes).length]]
      .map(([k, a, e, n]) => `<a class="chip ${tab === k ? 'on' : ''}" href="#/mybible/${k}">${t(a, e)} (${num(n)})</a>`).join('')}</div>
    <div id="myList">${keys.length ? '' : `<p class="empty">${tab === 'bm' ? t('لا توجد علامات بعد. اضغط على أي آية واختر «علامة».', 'No bookmarks yet. Tap a verse and choose “Bookmark”.') : tab === 'hl' ? t('لا توجد آيات ملونة بعد.', 'No highlights yet.') : t('لا توجد ملاحظات بعد.', 'No notes yet.')}</p>`}</div>
    <div class="backup"><h3>${t('نسخة احتياطية', 'Backup')}</h3><p class="note">${t('علاماتك وملاحظاتك محفوظة على هذا المتصفح فقط. نزّل نسخة لتنقلها لجهاز آخر.', 'Your marks and notes are saved in this browser only. Download a copy to move them to another device.')}</p>
      <button class="pill pill-line" id="bkDl">⬇️ ${t('تنزيل نسخة', 'Download backup')}</button> <label class="pill pill-line" style="cursor:pointer">⬆️ ${t('استرجاع', 'Restore')}<input type="file" id="bkUp" accept="application/json" hidden></label></div>
  </div></section>`;
  const box = $('#myList');
  for (const k of keys) {
    const [b, c, v] = k.split('.').map(Number);
    const row = document.createElement('div'); row.className = 'card card-pad my-item';
    row.innerHTML = `<div class="my-head"><a href="#/bible/${b}/${c}/${v}"><b>${esc(refLabel(b, c, v))}</b></a>${tab === 'hl' ? `<span class="hl-sw" style="background:${HL[hl[k]]}"></span>` : ''}<button class="copy" data-del="${k}">${t('حذف', 'Remove')}</button></div>
      <p class="${isRtl(tr) ? 'ar' : 'en'}" dir="${isRtl(tr) ? 'rtl' : 'ltr'}">…</p>${tab === 'notes' ? `<div class="vs-note">📝 ${esc(notes[k])}</div>` : ''}`;
    box.appendChild(row);
    verseText(tr, b, c, v).then(x => { row.querySelector('p').textContent = x; });
  }
  box.onclick = e => {
    const d = e.target.closest('[data-del]'); if (!d) return; const k = d.dataset.del;
    if (tab === 'bm') store.set('sl_bm', store.get('sl_bm', []).filter(x => x !== k));
    else { const name = tab === 'hl' ? 'sl_hl' : 'sl_notes'; const o = store.get(name, {}); delete o[k]; store.set(name, o); }
    S.route();
  };
  $('#bkDl').onclick = () => {
    const data = { v: 1, bm: store.get('sl_bm', []), hl: store.get('sl_hl', {}), notes: store.get('sl_notes', {}), plans: store.get('sl_plans', {}) };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })); a.download = 'saltlight-bible-backup.json'; a.click();
  };
  $('#bkUp').onchange = async e => {
    try { const d = JSON.parse(await e.target.files[0].text());
      store.set('sl_bm', [...new Set([...(d.bm || []), ...store.get('sl_bm', [])])]);
      store.set('sl_hl', Object.assign(store.get('sl_hl', {}), d.hl || {})); store.set('sl_notes', Object.assign(store.get('sl_notes', {}), d.notes || {}));
      if (d.plans) store.set('sl_plans', Object.assign(store.get('sl_plans', {}), d.plans));
      toast(t('تم الاسترجاع ✅', 'Restored ✅')); S.route();
    } catch (err) { toast(t('الملف غير صالح', 'Invalid file')); }
  };
};
function cmpKey(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }

// ================================================================== READING PLANS
function schedule(pl) {
  const all = []; pl.books.forEach(b => { for (let c = 1; c <= BOOKS[b - 1].ch; c++) all.push([b, c]); });
  const out = []; for (let d = 0; d < pl.days; d++) out.push(all.slice(Math.floor(d * all.length / pl.days), Math.floor((d + 1) * all.length / pl.days)));
  return out;
}
function dayLabel(day) {
  const parts = []; let i = 0;
  while (i < day.length) { const b = day[i][0], f = day[i][1]; let l = f; while (i + 1 < day.length && day[i + 1][0] === b && day[i + 1][1] === l + 1) { i++; l = day[i][1]; }
    parts.push(f === l ? `${bname(b)} ${num(f)}` : `${bname(b)} ${num(f)}–${num(l)}`); i++; }
  return parts.join(en() ? ', ' : '، ');
}
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysSince = s => Math.round((Date.parse(todayKey() + 'T00:00:00Z') - Date.parse(s + 'T00:00:00Z')) / 864e5);
pages.plans = async (main) => {
  await books();
  const st = store.get('sl_plans', {}); // {active:id, start:'yyyy-mm-dd', done:{id:[days]}}
  const act = PLANS.find(p => p.id === st.active);
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('plans')}
    <div id="churchPlan"></div>
    ${act ? activePlanHtml(act, st) : ''}
    <h2 class="display" style="color:var(--navy);margin-top:30px">${t('اختر خطة قراءة', 'Choose a reading plan')}</h2>
    <div class="grid g2">${PLANS.map(p => `<div class="card card-pad plan-card" style="border-top:5px solid ${p.color}">
      <div class="plan-ic" style="background:${p.color}">${p.ic}</div><h3>${t(p.ar, p.en)}</h3><p class="muted">${t(p.dAr, p.dEn)}</p>
      ${st.active === p.id ? `<span class="chip on">${t('الخطة الحالية', 'Current plan')}</span>` : `<button class="pill pill-navy" data-start="${p.id}">${t('ابدأ الخطة', 'Start plan')}</button>`}</div>`).join('')}</div>
  </div></section>`;
  main.onclick = e => {
    const s = e.target.closest('[data-start]');
    if (s) { if (st.active && !confirm(t('ستبدأ خطة جديدة بدل الحالية. متابعة؟', 'Start a new plan instead of the current one?'))) return;
      store.set('sl_plans', { ...st, active: s.dataset.start, start: todayKey(), done: { ...(st.done || {}), [s.dataset.start]: [] } }); toast(t('بدأت الخطة 🙏', 'Plan started 🙏')); S.route(); return; }
    const dn = e.target.closest('[data-day]');
    if (dn) { const d = +dn.dataset.day, cur = store.get('sl_plans', {}); const l = new Set((cur.done || {})[cur.active] || []); l.has(d) ? l.delete(d) : l.add(d);
      cur.done = { ...(cur.done || {}), [cur.active]: [...l] }; store.set('sl_plans', cur); S.route(); return; }
    if (e.target.closest('#stopPlan')) { if (confirm(t('إيقاف الخطة الحالية؟', 'Stop the current plan?'))) { const cur = store.get('sl_plans', {}); delete cur.active; store.set('sl_plans', cur); S.route(); } }
  };
  renderChurchPlan();
};
function activePlanHtml(p, st) {
  const sch = schedule(p), done = new Set((st.done || {})[p.id] || []);
  const today = Math.min(Math.max(0, daysSince(st.start)), p.days - 1);
  const pct = Math.round(done.size / p.days * 100);
  const dayRow = (d, big) => `<div class="pday ${done.has(d) ? 'done' : ''} ${d === today ? 'today' : ''}">
    <button class="pchk" data-day="${d}" aria-label="done">${done.has(d) ? '✓' : ''}</button>
    <div><small>${t('اليوم', 'Day')} ${num(d + 1)}${d === today ? t(' — قراءة اليوم', ' — today') : ''}</small><div class="plinks">${sch[d].map(([b, c]) => `<a href="#/bible/${b}/${c}">${esc(bname(b))} ${num(c)}</a>`).join(' ')}</div></div></div>`;
  return `<div class="card card-pad gold-top active-plan"><div class="sec-head" style="margin-bottom:10px"><div><p class="kicker" style="margin:0">${t('خطتي', 'My plan')}</p><h2 class="display" style="color:var(--navy);margin:0">${t(p.ar, p.en)}</h2></div>
    <button class="copy" id="stopPlan">${t('إيقاف', 'Stop')}</button></div>
    <div class="pbar"><div style="width:${pct}%"></div></div><p class="note">${t(`أنجزت ${num(done.size)} من ${num(p.days)} يومًا (${num(pct)}٪)`, `${done.size} of ${p.days} days done (${pct}%)`)}</p>
    <h3>${t('قراءة اليوم', "Today's reading")}</h3>${dayRow(today, true)}
    <details><summary>${t('كل الأيام', 'All days')}</summary><div class="pdays">${sch.map((_, d) => dayRow(d)).join('')}</div></details></div>`;
}
async function renderChurchPlan() {
  const box = $('#churchPlan'); if (!box) return;
  let r; try { r = await hubPost({ action: 'church_plan_get', owner: ownerId() }); } catch (e) { return; }
  if (!r || !r.ok || !r.plan) return;
  const p = r.plan, bi = BOOKS.findIndex(x => x.en === p.book) + 1; if (!bi) return;
  const day = Math.min(Math.max(r.day, 0), p.days - 1), started = r.day >= 0, ended = r.day >= p.days;
  const chs = d => range(p.from + d * p.per, Math.min(p.to, p.from + d * p.per + p.per - 1));
  const mine = new Set(r.mine || []);
  box.innerHTML = `<div class="card card-pad church-plan"><p class="kicker" style="margin:0">⛪ ${t('قراءة الكنيسة معًا', 'Reading together as a church')}</p>
    <h2 class="display" style="color:var(--navy);margin:4px 0">${esc(p.title || `${bname(bi)} ${num(p.from)}–${num(p.to)}`)}</h2>
    ${!started ? `<p class="muted">${t('تبدأ الخطة يوم', 'Starts on')} ${esc(p.start)}</p>` : ended ? `<p class="muted">${t('انتهت الخطة — شكرًا لكل من شارك 🙏', 'The plan has ended — thank you all 🙏')}</p>` : `
      <p class="muted">${t('اليوم', 'Day')} ${num(day + 1)} ${t('من', 'of')} ${num(p.days)} · ${t(`${num(r.readers)} يقرأون معنا`, `${r.readers} reading together`)} · ${t(`${num(r.todayCount)} قرأوا اليوم`, `${r.todayCount} read today`)}</p>
      <div class="plinks big">${chs(day).map(c => `<a class="pill pill-line" href="#/bible/${bi}/${c}">📖 ${esc(bname(bi))} ${num(c)}</a>`).join(' ')}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:14px">
        <input id="cpName" class="cp-name" maxlength="30" placeholder="${t('اسمك (اختياري)', 'Your name (optional)')}" value="${esc(store.get('sl_name', ''))}">
        <button class="pill ${mine.has(day) ? 'pill-line' : 'pill-navy'}" id="cpRead">${mine.has(day) ? t('✓ قرأت اليوم (تراجع)', '✓ Read today (undo)') : t('قرأت قراءة اليوم', "I've read today's reading")}</button></div>`}
  </div>`;
  const btn = $('#cpRead'); if (!btn) return;
  btn.onclick = async () => {
    btn.disabled = true; const name = $('#cpName').value.trim(); store.set('sl_name', name);
    try { const x = await hubPost({ action: 'church_plan_read', owner: ownerId(), day, name, undo: mine.has(day) }); if (x.ok) toast(mine.has(day) ? t('تم التراجع', 'Undone') : t('رائع! 🙏', 'Great! 🙏')); } catch (e) {}
    renderChurchPlan();
  };
}

// ================================================================== EXPLORE
pages.explore = async (main, args) => {
  await books();
  const [sub, id] = args;
  if (sub === 'map') return exploreMap(main, id);
  if (sub === 'journey') return exploreJourney(main, id);
  if (sub === 'timeline') return exploreTimeline(main, id);
  if (sub === 'people') return explorePeople(main);
  if (sub === 'person') return explorePerson(main, +id);
  if (sub === 'place') return explorePlace(main, +id);
  const M = await metaIndex();
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}
    <h1 class="display" style="color:var(--navy)">${t('استكشف الكتاب المقدس', 'Explore the Bible')}</h1>
    <div class="grid g2 explore-grid">
      <a class="card ex-card" href="#/explore/map"><span class="ex-ic">🗺</span><b>${t('خريطة الكتاب المقدس ثلاثية الأبعاد', '3D Bible map')}</b><small>${t(`${num(M.places.length)} مكان على خريطة بتضاريس حقيقية`, `${M.places.length} places on a real-terrain map`)}</small></a>
      <a class="card ex-card" href="#/explore/journey"><span class="ex-ic">🧭</span><b>${t('رحلات الكتاب المقدس', 'Bible journeys')}</b><small>${t('إبراهيم، الخروج، حياة المسيح، رحلات بولس', 'Abraham, the Exodus, the life of Christ, Paul')}</small></a>
      <a class="card ex-card" href="#/explore/timeline"><span class="ex-ic">⏳</span><b>${t('الخط الزمني', 'Timeline')}</b><small>${t(`${num(M.events.length)} حدثًا من الخليقة إلى الكنيسة الأولى`, `${M.events.length} events from creation to the early church`)}</small></a>
      <a class="card ex-card" href="#/explore/people"><span class="ex-ic">👥</span><b>${t('شخصيات الكتاب المقدس', 'People of the Bible')}</b><small>${t('مَن هو، وعائلته، ونسبه، وأين ذُكر', 'Who they were, their family and where they appear')}</small></a>
    </div>
    <p class="note" style="margin-top:24px">${t('البيانات من Theographic Bible Metadata (CC BY-SA 4.0) مع مطابقة الأسماء لترجمة فاندايك.', 'Data from Theographic Bible Metadata (CC BY-SA 4.0).')}</p>
  </div></section>`;
};
const pName = p => (en() ? p.e : p.a);
function mapFrame(h = '70vh') { return `<div class="map-wrap" style="height:${h}"><iframe id="bmap" src="/map.html" title="Bible map" allow="fullscreen"></iframe></div>`; }
function mapReady() {
  return new Promise(res => {
    const f = $('#bmap'); const done = () => res(f.contentWindow);
    const onMsg = e => { if (e.source === f.contentWindow && e.data && e.data.t === 'ready') { removeEventListener('message', onMsg); done(); } };
    addEventListener('message', onMsg);
    setTimeout(() => { removeEventListener('message', onMsg); done(); }, 12000);
  });
}
async function exploreMap(main, focus) {
  const M = await metaIndex();
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}
    <div class="map-head"><a href="#/explore">${t('→ استكشف', '← Explore')}</a><input id="plQ" type="search" placeholder="${t('ابحث عن مكان… مثال: أورشليم', 'Find a place… e.g. Jerusalem')}" autocomplete="off"></div>
    <div id="plHits" class="chip-row"></div>${mapFrame()}<div id="plInfo"></div></div></section>`;
  const sorted = M.places.filter(p => p.y && p.x).sort((a, b) => (b.v || []).length - (a.v || []).length);
  const w = await mapReady();
  try { w.setPlaces(sorted.map(p => ({ i: p.i, a: pName(p), y: p.y, x: p.x }))); } catch (e) {}
  const show = id => { try { w.flyTo(id); } catch (e) {} placeInfo(id); };
  addEventListener('message', function h(e) { if (!$('#bmap')) return removeEventListener('message', h); if (e.data && e.data.t === 'place') placeInfo(e.data.i); });
  $('#plQ').oninput = e => {
    const q = norm(e.target.value.trim(), false).toLowerCase();
    $('#plHits').innerHTML = q.length < 2 ? '' : sorted.filter(p => norm(p.a, false).includes(q) || p.e.toLowerCase().includes(q)).slice(0, 12)
      .map(p => `<button class="chip" data-pl="${p.i}">📍 ${esc(pName(p))}</button>`).join('');
  };
  $('#plHits').onclick = e => { const b = e.target.closest('[data-pl]'); if (b) show(+b.dataset.pl); };
  if (focus) setTimeout(() => show(+focus), 600);
}
async function placeInfo(id) {
  const M = await metaIndex(); const p = M.L[id]; const box = $('#plInfo'); if (!p || !box) return;
  const refs = (p.v || []).slice(0, 12);
  box.innerHTML = `<div class="card card-pad" style="margin-top:16px"><h3>📍 ${esc(pName(p))} <small class="muted">${esc(t(...(PLACE_T[p.t] || ['', ''])))}</small></h3>
    <p class="muted">${t(`ذُكر في ${num((p.v || []).length)} آية`, `Mentioned in ${(p.v || []).length} verses`)}</p><div class="vlist" id="plV"></div>
    <a href="#/explore/place/${p.i}">${t('كل الآيات ←', 'All verses →')}</a></div>`;
  verseList($('#plV'), refs);
}
async function verseList(box, refs) {
  const tr = prefs().tr in TR ? prefs().tr : 'ar';
  box.innerHTML = refs.map(cd => { const [b, c, v] = decode(cd); return `<a class="vli" href="#/bible/${b}/${c}/${v}"><b>${esc(refLabel(b, c, v))}</b><span id="vl${cd}" class="${isRtl(tr) ? 'ar' : 'en'}" dir="${isRtl(tr) ? 'rtl' : 'ltr'}">…</span></a>`; }).join('');
  refs.forEach(cd => { const [b, c, v] = decode(cd); verseText(tr, b, c, v).then(x => { const s = document.getElementById('vl' + cd); if (s) s.textContent = x; }).catch(() => {}); });
}
async function explorePlace(main, id) {
  const M = await metaIndex(); const p = M.L[id];
  if (!p) return pages['404'](main);
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}<a href="#/explore/map/${id}">${t('→ على الخريطة', '← On the map')}</a>
    <h1 class="display" style="color:var(--navy)">📍 ${esc(pName(p))}</h1><p class="muted">${esc(t(...(PLACE_T[p.t] || ['', ''])))} · ${t(`ذُكر في ${num((p.v || []).length)} آية`, `${(p.v || []).length} verses`)}</p>
    <div class="vlist" id="pv"></div></div></section>`;
  verseList($('#pv'), (p.v || []).slice(0, 200));
}
async function exploreJourney(main, id) {
  const M = await metaIndex();
  const jt = j => (en() ? (JOURNEY_EN[j.id] || [j.a])[0] : j.a), jd = j => (en() ? (JOURNEY_EN[j.id] || [, j.d])[1] : j.d);
  if (!id) {
    main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}<a href="#/explore">${t('→ استكشف', '← Explore')}</a>
      <h1 class="display" style="color:var(--navy)">${t('رحلات الكتاب المقدس', 'Bible journeys')}</h1>
      <div class="grid g2">${M.journeys.map(j => `<a class="card card-pad ex-card" href="#/explore/journey/${j.id}" style="border-top:5px solid ${j.c}"><span class="ex-ic">🧭</span><b>${esc(jt(j))}</b><small>${esc(jd(j))} · ${t(`${num(j.s.length)} محطة`, `${j.s.length} stops`)}</small></a>`).join('')}</div></div></section>`;
    return;
  }
  const j = M.journeys.find(x => x.id === id); if (!j) return pages['404'](main);
  let k = 0;
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}<a href="#/explore/journey">${t('→ الرحلات', '← Journeys')}</a>
    <h1 class="display" style="color:var(--navy);margin:6px 0">${esc(jt(j))}</h1><p class="muted" style="margin-top:0">${esc(jd(j))}</p>
    ${mapFrame('60vh')}
    <div class="card card-pad jstop"><div class="jnav"><button class="pill pill-line" id="jPrev">${t('→ السابق', '← Back')}</button><b id="jCount"></b><button class="pill pill-navy" id="jNext">${t('التالي ←', 'Next →')}</button></div>
      <h3 id="jName"></h3><p id="jNote"></p><a id="jRef" class="vli"></a></div></div></section>`;
  const w = await mapReady();
  const places = M.L;
  try { w.showJourney({ c: j.c, s: j.s.map(s => ({ a: en() ? ((places[s.p] || {}).e || s.a) : s.a, y: s.y, x: s.x })) }); } catch (e) {}
  const tr = prefs().tr in TR ? prefs().tr : 'ar';
  const show = n => {
    k = Math.max(0, Math.min(j.s.length - 1, n)); const s = j.s[k];
    try { w.goStop(k); } catch (e) {}
    $('#jCount').textContent = `${num(k + 1)} / ${num(j.s.length)}`;
    $('#jName').textContent = `${num(k + 1)}. ${en() ? ((places[s.p] || {}).e || s.a) : s.a}`;
    $('#jNote').textContent = en() ? '' : (s.n || '');
    const [b, c, v] = decode(s.r); const a = $('#jRef'); a.href = `#/bible/${b}/${c}/${v}`;
    a.innerHTML = `<b>${esc(refLabel(b, c, v))}</b><span class="${isRtl(tr) ? 'ar' : 'en'}">…</span>`;
    verseText(tr, b, c, v).then(x => { const sp = a.querySelector('span'); if (sp) sp.textContent = x; });
  };
  addEventListener('message', function h(e) { if (!$('#bmap')) return removeEventListener('message', h); if (e.data && e.data.t === 'stop') show(e.data.k); });
  $('#jPrev').onclick = () => show(k - 1); $('#jNext').onclick = () => show(k + 1);
  setTimeout(() => show(0), 900);
}
function eraOf(e) {
  const y = e.y, id = e.i;
  if (id >= 304 && id <= 385) return 8; if (y >= -6) return 7; if (y < -2000) return 0; if (y < -1570) return 1; if (y < -1440) return 2;
  if (y < -1095) return 3; if (y < -975) return 4; if (y < -605) return 5; return 6;
}
const yearLabel = e => (e.y < -2100 ? '' : en() ? (e.y < 0 ? `c. ${-e.y} BC` : `c. AD ${e.y || 1}`) : (e.y < 0 ? `نحو ${ar(-e.y)} ق.م` : `نحو ${ar(e.y || 1)} م`));
async function exploreTimeline(main, era) {
  const M = await metaIndex(); const E = Math.max(0, Math.min(8, +era || 0));
  const list = M.events.filter(e => eraOf(e) === E).sort((a, b) => a.y - b.y || a.i - b.i);
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}<a href="#/explore">${t('→ استكشف', '← Explore')}</a>
    <h1 class="display" style="color:var(--navy)">${t('الخط الزمني', 'Timeline')}</h1>
    <div class="chip-row era-row">${ERAS.map((x, i) => `<a class="chip ${i === E ? 'on' : ''}" href="#/explore/timeline/${i}">${esc(t(x[0], x[1]))}</a>`).join('')}</div>
    <div class="tline">${list.map(e => { const r = (e.v || [])[0]; const [b, c, v] = r ? decode(r) : []; return `<div class="tev"><span class="tdot"></span><div>
      <small class="muted">${esc(yearLabel(e))}</small><h3>${esc(en() ? e.en : e.a)}</h3>
      ${r ? `<a href="#/bible/${b}/${c}/${v}">📖 ${esc(refLabel(b, c, v))}</a>` : ''}
      ${(e.pp || []).length ? `<div class="chip-row" style="margin-top:6px">${e.pp.slice(0, 8).map(i => M.P[i]).filter(Boolean).map(p => `<a class="chip sm" href="#/explore/person/${p.i}">${esc(pName(p))}</a>`).join('')}</div>` : ''}
    </div></div>`; }).join('')}</div>
    <div class="ch-nav">${E > 0 ? `<a class="pill pill-line" href="#/explore/timeline/${E - 1}">${t('→ ', '← ')}${esc(t(...ERAS[E - 1]))}</a>` : '<span></span>'}${E < 8 ? `<a class="pill pill-navy" href="#/explore/timeline/${E + 1}">${esc(t(...ERAS[E + 1]))}${t(' ←', ' →')}</a>` : ''}</div>
  </div></section>`;
}
async function explorePeople(main) {
  const M = await metaIndex();
  const sorted = M.people.slice().sort((a, b) => (b.v || []).length - (a.v || []).length);
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}<a href="#/explore">${t('→ استكشف', '← Explore')}</a>
    <h1 class="display" style="color:var(--navy)">${t('شخصيات الكتاب المقدس', 'People of the Bible')}</h1>
    <input id="ppQ" class="big-search" type="search" placeholder="${t('ابحث عن شخص… مثال: داود', 'Search a person… e.g. David')}" autocomplete="off">
    <div id="ppL" class="people-grid"></div><p class="note center" id="ppMore"></p></div></section>`;
  const render = () => {
    const q = norm($('#ppQ').value.trim(), false).toLowerCase();
    const hits = q ? sorted.filter(p => norm(p.a, false).includes(q) || p.e.toLowerCase().includes(q)) : sorted;
    $('#ppL').innerHTML = hits.slice(0, 120).map(p => `<a class="person" href="#/explore/person/${p.i}"><span class="av ${p.g === 'F' ? 'f' : ''}">${esc(pName(p).charAt(0))}</span><span><b>${esc(pName(p))}</b><small>${t(`${num((p.v || []).length)} آية`, `${(p.v || []).length} verses`)}</small></span></a>`).join('');
    $('#ppMore').textContent = hits.length > 120 ? t(`عرض ١٢٠ من ${num(hits.length)} — اكتب اسمًا للبحث`, `Showing 120 of ${hits.length} — type to search`) : '';
  };
  $('#ppQ').oninput = render; render();
}
async function explorePerson(main, id) {
  const M = await metaIndex(); const p = M.P[id];
  if (!p) return pages['404'](main);
  const chips = (ids, icon) => (ids || []).map(i => M.P[i]).filter(Boolean).map(x => `<a class="chip" href="#/explore/person/${x.i}">${icon || (x.g === 'F' ? '👩' : '👤')} ${esc(pName(x))}</a>`).join('');
  const row = (label, ids) => (ids || []).length ? `<div class="fam"><b>${label}</b><div class="chip-row">${chips(ids)}</div></div>` : '';
  // lineage: follow fathers up
  const line = []; let cur = p, guard = 0;
  while (cur && cur.f && cur.f.length && guard++ < 80) { cur = M.P[cur.f[0]]; if (cur) line.push(cur); }
  const evs = M.events.filter(e => (e.pp || []).includes(p.i)).sort((a, b) => a.y - b.y).slice(0, 20);
  main.innerHTML = `<section class="sec bpage"><div class="wrap">${subnav('explore')}<a href="#/explore/people">${t('→ الشخصيات', '← People')}</a>
    <div class="person-head"><span class="av big ${p.g === 'F' ? 'f' : ''}">${esc(pName(p).charAt(0))}</span><div><h1 class="display" style="color:var(--navy);margin:0">${esc(pName(p))}</h1>
      <p class="muted" style="margin:0">${esc(en() ? p.a : p.e)} · ${t(`ذُكر في ${num((p.v || []).length)} آية`, `Mentioned in ${(p.v || []).length} verses`)}</p></div></div>
    <div class="card card-pad">${row(t('الأب', 'Father'), p.f)}${row(t('الأم', 'Mother'), p.m)}${row(t('الزوج/الزوجة', 'Spouse'), p.p)}${row(t('الإخوة', 'Siblings'), p.s)}${row(t('الأبناء', 'Children'), p.c)}
      ${line.length ? `<div class="fam"><b>${t('النسب', 'Lineage')}</b><div class="lineage">${[p, ...line].map(x => `<a href="#/explore/person/${x.i}">${esc(pName(x))}</a>`).join(t(' ← ', ' → '))}</div></div>` : ''}
      ${!p.f?.length && !p.m?.length && !p.c?.length && !p.s?.length && !p.p?.length ? `<p class="muted">${t('لا توجد معلومات عن العائلة.', 'No family information.')}</p>` : ''}</div>
    ${evs.length ? `<h2 class="display" style="color:var(--navy);margin-top:26px">${t('أحداث', 'Events')}</h2><div class="tline">${evs.map(e => { const r = (e.v || [])[0]; const [b, c, v] = r ? decode(r) : []; return `<div class="tev"><span class="tdot"></span><div><small class="muted">${esc(yearLabel(e))}</small><h3>${esc(en() ? e.en : e.a)}</h3>${r ? `<a href="#/bible/${b}/${c}/${v}">📖 ${esc(refLabel(b, c, v))}</a>` : ''}</div></div>`; }).join('')}</div>` : ''}
    <h2 class="display" style="color:var(--navy);margin-top:26px">${t('أين ذُكر', 'Where they appear')}</h2><div class="vlist" id="pvl"></div>
    ${(p.v || []).length > 60 ? `<p class="note">${t('أول ٦٠ آية', 'First 60 verses')}</p>` : ''}
  </div></section>`;
  verseList($('#pvl'), (p.v || []).slice(0, 60));
}


// ================================================================== WORD STUDY (original Hebrew / Greek)
// Data: STEPBible-Data (Tyndale House Cambridge, CC BY 4.0) + Arabic SVD tagged with Strong's
// (STEPBible.org & Arabic Bible Outreach Ministry, CC BY-SA 4.0) — built into /data/orig/.
const W = { v: {}, lex: {}, conc: {}, morph: null };
const wget = (bag, k, url) => (bag[k] ||= fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete bag[k]; throw e; }));
const wChap = (b, c) => wget(W.v, b + '.' + c, `/data/orig/v/${b}/${c}.json`);
const sNum = s => parseInt(String(s).replace(/\D/g, ''), 10) || 0;
const sBase = s => { const m = String(s).match(/^([HG])0*(\d+)/); return m ? m[1] + m[2] : ''; };
const sBucket = s => s[0] + Math.floor(sNum(s) / 100);
const wLex = s => wget(W.lex, sBucket(s), `/data/orig/lex/${sBucket(s)}.json`);
const wConc = s => wget(W.conc, sBucket(s), `/data/orig/conc/${sBucket(s)}.json`);
const wMorph = () => (W.morph ||= fetch('/data/orig/morph.json').then(r => r.json()).catch(() => ({})));
const sLabel = s => `${s[0]}${sNum(s)}`;
const isHeb = s => String(s)[0] === 'H';
// little words (articles, prefixes) we skip when a word carries several Strong's numbers
const MINOR = new Set(['G3588', 'H853', 'H9001', 'H9002', 'H9003', 'H9004', 'H9005', 'H9006', 'H9007', 'H9008', 'H9009', 'H9010', 'H9011', 'H9012', 'H9013', 'H9014', 'H9015', 'H9016', 'H9017', 'H9018', 'H9019', 'H9020', 'H9021', 'H9022', 'H9023', 'H9024', 'H9025', 'H9026', 'H9027', 'H9028', 'H9029', 'H9030', 'H9031', 'H9032', 'H9033', 'H9034', 'H9035', 'H9036', 'H9037', 'H9038']);
const mainOf = list => list.find(s => !MINOR.has(s)) || list[0] || '';
const wordsOn = () => !!prefs().ws;
const canWords = tr => tr === 'ar' || tr === 'tk';
async function morphAr(code) {
  if (!code) return '';
  const M = await wMorph();
  const parts = String(code).split(' + ')[0].split('/');
  const L = /^[HA]/.test(code) ? code[0] : '';
  return parts.map((p, i) => M[i && L && !/^[HA]/.test(p) ? L + p : p] || '').filter(Boolean).join(' + ');
}
function speakOrig(text, heb) {
  try {
    if (!('speechSynthesis' in window)) return toast(t('النطق غير متاح في المتصفح ده', 'Speech not available'));
    const u = new SpeechSynthesisUtterance(String(text).replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3-\u05C6]/g, '').replace(/[.,;·᾽’]/g, ''));
    u.lang = heb ? 'he-IL' : 'el-GR'; u.rate = 0.75;
    const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(heb ? 'he' : 'el'));
    if (v) u.voice = v; else toast(t('لو مفيش صوت، نزّل صوت ' + (heb ? 'عبري' : 'يوناني') + ' من إعدادات الجهاز', 'Install a ' + (heb ? 'Hebrew' : 'Greek') + ' voice in your device settings if you hear nothing'));
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) {}
}
// wrap each Arabic word of a verse in a tappable span (used by the reader in word mode and by the verse sheet)
function wordSpans(text, tags) {
  const words = String(text).split(/\s+/).filter(Boolean);
  return words.map((w, i) => `<span class="ww${tags && tags[i] ? '' : ' nw'}" data-wi="${i}">${esc(w)}</span>`).join(' ');
}
async function verseTags(b, c, v, tr) {
  const d = await wChap(b, c); const e = d[v - 1];
  if (!e) return null;
  return { o: e.o, a: (tr === 'tk' && e.k) ? e.k : e.a };
}

// tap on an Arabic word → its original word
async function openWord(b, c, v, tr, wi) {
  let tags; try { tags = await verseTags(b, c, v, tr); } catch (e) { return toast(t('تعذّر التحميل', 'Could not load')); }
  const list = ((tags && tags.a[wi]) || '').split(' ').filter(Boolean);
  if (!list.length) return toast(t('الكلمة دي مش مربوطة بكلمة أصلية (غالبًا حرف أو كلمة مضافة للتوضيح)', 'This word is not linked to an original word'));
  wordSheet(b, c, v, tr, mainOf(list), list, wi);
}

// the original words of a verse, in order (interlinear)
async function interlinearSheet(b, c, v, tr) {
  const el = sheet(`<h3 class="vs-ref">${t('الكلمات الأصلية', 'Original words')} — ${esc(refLabel(b, c, v, 'ar'))}</h3><div id="ilin" class="ilin"><div class="skeleton"></div></div>`, 'wide');
  let tags, text;
  try { [tags, text] = await Promise.all([verseTags(b, c, v, 'ar'), verseText('ar', b, c, v)]); } catch (e) { el.querySelector('#ilin').innerHTML = `<p class="empty">${t('تعذّر التحميل', 'Could not load')}</p>`; return; }
  if (!tags || !tags.o.length) { el.querySelector('#ilin').innerHTML = `<p class="empty">${t('لا توجد بيانات لهذه الآية', 'No data for this verse')}</p>`; return; }
  const words = text.split(/\s+/).filter(Boolean);
  const arFor = s => words.filter((w, i) => (tags.a[i] || '').split(' ').includes(s)).join(' ');
  const heb = isHeb(tags.o[0][3]);
  el.querySelector('#ilin').outerHTML = `
    <p class="note">${heb ? t('العهد القديم مكتوب بالعبري (وأجزاء قليلة بالآرامي) — بيتقرا من اليمين للشمال.', 'Old Testament: Hebrew (some Aramaic), read right to left.') : t('العهد الجديد مكتوب باليوناني — بيتقرا من الشمال لليمين.', 'New Testament: Greek, read left to right.')} ${t('اضغط على أي كلمة لمعناها الكامل.', 'Tap any word for its full meaning.')}</p>
    <div class="ilin" dir="${heb ? 'rtl' : 'ltr'}">${tags.o.map((r, i) => {
      const s = sBase(r[3]); const a = MINOR.has(s) ? '' : arFor(s);
      return `<button class="ilw" data-s="${esc(s)}" data-i="${i}"><span class="ilo ${heb ? 'heb' : 'grk'}" lang="${heb ? 'he' : 'el'}">${esc(r[0])}</span><span class="ilt" dir="ltr">${esc(r[1])}</span><span class="ilg" dir="ltr">${esc(r[2])}</span>${a ? `<span class="ila" dir="rtl">${esc(a)}</span>` : ''}<span class="ils" dir="ltr">${sLabel(s)}</span></button>`;
    }).join('')}</div>
    <p class="note wcred">${t('البيانات من', 'Data:')} <a href="https://www.stepbible.org" target="_blank" rel="noopener">STEPBible.org</a> (Tyndale House, CC BY 4.0) · ${t('ربط فاندايك بأرقام سترونج: Arabic Bible Outreach Ministry و STEPBible (CC BY-SA 4.0)', 'Arabic SVD Strong’s tagging: Arabic Bible Outreach Ministry & STEPBible (CC BY-SA 4.0)')}</p>`;
  el.addEventListener('click', e => { const x = e.target.closest('.ilw'); if (x) wordSheet(b, c, v, tr, x.dataset.s, [x.dataset.s], -1, +x.dataset.i); });
}

// the word page: original form here, pronunciation, Strong's, BDB/Abbott-Smith, Arabic, how Van Dyck translates it, where else it appears
async function wordSheet(b, c, v, tr, s, list, wi, oi) {
  const el = sheet(`<div id="wsx"><div class="skeleton"></div></div>`, 'wide wsheet');
  const box = el.querySelector('#wsx');
  let tags, lexB, concB, text;
  try { [tags, lexB, concB, text] = await Promise.all([verseTags(b, c, v, tr), wLex(s), wConc(s).catch(() => ({})), verseText(tr, b, c, v)]); }
  catch (e) { box.innerHTML = `<p class="empty">${t('تعذّر التحميل — تأكد من الإنترنت', 'Could not load — check your connection')}</p>`; return; }
  const row = oi != null ? tags.o[oi] : tags.o.find(r => (r[5] || [sBase(r[3])]).includes(s));
  const es = (row && sBase(row[3]) === s && lexB[row[3]]) ? row[3] : ((lexB._b || {})[s] || [])[0];
  const L = lexB[es] || null;
  const C = concB[s] || null;
  const heb = isHeb(s);
  const lang = row && /^A/.test(row[4] || '') ? t('آرامي', 'Aramaic') : heb ? t('عبري', 'Hebrew') : t('يوناني', 'Greek');
  const morph = row ? await morphAr(row[4]) : '';
  const words = String(text).split(/\s+/).filter(Boolean);
  const tapped = wi >= 0 ? words[wi] : '';
  const arHere = words.filter((w, i) => ((tags.a[i] || '').split(' ')).includes(s)).join(' ');
  const tabs = list.length > 1 ? `<div class="wtabs">${list.map(x => `<button class="chip ${x === s ? 'on' : ''}" data-tab="${x}">${sLabel(x)}</button>`).join('')}</div>` : '';
  box.innerHTML = `
    ${tapped ? `<div class="wtap">«${esc(tapped)}» — ${esc(refLabel(b, c, v, 'ar'))}</div>` : `<div class="wtap">${esc(refLabel(b, c, v, 'ar'))}</div>`}
    ${tabs}
    <div class="whead">
      <div class="wlem ${heb ? 'heb' : 'grk'}" lang="${heb ? 'he' : 'el'}" dir="${heb ? 'rtl' : 'ltr'}">${esc(L ? L[0] : row ? row[0] : '')}</div>
      <div class="wmeta"><span dir="ltr" class="wtr">${esc(L ? L[1] : row ? row[1] : '')}</span>
        <button class="pill pill-line wsay" data-say="${esc(L ? L[0] : row ? row[0] : '')}">🔊 ${t('النطق', 'Pronounce')}</button></div>
      <div class="wbadges"><span class="wb">${lang}</span><span class="wb" dir="ltr">Strong's ${sLabel(s)}</span>${C ? `<span class="wb">${t(`وردت ${num(C[0])} مرة`, `${C[0]} verses`)}</span>` : ''}</div>
    </div>
    ${row ? `<div class="wcard"><h4>${t('في هذه الآية', 'In this verse')}</h4>
      <p><b class="${heb ? 'heb' : 'grk'}" lang="${heb ? 'he' : 'el'}" dir="${heb ? 'rtl' : 'ltr'}">${esc(row[0])}</b> <span dir="ltr" class="muted">(${esc(row[1])})</span> — <span dir="ltr">${esc(row[2])}</span></p>
      ${arHere ? `<p>${t('في فاندايك:', 'In Van Dyck:')} <b>${esc(arHere)}</b></p>` : ''}
      ${morph ? `<p class="wmorph">📐 ${esc(morph)}</p>` : ''}</div>` : ''}
    <div class="wcard"><h4>${t('المعنى', 'Meaning')}</h4>
      ${L ? `<p class="wgl" dir="ltr">${esc(L[3])}</p>` : ''}
      <div class="war" id="wAr"><span class="muted">${t('جارٍ ترجمة المعنى للعربي…', 'Translating to Arabic…')}</span></div>
      ${L && L[4] ? `<details class="wdef"><summary>${heb ? t('التعريف الكامل من قاموس BDB (بالإنجليزي)', 'Full BDB entry') : t('التعريف الكامل من قاموس Abbott-Smith (بالإنجليزي)', 'Full Abbott-Smith entry')}</summary><div dir="ltr">${L[4]}</div></details>` : ''}
      <button class="pill pill-gold wai" id="wAi">✨ ${t('اشرحلي الكلمة دي في الآية دي', 'Explain this word in this verse')}</button>
      <div id="wAiOut"></div>
    </div>
    ${C && C[1].length ? `<div class="wcard"><h4>${t('ترجمتها فاندايك إلى', 'Van Dyck renders it as')}</h4><div class="chip-row">${C[1].map(([w, n]) => `<span class="chip">${esc(w)} <small>${num(n)}</small></span>`).join('')}</div></div>` : ''}
    ${C ? `<div class="wcard"><h4>${t(`أماكن تانية ظهرت فيها (${num(C[0])})`, `Other places (${C[0]})`)}</h4><div class="vlist" id="wOcc"></div>
      ${C[2].length > 25 ? `<button class="pill pill-line" id="wMore">${t('عرض المزيد', 'Show more')}</button>` : ''}
      ${C[0] > C[2].length ? `<p class="note">${t(`معروض أول ${num(C[2].length)}`, `First ${C[2].length} shown`)}</p>` : ''}</div>` : ''}
    <p class="note wcred">${t('البيانات من', 'Data:')} <a href="https://www.stepbible.org" target="_blank" rel="noopener">STEPBible.org</a> (Tyndale House, CC BY 4.0) · ${t('ربط فاندايك بأرقام سترونج: Arabic Bible Outreach Ministry و STEPBible (CC BY-SA 4.0)', 'Arabic SVD tagging: Arabic Bible Outreach Ministry & STEPBible (CC BY-SA 4.0)')} · ${t('الترجمة العربية للمعاني والشرح آليّة وقد تحتوي على أخطاء.', 'Arabic meanings and explanations are machine-generated.')}</p>`;
  el.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => wordSheet(b, c, v, tr, x.dataset.tab, list, wi));
  el.querySelector('.wsay').onclick = e => speakOrig(e.currentTarget.dataset.say, heb);
  // occurrences
  if (C) {
    let shown = 0;
    const occ = el.querySelector('#wOcc');
    const more = async () => {
      const refs = C[2].slice(shown, shown + 25); shown += refs.length;
      const html = await Promise.all(refs.map(async r => {
        const [B, Cc, V] = r.split('.').map(Number);
        let tx = ''; try { tx = await verseText('ar', B, Cc, V); } catch (e) {}
        let hl = esc(tx);
        try { const tg = await verseTags(B, Cc, V, 'ar'); const ws = tx.split(/\s+/).filter(Boolean); hl = ws.map((w, i) => ((tg.a[i] || '').split(' ').includes(s) ? `<mark>${esc(w)}</mark>` : esc(w))).join(' '); } catch (e) {}
        return `<a class="vli" href="#/bible/${B}/${Cc}/${V}"><b>${esc(refLabel(B, Cc, V, 'ar'))}</b><span>${hl}</span></a>`;
      }));
      occ.insertAdjacentHTML('beforeend', html.join(''));
      const m = el.querySelector('#wMore'); if (m && shown >= C[2].length) m.remove();
    };
    more();
    const m = el.querySelector('#wMore'); if (m) m.onclick = more;
    occ.addEventListener('click', e => { if (e.target.closest('a')) closeSheet(); });
  }
  // Arabic meaning (server translates once and keeps it)
  hubGet(`lex_ar&s=${encodeURIComponent(es || s)}`).then(r => {
    const x = el.querySelector('#wAr'); if (!x) return;
    if (r && r.ok && (r.gloss || r.def)) x.innerHTML = `${r.gloss ? `<p class="wglar"><b>${esc(r.gloss)}</b></p>` : ''}${r.def ? `<div class="wdefar">${r.def}</div>` : ''}`;
    else x.innerHTML = `<span class="muted">${t('الترجمة العربية مش متاحة دلوقتي', 'Arabic not available right now')}</span>`;
  }).catch(() => { const x = el.querySelector('#wAr'); if (x) x.innerHTML = `<span class="muted">${t('الترجمة العربية مش متاحة دلوقتي', 'Arabic not available right now')}</span>`; });
  el.querySelector('#wAi').onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = t('بيفكر…', 'Thinking…');
    const out = el.querySelector('#wAiOut');
    const r = await hubGet(`lex_ai&s=${encodeURIComponent(es || s)}&ref=${b}.${c}.${v}&w=${encodeURIComponent(row ? row[0] : '')}&ar=${encodeURIComponent(arHere || tapped || '')}`).catch(() => null);
    btn.remove();
    out.innerHTML = r && r.ok && r.text ? `<div class="waitext">${esc(r.text).replace(/\n/g, '<br>')}</div><p class="note">✨ ${t('شرح بالذكاء الاصطناعي من معنى القاموس — راجعه مع خادمك أو قسّيسك.', 'AI explanation based on the lexicon — check with your pastor.')}</p>`
      : `<p class="muted">${r && r.error === 'quota' ? t('الخدمة مشغولة دلوقتي، جرّب بعد شوية', 'Busy — try again later') : t('الشرح مش متاح دلوقتي', 'Not available right now')}</p>`;
  };
}

})();
