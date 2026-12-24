/* Salt & Light Arabic Church — website
 * Reads the same live data as the church app (Church Hub server + Google Sheets). */
(() => {
'use strict';

// ------------------------------------------------------------------ config
const HUB = 'https://script.google.com/macros/s/AKfycbwPsdnAOb-xq04o-0gABMM8XvKI0CjPal7uRA_Xap_3UyrCOnG8fhdq9wgn0IkgR3Tf/exec';
const SHEET = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR1vAxzeiKZE960OdySgh1JhHT99rjfucYunMfPu9Un36qzr0Aoa-lFN3yDAp2eqHtU9vcUUnCip6f3/pub?single=true&output=csv&gid=';
const CSV = { meetings: '0', events: '1537205661', news: '79243607' };
const YT_CHANNEL = 'UCAENgR4F09Z1v2RvWf5arIg';
const GIVE_URL = 'https://give.tithe.ly/?formId=01367149-6865-11ee-90fc-1260ab546d11';
const PHONE = '0420660611', WA = '61420660611', EMAIL = 'arabic.church.southmorang@gmail.com';
const ADDRESS = 'Factory 5/9 Danaher Dr, South Morang VIC 3752';
const BANK = { name: 'Infinity Church', bsb: '033-053', acc: '231313' };

// ------------------------------------------------------------------ helpers
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
let lang = 'ar';
const en = () => lang === 'en';
const t = (ar, e) => (en() ? e : ar);
const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
const num = n => (en() ? String(n) : String(n).replace(/\d/g, d => AR_DIG[d]));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const SEP = () => (en() ? ' · ' : ' — ');
const pick = (ar, e) => (en() ? (e || ar) : (ar || e)) || '';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
function ownerId() {
  let id = store.get('sl_owner', '');
  if (!/^[a-z0-9]{16,64}$/.test(id)) {
    const a = new Uint8Array(12); crypto.getRandomValues(a);
    id = 'web' + [...a].map(b => b.toString(16).padStart(2, '0')).join('');
    store.set('sl_owner', id);
  }
  return id;
}
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3200);
}
function driveImg(raw, w = 1200) {
  const u = String(raw || '').trim();
  if (!u) return '';
  const m = u.match(/(?:\/d\/|id=)([\w-]{20,})/);
  if (m && u.includes('drive.google')) return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${w}`;
  return /^https?:\/\//.test(u) ? u : '';
}
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function parseDate(s) {
  const m = String(s || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function fmtDate(d, withDay = true) {
  if (!d) return '';
  const day = withDay ? (en() ? DAYS_EN : DAYS_AR)[d.getDay()] + '، ' : '';
  return en()
    ? `${withDay ? DAYS_EN[d.getDay()] + ', ' : ''}${d.getDate()} ${MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`
    : `${day}${num(d.getDate())} ${MONTHS_AR[d.getMonth()]} ${num(d.getFullYear())}`;
}
function fmtTime(hhmm) {
  const m = String(hhmm || '').match(/(\d{1,2}):(\d{2})/);
  if (!m) return esc(hhmm || '');
  let h = +m[1]; const mi = m[2];
  const pm = h >= 12; h = h % 12 || 12;
  return en() ? `${h}:${mi} ${pm ? 'pm' : 'am'}` : `${num(h)}:${num(mi)} ${pm ? 'م' : 'ص'}`;
}
function timeAgo(iso) {
  const d = new Date(iso); if (isNaN(d)) return '';
  const s = (Date.now() - d) / 1000, mi = s / 60, h = mi / 60, dy = h / 24;
  if (mi < 60) return t(`منذ ${num(Math.max(1, Math.round(mi)))} دقيقة`, `${Math.max(1, Math.round(mi))} min ago`);
  if (h < 24) return t(`منذ ${num(Math.round(h))} ساعة`, `${Math.round(h)} h ago`);
  if (dy < 30) { const n = Math.round(dy); return t(`منذ ${num(n)} ${n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? 'أيام' : 'يومًا'}`, `${n} days ago`); }
  return fmtDate(d, false);
}

// ------------------------------------------------------------------ data
const mem = {};
async function hubGet(action) {
  const [act, ...rest] = String(action).split('&');
  const r = await fetch(`${HUB}?action=${encodeURIComponent(act)}${rest.length ? '&' + rest.join('&') : ''}`);
  return r.json();
}
async function hubPost(body) {
  const r = await fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  return r.json();
}
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); rows.push(row); row = []; cur = '';
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim());
  return rows.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
/** cached loader: shows last copy instantly, refreshes in background */
function cached(key, loader) {
  if (mem[key]) return mem[key];
  mem[key] = loader().then(v => { store.set('c_' + key, v); return v; })
    .catch(e => { const old = store.get('c_' + key, null); if (old) return old; throw e; });
  return mem[key];
}
const peek = key => store.get('c_' + key, null);
const sheet = name => cached(name, async () => parseCSV(await (await fetch(SHEET + CSV[name])).text()));
const prayersData = () => cached('prayers', async () => { const r = await hubGet('prayers'); return r.ok ? r.items : []; });
const sermonData = (fresh) => { if (fresh) delete mem.sermon; return cached('sermon', async () => {
  const r = await hubPost({ action: 'sermon_today', owner: ownerId() }); if (!r.ok) throw new Error('x'); return r; }); };
const booksData = () => cached('books', async () => (await fetch('/data/books.json')).json());
const versesData = () => cached('verses', async () => (await fetch('/data/verses.json')).json());

// meetings
const WD = { 'الاحد': 0, 'الأحد': 0, 'الاثنين': 1, 'الإثنين': 1, 'الثلاثاء': 2, 'الاربعاء': 3, 'الأربعاء': 3, 'الخميس': 4, 'الجمعة': 5, 'الجمعه': 5, 'السبت': 6 };
function weekday(v) {
  const s = String(v || '').trim();
  if (/^\d$/.test(s)) return (+s) % 7; // app uses 1=Mon … 7=Sun
  for (const k in WD) if (s.includes(k)) return WD[k];
  const i = DAYS_EN.findIndex(d => s.toLowerCase().startsWith(d.slice(0, 3).toLowerCase()));
  return i >= 0 ? i : null;
}
function meetingWhen(m) {
  const wd = weekday(m.weekday);
  const day = wd == null ? esc(m.weekday) : t((m.repeat === 'monthly' ? 'أول ' : 'كل ') + DAYS_AR[wd], (m.repeat === 'monthly' ? 'First ' : 'Every ') + DAYS_EN[wd]);
  return `${day}${SEP()}${fmtTime(m.time)}`;
}

// ------------------------------------------------------------------ language
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = en() ? 'ltr' : 'rtl';
  $$('[data-t]').forEach(el => { const [a, b] = el.dataset.t.split('|'); el.innerHTML = en() ? b : a; });
  $('#langBtn').textContent = en() ? 'عربي' : 'EN';
  document.title = t('كنيسة ملح ونور العربية | ساوث مورانج', 'Salt & Light Arabic Church | South Morang');
}
$('#langBtn').addEventListener('click', () => {
  lang = en() ? 'ar' : 'en'; try { localStorage.setItem('sl_lang', lang); } catch (e) {}
  applyLang(); route(); if (window.occasionsRefresh) window.occasionsRefresh();
});
try { lang = localStorage.getItem('sl_lang') === 'en' ? 'en' : 'ar'; } catch (e) { lang = 'ar'; }

// mobile menu
const burger = $('#burger'), nav = $('#nav');
burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });

// "live now" bar: Sunday 12:55–15:00 Melbourne time
function liveWindow() {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    const mins = (+p.hour % 24) * 60 + +p.minute;
    return p.weekday.startsWith('Sun') && mins >= 12 * 60 + 55 && mins <= 15 * 60;
  } catch (e) { return false; }
}
function updateLiveBar() { $('#liveBar').hidden = !liveWindow() || location.hash.startsWith('#/live'); }

// ------------------------------------------------------------------ shared blocks
const pageHero = (ar, e, subAr = '', subEn = '') => `
  <section class="page-hero"><div class="wrap">
    <h1 class="display">${t(ar, e)}</h1>${subAr ? `<p>${t(subAr, subEn)}</p>` : ''}
  </div></section>`;
const skel = (n = 3, cls = 'g3') => `<div class="grid ${cls}">${'<div class="skeleton"></div>'.repeat(n)}</div>`;

function eventCard(ev) {
  const d = parseDate(ev.date); const img = driveImg(ev.image_url, 800);
  return `<article class="card ev-card fade-in">
    <div class="ev-media">${img ? `<img class="card-img" src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div class="ev-ph">✦</div>'}
      ${d ? `<div class="ev-date"><div><b>${num(d.getDate())}</b><small>${en() ? MONTHS_EN[d.getMonth()].toUpperCase() : MONTHS_AR[d.getMonth()]}</small></div></div>` : ''}</div>
    <div class="card-pad">
      <h3>${esc(pick(ev.title_ar, ev.title_en))}</h3>
      <div class="meta">${d ? fmtDate(d) : ''}${parseDate(ev.end_date) > d ? ` ${t('إلى', 'to')} ${fmtDate(parseDate(ev.end_date))}` : ''}${ev.time ? SEP() + fmtTime(ev.time) : ''}</div>
      ${pick(ev.location_ar, ev.location_en) ? `<div class="meta">📍 ${esc(pick(ev.location_ar, ev.location_en))}</div>` : ''}
      ${pick(ev.details_ar, ev.details_en) ? `<p class="clamp3">${nl2br(pick(ev.details_ar, ev.details_en))}</p>` : ''}
      <button class="pill pill-line" style="margin-top:6px" data-ics='${esc(JSON.stringify({ d: ev.date, tm: ev.time, ti: pick(ev.title_ar, ev.title_en), lo: pick(ev.location_ar, ev.location_en) }))}'>${t('أضِف للتقويم', 'Add to calendar')}</button>
    </div></article>`;
}
function upcoming(events) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return events.map(e => ({ ...e, _d: parseDate(e.date) })).filter(e => e._d && (parseDate(e.end_date) || e._d) >= today).sort((a, b) => a._d - b._d);
}
function newsCard(n, full = false) {
  const img = driveImg(n.image_url, 900);
  return `<article class="card fade-in">${img ? `<img class="card-img" src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
    <div class="card-pad"><div class="meta">${fmtDate(parseDate(n.date), false)}</div>
    <h3>${esc(pick(n.title_ar, n.title_en))}</h3>
    <p class="${full ? '' : 'clamp3'}">${nl2br(pick(n.body_ar, n.body_en))}</p>
    ${full ? '' : `<a href="#/news">${t('اقرأ المزيد ←', 'Read more →')}</a>`}</div></article>`;
}
function prayerCard(p) {
  const prayed = store.get('sl_prayed', []);
  const done = prayed.includes(p.id);
  const text = en() ? (p.text_en || p.text) : (p.text_ar || p.text);
  const topic = en() ? (p.topic_en || p.topic) : (p.topic_ar || p.topic);
  return `<article class="card card-pad prayer-card fade-in">
    ${p.answered ? `<div class="answered">✨ ${t('استُجيبت الصلاة — المجد لله', 'Prayer answered — glory to God')}${p.testimony ? `<div style="font-weight:600;margin-top:4px">${nl2br(p.testimony)}</div>` : ''}</div>` : ''}
    <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
      <b style="color:var(--navy)">${esc(p.name || t('فاعل خير', 'Anonymous'))}</b>
      ${topic ? `<span class="topic">${esc(topic)}</span>` : ''}</div>
    <p>${nl2br(text)}</p>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <button class="pray-btn ${done ? 'done' : ''}" data-pray="${esc(p.id)}">🙏 <span>${done ? t('صلّيت', 'Prayed') : t('صلّيت لأجله', 'I prayed')}</span> <b>(${num(p.prayed || 0)})</b></button>
      <span class="meta">${timeAgo(p.date)}</span></div></article>`;
}

// ------------------------------------------------------------------ pages
const pages = {};

pages[''] = async (main) => {
  const heroImg = '/img/header_bg.jpg';
  main.innerHTML = `
  <section class="hero"><div class="hero-bg" id="heroBg" style="background-image:url(${heroImg})"></div>
    <div class="wrap hero-in">
      <div class="welcome-langs">مرحبًا &nbsp;|&nbsp; WELCOME</div>
      <h1 class="display">${t('كنيسة ملح ونور العربية', 'Salt &amp; Light Arabic Church')}</h1>
      <p class="sub">${t('عائلة واحدة، كلمة الله، ومحبة حقيقية | ساوث مورانج، ملبورن', 'One family · God’s Word · Real love | South Morang, Melbourne')}</p>
      <a class="bible-cta" href="#/bible"><span class="bc-ic" aria-hidden="true">📖</span><span class="bc-tx"><b>${t('اقرأ الكتاب المقدس', 'Read the Bible')}</b><small>${t('مقروء ومسموع — ابدأ الآن', 'Read & listen — start now')}</small></span><span class="bc-ar" aria-hidden="true">${t('←', '→')}</span></a>
      <div class="btns">
        <a class="pill pill-white" href="#/visit">${t('اعرف مواعيدنا', 'Find a service')}</a>
        <a class="pill pill-line-w" href="#/live">▶ ${t('شاهد البث', 'Watch online')}</a>
      </div>
      <a class="tr-chip" href="#/translate" lang="en" dir="ltr">🌐 <b>English speaker?</b> Live translation of the service →</a>
    </div></section>

  <section class="sec est"><div class="wrap">
    <p class="big">${t('كل أحد الساعة ١ ظهرًا', 'SUNDAYS · 1PM')}</p>
    <p class="city">${t('ساوث مورانج، ملبورن', 'SOUTH MORANG, MELBOURNE')}</p>
    ${countdownBox(true)}
    <p class="tag">${t('نحن الخدمة العربية في Infinity Church — كنيسة واحدة تجتمع بثلاث لغات لنعرّف مدينتنا بيسوع.', 'We are the Arabic service of Infinity Church — one church meeting in three languages with a heart to introduce our city to Jesus.')}</p>
    <p class="lead muted">${t('أهلًا بك في كنيسة ملح ونور العربية. نحن عائلة من المؤمنين نجتمع لنعبد الرب ونسمع كلمته ويشجّع بعضنا بعضًا. مهما كانت خلفيتك، ستجد عندنا ترحيبًا ومحبة.', 'Welcome to Salt & Light Arabic Church. We are a family of believers who gather to worship the Lord, hear His Word and encourage one another. Whatever your background, you will find a warm welcome here.')}</p>
    <a class="pill pill-navy" style="margin-top:14px" href="#/visit">${t('أول مرة تزورنا؟', 'First time visiting?')}</a>
  </div></section>

  <section class="sec verse-sec" id="verseSec"><div class="wrap">
    <p class="kicker">${t('آية اليوم', 'Verse of the day')}</p>
    <div id="verseBox"><div class="verse-text">…</div></div>
  </div></section>

  <section class="sec sec-soft" id="sermonSec" hidden><div class="wrap" id="sermonBox"></div></section>

  <section class="sec sec-navy"><div class="wrap center">
    <h2 class="display">${t('اجتماعاتنا', 'Find a gathering for you')}</h2>
    <p class="kicker" style="margin-bottom:40px">${t('مجتمع من المسيحيين الناطقين بالعربية', 'A community of Arabic-speaking Christians')}</p>
    <div class="circles" id="meetBox">${'<div class="circle-item"><div class="circle skeleton"></div></div>'.repeat(3)}</div>
  </div></section>

  <section class="sec"><div class="wrap grid g2" style="align-items:center">
    <div>
      <h2 class="display" style="color:var(--navy)">${t('زُرنا هذا الأحد', 'Visit us this Sunday')}</h2>
      <p class="kicker">${t('اجتماع العبادة العربي — الأحد 1:00 ظهرًا', 'Arabic service — Sundays 1:00 pm')}</p>
      <p class="ltr" style="font-weight:700">${ADDRESS}</p>
      <p class="muted">${t('ترانيم وتسبيح، وعظة من الكتاب المقدس، ومدارس أحد للأطفال، ووقت شركة وتعارف بعد الاجتماع.', 'Worship, a message from the Bible, Sunday school for kids, and fellowship time after the service.')}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a class="pill pill-navy" href="https://maps.google.com/?q=${encodeURIComponent(ADDRESS)}" target="_blank" rel="noopener">${t('الاتجاهات', 'Get directions')}</a>
        <a class="pill pill-line" href="#/visit">${t('خطّط لزيارتك', 'Plan your visit')}</a>
      </div>
    </div>
    <iframe class="map" loading="lazy" title="map" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(ADDRESS)}&z=15&output=embed"></iframe>
  </div></section>

  <section class="sec sec-soft"><div class="wrap">
    <div class="sec-head"><h2 class="display" style="color:var(--navy)">${t('المناسبات القادمة', 'Upcoming events')}</h2><a href="#/events">${t('كل المناسبات ←', 'All events →')}</a></div>
    <div id="evBox">${skel(3)}</div>
  </div></section>

  <section class="sec"><div class="wrap">
    <div class="sec-head"><h2 class="display" style="color:var(--navy)">${t('أخبار الكنيسة', 'Church news')}</h2><a href="#/news">${t('كل الأخبار ←', 'All news →')}</a></div>
    <div id="newsBox">${skel(3)}</div>
  </div></section>

  <section class="sec sec-navy"><div class="wrap">
    <div class="sec-head"><div><h2 class="display">${t('حائط الصلاة', 'Prayer wall')}</h2><p class="muted" style="margin:0">${t('«صَلُّوا بَعْضُكُمْ لأَجْلِ بَعْضٍ» — يعقوب ٥: ١٦', '“Pray for one another” — James 5:16')}</p></div>
      <a class="pill pill-gold" href="#/prayer">${t('اطلب صلاة', 'Ask for prayer')}</a></div>
    <div id="prayBox">${skel(3)}</div>
  </div></section>

  <section class="sec"><div class="wrap grid g2" style="align-items:center">
    <div id="homeVid"><div class="video skeleton"></div></div>
    <div>
      <h2 class="display" style="color:var(--navy)">${t('شاهد العظات', 'Watch the sermons')}</h2>
      <p class="muted">${t('فاتك اجتماع؟ شاهد العظات والاجتماعات السابقة، أو تابعنا مباشرة كل أحد الساعة 1 ظهرًا.', 'Missed a Sunday? Watch past sermons and services, or join us live every Sunday at 1 pm.')}</p>
      <a class="pill pill-navy" href="#/live">${t('البث المباشر', 'Live stream')}</a>
    </div>
  </div></section>

  <section class="sec sec-soft" id="homeGal" hidden><div class="wrap">
    <div class="sec-head"><h2 class="display" style="color:var(--navy)">${t('من حياة الكنيسة', 'Church life')}</h2><a href="#/gallery">${t('كل الصور ←', 'All photos →')}</a></div>
    <div class="gal-grid gal-home" id="homeGalGrid"></div>
  </div></section>

  <section class="sec sec-soft"><div class="wrap grid g2" style="align-items:center">
    <img src="/img/donate.jpg" alt="" loading="lazy" style="border-radius:var(--radius);box-shadow:var(--shadow);width:100%">
    <div>
      <h2 class="display" style="color:var(--navy)">${t('شاركنا في العطاء', 'Partner with us')}</h2>
      <p class="verse-text" style="font-size:1.4rem;color:var(--navy);margin:0 0 10px">${t('«لأَنَّ الْمُعْطِيَ الْمَسْرُورَ يُحِبُّهُ اللهُ»', '“God loves a cheerful giver”')}</p>
      <p class="muted">${t('٢ كورنثوس ٩: ٧', '2 Corinthians 9:7')}</p>
      <a class="pill pill-navy" href="#/give">${t('تبرّع الآن', 'Give now')}</a>
    </div>
  </div></section>`;

  renderVerse();
  renderSermonTeaser();
  sheet('meetings').then(list => {
    const ms = list.filter(m => (m.skip || '').toLowerCase() !== 'yes');
    const first = ms.find(m => driveImg(m.image_url));
    if (first) { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.onload = () => { const bg = $('#heroBg'); if (bg) bg.style.backgroundImage = `url(${im.src})`; }; im.src = driveImg(first.image_url, 1800); }
    $('#meetBox').innerHTML = ms.length ? ms.map(m => `<div class="circle-item fade-in">
      <div class="circle">${driveImg(m.image_url) ? `<img src="${esc(driveImg(m.image_url, 600))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<span class="badge">${esc(pick(m.title_ar, m.title_en))}</span></div>
      <div class="when">${meetingWhen(m)}</div><div class="where">${esc(pick(m.location_ar, m.location_en))}</div></div>`).join('')
      : `<p class="empty">${t('لا توجد اجتماعات الآن', 'No meetings listed')}</p>`;
  }).catch(() => { $('#meetBox').innerHTML = ''; });
  sheet('events').then(list => {
    const up = upcoming(list).slice(0, 3);
    $('#evBox').innerHTML = up.length ? `<div class="grid g3">${up.map(eventCard).join('')}</div>` : `<p class="empty">${t('لا توجد مناسبات قادمة حاليًا', 'No upcoming events right now')}</p>`;
  }).catch(() => { $('#evBox').innerHTML = ''; });
  sheet('news').then(list => {
    const ns = list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
    $('#newsBox').innerHTML = ns.length ? `<div class="grid g3">${ns.map(n => newsCard(n)).join('')}</div>` : `<p class="empty">${t('لا توجد أخبار', 'No news yet')}</p>`;
  }).catch(() => { $('#newsBox').innerHTML = ''; });
  prayersData().then(items => {
    const ps = items.slice(0, 3);
    $('#prayBox').innerHTML = ps.length ? `<div class="grid g3">${ps.map(prayerCard).join('')}</div>` : `<p class="muted">${t('كن أول من يشارك طلب صلاة.', 'Be the first to share a prayer request.')}</p>`;
  }).catch(() => { $('#prayBox').innerHTML = ''; });
};

async function renderVerse() {
  const box = $('#verseBox'); if (!box) return;
  try {
    const [verses, books] = await Promise.all([versesData(), booksData()]);
    const now = new Date();
    const day = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2024, 0, 1)) / 864e5);
    const v = verses[((day % verses.length) + verses.length) % verses.length];
    const b = books[v[0] - 1];
    const ref = en() ? `${b.en} ${v[1]}:${v[2]}` : `${b.ar} ${num(v[1])}: ${num(v[2])}`;
    const text = en() ? v[4] : v[3];
    box.innerHTML = `<div class="verse-text fade-in">«${esc(text)}»</div><div class="verse-ref">${esc(ref)}</div>
      <div class="verse-actions"><a class="pill pill-gold" href="#/bible/${v[0]}/${v[1]}/${v[2]}">${t('اقرأ الأصحاح', 'Read the chapter')}</a>
      <button class="pill pill-line-w" id="shareVerse">${t('شارك الآية', 'Share')}</button></div>`;
    $('#shareVerse').onclick = () => share(`«${text}»\n— ${ref}\n\n${t('كنيسة ملح ونور العربية', 'Salt & Light Arabic Church')}\nhttps://saltlightarabic.church`);
  } catch (e) { $('#verseSec').hidden = true; }
}
async function share(text) {
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text); toast(t('تم النسخ ✅', 'Copied ✅')); } catch (e) {}
}

async function renderSermonTeaser() {
  try {
    const r = await sermonData();
    const s = r.sermon; if (!s) return;
    const d = parseDate(s.date);
    if (d && (Date.now() - d) / 864e5 > 9) return;
    $('#sermonSec').hidden = false;
    const pts = String(s.points || '').split('\n').map(x => x.trim().replace(/^[-•*\d٠-٩.)\s]+/, '')).filter(Boolean).slice(0, 4);
    $('#sermonBox').innerHTML = `<div class="card sermon-card gold-top fade-in">
      <div class="sermon-main"><p class="kicker">${t('عظة الأحد', "This week's sermon")}</p>
        <h2 class="display" style="color:var(--navy)">${esc(s.title)}</h2>
        <div class="meta">${esc(s.speaker || '')}${s.speaker ? SEP() : ''}${fmtDate(d, false)}</div>
        ${s.ref ? `<p style="margin:12px 0 0"><span class="ref-chip">📖 ${esc(s.ref)}</span></p>` : ''}
        ${pts.length ? `<ol class="points">${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}</div>
      <div class="sermon-side"><h3 class="display">${t('عندك سؤال عن العظة؟', 'Have a question about the sermon?')}</h3>
        <p style="margin:0;opacity:.9">${t('اسأل القسيس — كتابة الاسم اختيارية.', 'Ask the pastor — your name is optional.')}</p>
        <a class="pill pill-gold" href="#/sermon">${t('اقرأ العظة واسأل', 'Read & ask')}</a>
        ${s.link ? `<a class="pill pill-line-w" href="${esc(s.link)}" target="_blank" rel="noopener">▶ ${t('شاهد العظة', 'Watch')}</a>` : ''}</div></div>`;
  } catch (e) {}
}

// ---------------- sermon
let sermonArc = null;
const sermonArchive = () => (sermonArc = sermonArc || hubGet('sermons_archive').then(d => (d && d.ok ? d.items : [])).catch(() => { sermonArc = null; return []; }));
const sermonPts = s => String(s.points || '').split('\n').map(x => x.trim().replace(/^[-•*\d٠-٩.)\s]+/, '')).filter(Boolean);
const sermonVid = s => (String(s.link || '').match(/(?:youtu\.be\/|v=|live\/|embed\/)([\w-]{11})/) || [])[1];
function sermonBody(s) {
  const pts = sermonPts(s), vid = sermonVid(s);
  return `<h2 class="display" style="color:var(--navy)">${esc(s.title)}</h2>
      <div class="meta">${esc(s.speaker || '')}${s.speaker ? SEP() : ''}${fmtDate(parseDate(s.date))}</div>
      ${s.ref ? `<p style="margin:14px 0 0"><span class="ref-chip">📖 ${esc(s.ref)}</span></p>` : ''}
      ${pts.length ? `<h3 style="margin:22px 0 0">${t('النقاط الرئيسية', 'Main points')}</h3><ol class="points">${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}
      ${vid ? `<div class="video" style="margin-top:20px"><iframe loading="lazy" title="sermon" allowfullscreen allow="encrypted-media; picture-in-picture" src="https://www.youtube.com/embed/${vid}"></iframe></div>` : (s.link ? `<a class="pill pill-navy" href="${esc(s.link)}" target="_blank" rel="noopener">▶ ${t('شاهد العظة', 'Watch the sermon')}</a>` : '')}`;
}
const pubQa = q => `<div class="qa"><div class="q">❓ ${nl2br(q.q)}</div><div class="a"><b>${t('ردّ القسيس', "Pastor's answer")}</b>${nl2br(q.a)}</div></div>`;
function sermonArchiveList(items, curId) {
  const old = items.filter(x => x.id !== curId);
  if (!old.length) return '';
  return `<h2 class="display" style="color:var(--navy);margin-top:60px">${t('العظات السابقة', 'Past sermons')}</h2>
    <div class="grid g3">${old.map(x => `<a class="card card-pad sermon-item fade-in" href="#/sermon/${esc(x.id)}">
      <div class="meta">🗓 ${fmtDate(parseDate(x.date))}</div>
      <h3 style="margin:6px 0 4px">${esc(x.title)}</h3>
      ${x.speaker ? `<div class="meta">🎤 ${esc(x.speaker)}</div>` : ''}
      ${x.ref ? `<div class="meta">📖 ${esc(x.ref)}</div>` : ''}
      <div class="meta" style="margin-top:8px">${x.qa.length ? `❓ ${x.qa.length} ${t('سؤال وجواب', 'Q&A')}` : ''}${sermonVid(x) ? `${x.qa.length ? SEP() : ''}▶ ${t('فيديو', 'Video')}` : ''}</div>
    </a>`).join('')}</div>`;
}

pages.sermon = async (main, rest = []) => {
  if (rest[0]) {
    main.innerHTML = pageHero('عظة', 'Sermon') + `<section class="sec"><div class="wrap" id="sBox">${skel(2, 'g2')}</div></section>`;
    const items = await sermonArchive();
    const s = items.find(x => x.id === rest[0]);
    const box = $('#sBox'); if (!box) return;
    if (!s) { box.innerHTML = `<p class="empty">${t('العظة غير موجودة.', 'Sermon not found.')}</p><p class="center"><a class="pill pill-navy" href="#/sermon">${t('عظة اليوم', "Today's sermon")}</a></p>`; return; }
    box.innerHTML = `<a href="#/sermon" class="gal-back">${t('→ عظة اليوم', "← Today's sermon")}</a>
      <div class="grid g2" style="align-items:start;margin-top:14px">
        <div class="card card-pad gold-top">${sermonBody(s)}</div>
        <div>${s.qa.length ? `<div class="card card-pad"><h3>${t('أسئلة وأجوبة', 'Questions & answers')}</h3>${s.qa.map(pubQa).join('')}</div>`
          : `<div class="card card-pad"><p class="muted" style="margin:0">${t('لا توجد أسئلة منشورة لهذه العظة.', 'No published questions for this sermon.')}</p></div>`}</div>
      </div>${sermonArchiveList(items, s.id)}`;
    return;
  }
  main.innerHTML = pageHero('عظة اليوم', "Today's sermon", 'النقاط الرئيسية للعظة، واسأل القسيس عن أي شيء فيها.', 'The main points of the sermon — and ask the pastor your questions.') +
    `<section class="sec"><div class="wrap" id="sBox">${skel(2, 'g2')}</div></section>`;
  let r;
  try { r = await sermonData(true); } catch (e) { $('#sBox').innerHTML = `<p class="empty">${t('تعذّر التحميل، حاول مرة أخرى.', 'Could not load. Please try again.')}</p>`; return; }
  const s = r.sermon;
  if (!s) { $('#sBox').innerHTML = `<p class="empty">${t('لم تُنشر عظة بعد.', 'No sermon has been posted yet.')}</p>`; return; }
  const qaHtml = (q, mine) => `<div class="qa"><div class="q">❓ ${nl2br(q.q)}</div>
    ${q.answered ? `<div class="a"><b>${t('ردّ القسيس', "Pastor's answer")}</b>${nl2br(q.a)}</div>` : `<div class="meta">⏳ ${t('في انتظار ردّ القسيس', "Waiting for the pastor's answer")}</div>`}
    ${mine && q.answered ? `<div class="meta">${q.public ? t('🌍 نُشر للجميع بدون اسمك', '🌍 Shared with everyone without your name') : t('🔒 هذا الرد لك وحدك', '🔒 This answer is for you only')}</div>` : ''}</div>`;
  $('#sBox').innerHTML = `<div class="grid g2" style="align-items:start">
    <div class="card card-pad gold-top">${sermonBody(s)}
    </div>
    <div>
      <div class="card card-pad">
        <h3 class="display" style="color:var(--navy)">${t('اسأل القسيس', 'Ask the pastor')}</h3>
        <form class="form" id="askForm">
          <label>${t('سؤالك', 'Your question')}<textarea name="q" maxlength="1000" required></textarea></label>
          <label>${t('اسمك (اختياري)', 'Your name (optional)')}<input name="name" maxlength="80" autocomplete="name"></label>
          <p class="note">${t('قد يرد القسيس عليك وحدك، أو ينشر السؤال والرد للجميع بدون ذكر اسمك. ستجد الرد في هذه الصفحة على نفس الجهاز.', 'The pastor may answer you privately, or share the question and answer with everyone without your name. You will find the answer on this page, on this same device.')}</p>
          <button class="pill pill-navy" type="submit">${t('أرسل السؤال', 'Send question')}</button>
        </form>
      </div>
      ${r.mine && r.mine.length ? `<div class="card card-pad" style="margin-top:22px"><h3>${t('أسئلتي', 'My questions')}</h3>${r.mine.map(q => qaHtml(q, true)).join('')}</div>` : ''}
      ${r.qa && r.qa.length ? `<div class="card card-pad" style="margin-top:22px"><h3>${t('أسئلة وأجوبة', 'Questions & answers')}</h3>${r.qa.map(q => qaHtml(q)).join('')}</div>` : ''}
    </div></div><div id="sArc"></div>`;
  sermonArchive().then(items => { const el = $('#sArc'); if (el) el.innerHTML = sermonArchiveList(items, s.id); });
  $('#askForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button'), q = f.q.value.trim();
    if (q.length < 3) return toast(t('اكتب سؤالك', 'Write your question'));
    btn.disabled = true;
    try {
      const res = await hubPost({ action: 'sermon_ask', sermon_id: s.id, name: f.name.value.trim(), question: q, owner: ownerId() });
      if (!res.ok) throw new Error(res.error);
      toast(t('وصل سؤالك إلى القسيس ✅', 'Your question reached the pastor ✅'));
      pages.sermon(main);
    } catch (err) {
      toast(String(err.message) === 'too_many' ? t('وصلت للحد اليومي للأسئلة', 'Daily question limit reached') : t('تعذّر الإرسال، حاول مرة أخرى', 'Could not send, please try again'));
      btn.disabled = false;
    }
  });
};


// ---------------- ⏱ عدّاد البث القادم (كل أحد ١ ظهرًا بتوقيت ملبورن)
const SERVICE_DAY = 0, SERVICE_MIN = 13 * 60, SERVICE_LEN = 120; // الأحد، ١:٠٠ ظهرًا، ساعتين
function melNow() {
  // الوقت "على الحائط" في ملبورن كأنه UTC (عشان الحساب يبقى بسيط ومظبوط مع التوقيت الصيفي)
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second));
}
// خدمات خاصة (وقت ملبورن) — بتظهر في العدّاد قبل الأحد لو أقرب
const SPECIAL_SERVICES = [
  { at: '2026-12-24T19:00', len: 150, ar: 'خدمة ليلة عيد الميلاد', en: 'Christmas Eve service' },
  { at: '2026-12-31T20:00', len: 270, ar: 'سهرة ليلة رأس السنة', en: "New Year's Eve service" },
];
const wall = iso => { const [d, h] = iso.split('T'); const [y, mo, da] = d.split('-').map(Number); const [hh, mm] = h.split(':').map(Number); return new Date(Date.UTC(y, mo - 1, da, hh, mm)); };
let svcSkip = new Set();
sheet('meetings').then(ms => { const m = ms.find(x => String(x.live || '').toLowerCase() === 'yes') || ms[0];
  if (m) { svcSkip = new Set(String(m.skip || '').split(/[,،;\n]+/).map(anyDate).filter(Boolean).map(ymd)); tickCountdowns(); } }).catch(() => {});
function nextService() {
  const now = melNow();
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes();
  const dow = now.getUTCDay();
  const cands = [];
  // الأحد الجاي (أو الحالي)
  let add = (SERVICE_DAY - dow + 7) % 7;
  if (add === 0 && mins >= SERVICE_MIN + SERVICE_LEN) add = 7;
  for (let i = 0; i < 10 && svcSkip.has(ymd(new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + add))); i++) add += 7;
  cands.push({ start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + add, 0, SERVICE_MIN)), len: SERVICE_LEN, ar: '', en: '' });
  SPECIAL_SERVICES.forEach(x => cands.push({ start: wall(x.at), len: x.len, ar: x.ar, en: x.en }));
  const up = cands.filter(c => now < new Date(c.start.getTime() + c.len * 60000)).sort((a, b) => a.start - b.start);
  const c = up[0];
  const later = up.slice(1, 3).map(x => ({ at: x.start, ar: x.ar, en: x.en }));
  if (!c) return { live: false, ms: 0, date: now, later };
  if (now >= new Date(c.start.getTime() - 10 * 60000)) return { live: true, ar: c.ar, en: c.en, later };
  return { live: false, ms: c.start - now, at: c.start, ar: c.ar, en: c.en, later,
    date: new Date(c.start.getUTCFullYear(), c.start.getUTCMonth(), c.start.getUTCDate()) };
}
const fmtClock = d => { const h = d.getUTCHours(), m = d.getUTCMinutes(); const h12 = ((h + 11) % 12) + 1; const mm = m ? ':' + String(m).padStart(2, '0') : ':00';
  return en() ? `${h12}${mm} ${h < 12 ? 'am' : 'pm'}` : `${num(h12 + mm)} ${h < 12 ? 'صباحًا' : (h < 17 ? 'ظهرًا' : 'مساءً')}`; };
const countdownBox = (compact = false) => `<div class="cd${compact ? ' cd-compact' : ''}" data-cd aria-live="polite"></div>`;
const westDigits = x => String(x).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
function tickCountdowns() {
  const els = document.querySelectorAll('[data-cd]');
  if (!els.length) return;
  const n = nextService();
  const laterHTML = n.later && n.later.length ? `<p class="cd-next"><b>${t('بعدها', 'Coming up')}</b>${n.later.map(x =>
    `<br>${x.ar ? t(x.ar, x.en) : t('خدمة الأحد', 'Sunday service')} — ${westDigits(fmtDate(new Date(x.at.getUTCFullYear(), x.at.getUTCMonth(), x.at.getUTCDate())))} · ${westDigits(fmtClock(x.at))}`).join('')}</p>` : '';
  els.forEach(el => {
    if (n.live) {
      const key = 'live' + (n.ar || '');
      if (el.dataset.key !== key) {
        el.dataset.key = key;
        el.innerHTML = `<a class="cd-live" href="#/live"><span class="cd-dot"></span>${t('مباشر الآن', 'LIVE NOW')}${n.ar ? ' — ' + t(n.ar, n.en) : ''} — ${t('شاهد البث', 'watch')}</a>${laterHTML}`;
      }
      return;
    }
    const secs = Math.max(0, Math.floor(n.ms / 1000));
    const vals = [Math.floor(secs / 86400), Math.floor((secs % 86400) / 3600), Math.floor((secs % 3600) / 60), secs % 60];
    const key = String(n.at && n.at.getTime()) + en();
    if (el.dataset.key !== key) {
      el.dataset.key = key;
      const labels = [t('يوم', 'days'), t('ساعة', 'hours'), t('دقيقة', 'mins'), t('ثانية', 'secs')];
      el.innerHTML = `<p class="cd-t">${n.ar ? t(n.ar, n.en) : t('البث المباشر القادم', 'Next live service')}</p>
        <div class="cd-row">${labels.map((l, k) => `<div class="cd-u"><div class="cd-num" dir="ltr" data-u="${k}"><span class="cd-d"></span></div><span class="cd-l">${l}</span></div>`).join('')}</div>
        <p class="cd-when">${westDigits(fmtDate(n.date))} — ${t('الساعة', 'at')} ${westDigits(fmtClock(n.at))} ${t('بتوقيت ملبورن', 'Melbourne time')}</p>${laterHTML}`;
    }
    vals.forEach((v, k) => {
      const digits = String(Math.min(v, 99)).padStart(2, '0');
      const d = el.querySelector(`[data-u="${k}"] .cd-d`);
      if (!d || d.textContent === digits) return;
      const first = d.textContent === '';
      d.textContent = digits;
      if (!first) { d.classList.remove('flip'); void d.offsetWidth; d.classList.add('flip'); }
    });
  });
}
setInterval(tickCountdowns, 1000);


// ---------------- 📺 فيديوهات يوتيوب (من السيرفر: البث الحالي + آخر الفيديوهات)
let ytCache = null;
async function ytFeed() {
  if (ytCache && Date.now() - ytCache.at < 120000) return ytCache.d;
  try {
    const d = await hubGet('yt_feed');
    if (d && d.ok) { ytCache = { at: Date.now(), d }; return d; }
  } catch (e) {}
  return { ok: false, live: null, videos: [] };
}
const ytThumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const ytEmbed = (id, auto) => `<div class="video"><iframe title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen src="https://www.youtube.com/embed/${id}?rel=0&playsinline=1${auto ? '&autoplay=1' : ''}"></iframe></div>`;
const ytPoster = (v, label = '') => `<button class="ytp" data-yt="${esc(v.id)}" aria-label="${esc(v.title)}"><img loading="lazy" src="${ytThumb(v.id)}" alt=""><span class="ytp-play" aria-hidden="true"></span>${label ? `<span class="ytp-cap"><small>${label}</small>${esc(v.title)}</span>` : ''}</button>`;
const videoGrid = list => `<div class="vgrid">${list.map(v => `<div class="vcard">${ytPoster(v)}<p class="vt">${esc(v.title)}</p>${v.date ? `<p class="vd">${fmtDate(new Date(v.date))}</p>` : ''}</div>`).join('')}</div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-yt]');
  if (!b) return;
  e.preventDefault();
  const stage = document.getElementById('ytStage');
  if (stage && !stage.contains(b)) {
    stage.innerHTML = ytEmbed(b.dataset.yt, true);
    stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else {
    b.outerHTML = ytEmbed(b.dataset.yt, true);
  }
});

// ---------------- live
pages.live = async (main) => {
  main.innerHTML = pageHero('البث المباشر', 'Watch live', 'اجتماع العبادة مباشرة كل أحد الساعة 1:00 ظهرًا (بتوقيت ملبورن).', 'Our Sunday service streams live every Sunday at 1:00 pm (Melbourne time).') + `
  <section class="sec"><div class="wrap">
    ${countdownBox()}
    <div id="ytStage"><div class="video skeleton"></div></div>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px">
      <a class="pill pill-navy" href="https://www.youtube.com/channel/${YT_CHANNEL}/live" target="_blank" rel="noopener">YouTube ↗</a>
      <a class="pill pill-line" href="https://www.facebook.com/Salt.Light.arabic.church" target="_blank" rel="noopener">Facebook ↗</a>
    </div>
    <h2 class="display" style="color:var(--navy);margin-top:60px">${t('الاجتماعات والعظات السابقة', 'Past services & sermons')}</h2>
    <div id="ytList">${skel(6)}</div>
  </div></section>`;
  const f = await ytFeed();
  const stage = $('#ytStage'), list = $('#ytList');
  if (!stage) return;
  const n = nextService();
  if (f.live) {
    stage.innerHTML = ytEmbed(f.live, true);
  } else if (n.live) {
    // السيرفر ممكن ما يلحقش يعرف رقم البث؛ يوتيوب بيعرض البث الحالي للقناة مباشرة بالرابط ده
    stage.innerHTML = `<div class="video"><iframe title="YouTube live" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen src="https://www.youtube.com/embed/live_stream?channel=${YT_CHANNEL}&rel=0&playsinline=1&autoplay=1"></iframe></div>
      <p class="muted center" style="margin-top:10px">${t('لو الفيديو مش ظاهر، البث لسه بيبدأ — أو شاهده مباشرة على يوتيوب أو فيسبوك.', 'If the video does not show yet, the stream is still starting — or watch on YouTube or Facebook.')}</p>`;
    // نحاول نجيب رقم البث نفسه كل دقيقة، ولما يتلاقى نعرضه
    const retry = async () => {
      if (!location.hash.startsWith('#/live') || !document.getElementById('ytStage')) return;
      ytCache = null;
      const g = await ytFeed();
      if (g.live) { const st = document.getElementById('ytStage'); if (st) st.innerHTML = ytEmbed(g.live, true); }
      else setTimeout(retry, 60000);
    };
    setTimeout(retry, 60000);
  } else if (f.videos[0]) {
    stage.innerHTML = ytPoster(f.videos[0], t('آخر خدمة', 'Latest service'));
  } else {
    stage.innerHTML = `<div class="soon"><h3>${t('لا يوجد بث الآن', 'We are not live right now')}</h3><p>${t('تابعنا كل أحد الساعة 1 ظهرًا.', 'Join us every Sunday at 1 pm.')}</p></div>`;
  }
  if (list) list.innerHTML = f.videos.length ? videoGrid(f.videos.slice(f.live || n.live ? 0 : 1, 13))
    : `<p class="muted center">${t('شاهد كل الاجتماعات على قناة يوتيوب.', 'Watch all services on our YouTube channel.')} <a href="https://www.youtube.com/channel/${YT_CHANNEL}/streams" target="_blank" rel="noopener">YouTube ↗</a></p>`;
};

// ---------------- prayer
pages.prayer = async (main) => {
  const topics = en() ? ['Healing', 'Family', 'Work', 'Studies', 'Salvation', 'Thanksgiving', 'Other'] : ['شفاء', 'الأسرة', 'العمل', 'الدراسة', 'خلاص نفس', 'شكر', 'أخرى'];
  main.innerHTML = pageHero('الصلاة', 'Prayer', '«اُطْلُبُوا تَجِدُوا. اِقْرَعُوا يُفْتَحْ لَكُمْ» — متى ٧: ٧', '“Seek and you will find; knock and the door will be opened to you” — Matthew 7:7') + `
  <section class="sec"><div class="wrap grid g2" style="align-items:start">
    <div class="card card-pad gold-top">
      <h2 class="display" style="color:var(--navy)">${t('اطلب صلاة', 'Ask for prayer')}</h2>
      <form class="form" id="prForm">
        <label>${t('طلب الصلاة', 'Your prayer request')}<textarea name="text" maxlength="2000" required placeholder="${t('شاركنا طلبك لنصلي معك', 'Share your request so we can pray with you')}"></textarea></label>
        <label>${t('الموضوع', 'Topic')}<select name="topic"><option value="">—</option>${topics.map(x => `<option>${x}</option>`).join('')}</select></label>
        <div class="row2"><label>${t('الاسم', 'Name')}<input name="name" maxlength="80" autocomplete="name"></label>
          <label>${t('الهاتف (اختياري)', 'Phone (optional)')}<input name="phone" type="tel" maxlength="30" autocomplete="tel" dir="ltr"></label></div>
        <label>${t('البريد الإلكتروني (اختياري)', 'Email (optional)')}<input name="email" type="email" maxlength="120" autocomplete="email" dir="ltr"></label>
        <label class="check"><input type="checkbox" name="pub"> <span>${t('انشر طلبي على حائط الصلاة ليصلي معي الآخرون (بعد موافقة فريق الصلاة)', 'Share my request on the prayer wall so others can pray (after the prayer team approves it)')}</span></label>
        <label class="check"><input type="checkbox" name="anon"> <span>${t('لا تُظهر اسمي', 'Hide my name')}</span></label>
        <p class="note">🔒 ${t('إن لم تختر النشر، يصل طلبك إلى القسيس فقط ويبقى سريًّا.', 'If you don’t choose to share it, your request goes to the pastor only and stays private.')}</p>
        <button class="pill pill-navy" type="submit">${t('أرسل الطلب', 'Send request')}</button>
      </form>
      <p class="note" style="margin-top:16px">${t('تفضّل التحدث مع أحد؟', 'Prefer to talk to someone?')} <a href="https://wa.me/${WA}" target="_blank" rel="noopener">WhatsApp</a> · <a href="tel:${PHONE}" dir="ltr">${PHONE}</a></p>
    </div>
    <div><h2 class="display" style="color:var(--navy)">${t('حائط الصلاة', 'Prayer wall')}</h2>
      <p class="muted">${t('اضغط «صلّيت لأجله» بعد أن تصلي — ليعرف صاحب الطلب أن الكنيسة تصلي معه.', 'Tap “I prayed” after praying — so the person knows the church is praying with them.')}</p>
      <div id="wall" class="grid">${'<div class="skeleton"></div>'.repeat(3)}</div></div>
  </div></section>`;
  prayersData().then(items => {
    $('#wall').innerHTML = items.length ? items.map(prayerCard).join('') : `<p class="empty">${t('لا توجد طلبات منشورة الآن.', 'No public requests right now.')}</p>`;
  }).catch(() => { $('#wall').innerHTML = `<p class="empty">${t('تعذّر التحميل.', 'Could not load.')}</p>`; });
  $('#prForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button[type=submit]');
    if (f.text.value.trim().length < 3) return toast(t('اكتب طلب الصلاة', 'Write your prayer request'));
    btn.disabled = true;
    try {
      const res = await hubPost({ action: 'prayer', name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), topic: f.topic.value, text: f.text.value.trim(), public: f.pub.checked, anonymous: f.anon.checked, owner: ownerId() });
      if (!res.ok) throw new Error();
      f.reset();
      toast(t('وصل طلبك 🙏 نحن نصلي لأجلك', 'Received 🙏 We are praying for you'));
    } catch (err) { toast(t('تعذّر الإرسال، حاول مرة أخرى', 'Could not send, please try again')); }
    btn.disabled = false;
  });
};

// ---------------- events

// ---------------- 📅 النتيجة (تقويم شهري للمناسبات والاجتماعات)
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function anyDate(raw) {
  const s = String(raw || '').trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  return null;
}
function meetRule(m) {
  const wd = weekday(m.weekday); if (wd == null) return null;
  const t0 = String(m.repeat || m.frequency || m.recurrence || m['التكرار'] || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).toLowerCase();
  const monthly = /month|شهر/.test(t0);
  const bi = !monthly && /2|two|other|bi|fortnight|[اأإ]سبوعين/.test(t0);
  let nth = 1;
  if (monthly) {
    if (/last|آخر|اخر/.test(t0)) nth = -1;
    else { const k = t0.match(/[1-4]/); nth = k ? +k[0] : /second|تاني|ثاني/.test(t0) ? 2 : /third|تالت|ثالث/.test(t0) ? 3 : /fourth|رابع/.test(t0) ? 4 : 1; }
  }
  const start = anyDate(m.start_date || m.start || m.date || m['تاريخ البداية']);
  const skip = new Set(String(m.skip || m.cancel || m.cancelled || m['إلغاء'] || '').split(/[,،;\n]+/).map(anyDate).filter(Boolean).map(ymd));
  return d => {
    if (d.getDay() !== wd || skip.has(ymd(d))) return false;
    if (start && d < start) return false;
    if (monthly) {
      if (nth < 0) return d.getDate() + 7 > new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return Math.floor((d.getDate() - 1) / 7) + 1 === nth;
    }
    if (bi && start) return Math.floor(Math.round((d - start) / 864e5) / 7) % 2 === 0;
    return true;
  };
}
const calState = { y: 0, m: 0, sel: '' };
let calData = null;
function calItems(day) {
  const k = ymd(day), out = [];
  calData.events.forEach(e => { const a = parseDate(e.date); if (!a) return; const b = parseDate(e.end_date) || a; if (day >= a && day <= b) out.push({ kind: 'ev', time: e.time, title: pick(e.title_ar, e.title_en), loc: pick(e.location_ar, e.location_en) }); });
  calData.meets.forEach(x => { if (x.rule(day)) out.push({ kind: 'mt', time: x.m.time, title: pick(x.m.title_ar, x.m.title_en), loc: pick(x.m.location_ar, x.m.location_en) }); });
  return out.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
}
function renderCal() {
  const box = $('#calBox'); if (!box || !calData) return;
  const { y, m } = calState, first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  const todayK = ymd(new Date());
  const names = en() ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  let cells = '';
  for (let i = 0; i < first.getDay(); i++) cells += '<div class="cal-d empty"></div>';
  for (let d = 1; d <= days; d++) {
    const day = new Date(y, m, d), k = ymd(day), it = calItems(day);
    const ev = it.some(x => x.kind === 'ev'), mt = it.some(x => x.kind === 'mt');
    cells += `<button type="button" class="cal-d${k === todayK ? ' today' : ''}${k === calState.sel ? ' sel' : ''}${ev ? ' has-ev' : ''}" data-cal="${k}">
      <span class="n">${d}</span>${it.length ? `<span class="dots">${ev ? '<i class="ev"></i>' : ''}${mt ? '<i class="mt"></i>' : ''}</span>` : ''}
      ${it.length ? `<span class="cal-t">${esc(it[0].title)}${it.length > 1 ? ` +${it.length - 1}` : ''}</span>` : ''}</button>`;
  }
  const sel = calState.sel ? anyDate(calState.sel) : null;
  const list = sel ? calItems(sel) : [];
  box.innerHTML = `<div class="cal">
    <div class="cal-head"><button type="button" class="cal-nav" data-calnav="-1" aria-label="prev">${en() ? '‹' : '›'}</button>
      <h3>${(en() ? MONTHS_EN : MONTHS_AR)[m]} ${y}</h3>
      <button type="button" class="cal-nav" data-calnav="1" aria-label="next">${en() ? '›' : '‹'}</button></div>
    <div class="cal-grid">${names.map(n => `<div class="cal-w">${n}</div>`).join('')}${cells}</div>
    <div class="cal-key"><span><i class="ev"></i>${t('مناسبة', 'Event')}</span><span><i class="mt"></i>${t('اجتماع', 'Meeting')}</span></div>
    ${sel ? `<div class="cal-list"><h4>${fmtDate(sel)}</h4>${list.length ? list.map(x => `<div class="cal-item ${x.kind}"><b>${esc(x.title)}</b><span>${x.time ? fmtTime(x.time) : ''}${x.loc ? SEP() + esc(x.loc) : ''}</span></div>`).join('') : `<p class="muted" style="margin:0">${t('لا شيء في هذا اليوم', 'Nothing on this day')}</p>`}</div>` : ''}
  </div>`;
}
document.addEventListener('click', e => {
  const n = e.target.closest('[data-calnav]');
  if (n) { const d = new Date(calState.y, calState.m + +n.dataset.calnav, 1); calState.y = d.getFullYear(); calState.m = d.getMonth(); calState.sel = ''; renderCal(); return; }
  const c = e.target.closest('[data-cal]');
  if (c) { calState.sel = c.dataset.cal === calState.sel ? '' : c.dataset.cal; renderCal(); }
});
async function loadCal() {
  const now = new Date(); calState.y = now.getFullYear(); calState.m = now.getMonth(); calState.sel = ymd(now);
  try {
    const [events, meetings] = await Promise.all([sheet('events'), sheet('meetings')]);
    calData = { events, meets: meetings.filter(m => (m.skip || '').toLowerCase() !== 'yes').map(m => ({ m, rule: meetRule(m) })).filter(x => x.rule) };
    renderCal();
  } catch (e) { const b = $('#calBox'); if (b) b.innerHTML = ''; }
}

pages.events = async (main) => {
  main.innerHTML = pageHero('المناسبات والاجتماعات', 'Events & gatherings') + `
  <section class="sec"><div class="wrap"><h2 class="display" style="color:var(--navy)">${t('المناسبات القادمة', 'Upcoming events')}</h2><div id="ev">${skel(3)}</div></div></section>
  <section class="sec sec-soft"><div class="wrap"><h2 class="display" style="color:var(--navy)">${t('الاجتماعات الأسبوعية', 'Weekly gatherings')}</h2><div id="mt">${skel(3)}</div></div></section>
  <section class="sec"><div class="wrap"><h2 class="display" style="color:var(--navy)">${t('النتيجة', 'Calendar')}</h2><div id="calBox">${skel(1, 'g1')}</div></div></section>`;
  loadCal();
  sheet('events').then(list => {
    const up = upcoming(list);
    $('#ev').innerHTML = up.length ? `<div class="grid g3">${up.map(eventCard).join('')}</div>` : `<p class="empty">${t('لا توجد مناسبات قادمة حاليًا', 'No upcoming events right now')}</p>`;
  }).catch(() => { $('#ev').innerHTML = ''; });
  sheet('meetings').then(list => {
    const ms = list.filter(m => (m.skip || '').toLowerCase() !== 'yes');
    $('#mt').innerHTML = `<div class="grid g3">${ms.map(m => { const img = driveImg(m.image_url, 800); return `<article class="card fade-in">${img ? `<img class="card-img" src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<div class="card-pad">
      <h3>${esc(pick(m.title_ar, m.title_en))}</h3><div class="meta">🗓 ${meetingWhen(m)}</div><div class="meta">📍 ${esc(pick(m.location_ar, m.location_en))}</div>
      ${pick(m.details_ar, m.details_en) ? `<p>${nl2br(pick(m.details_ar, m.details_en))}</p>` : ''}</div></article>`; }).join('')}</div>`;
  }).catch(() => { $('#mt').innerHTML = ''; });
};

// ---------------- news
pages.news = async (main) => {
  main.innerHTML = pageHero('أخبار الكنيسة', 'Church news') + `<section class="sec"><div class="wrap" id="nw">${skel(3)}</div></section>`;
  sheet('news').then(list => {
    const ns = list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    $('#nw').innerHTML = ns.length ? `<div class="grid g2">${ns.map(n => newsCard(n, true)).join('')}</div>` : `<p class="empty">${t('لا توجد أخبار', 'No news yet')}</p>`;
  }).catch(() => { $('#nw').innerHTML = ''; });
};

// ---------------- give
pages.give = async (main) => {
  main.innerHTML = pageHero('العطاء', 'Give', '«كُلُّ وَاحِدٍ كَمَا يَنْوِي بِقَلْبِهِ، لَيْسَ عَنْ حُزْنٍ أَوِ اضْطِرَارٍ. لأَنَّ الْمُعْطِيَ الْمَسْرُورَ يُحِبُّهُ اللهُ» — ٢ كورنثوس ٩: ٧', '“Each of you should give what you have decided in your heart to give… for God loves a cheerful giver.” — 2 Corinthians 9:7') + `
  <section class="sec"><div class="wrap grid g2" style="align-items:start">
    <div class="card card-pad gold-top">
      <h2 class="display" style="color:var(--navy)">${t('تبرّع أونلاين', 'Give online')}</h2>
      <p class="muted">${t('تبرّع بأمان ببطاقتك عبر منصة Tithe.ly الخاصة بـ Infinity Church. اختر «Arabic Service» إن ظهر لك خيار.', 'Give securely by card through Infinity Church’s Tithe.ly page.')}</p>
      <a class="pill pill-navy" href="${GIVE_URL}" target="_blank" rel="noopener">${t('تبرّع الآن', 'Give now')} ↗</a>
    </div>
    <div class="card card-pad">
      <h2 class="display" style="color:var(--navy)">${t('تحويل بنكي', 'Bank transfer')}</h2>
      <div class="bank">
        <div><span>${t('اسم الحساب', 'Account name')}</span><b class="ltr">${BANK.name}</b></div>
        <div><span>BSB</span><span><b class="ltr">${BANK.bsb}</b> <button class="copy" data-copy="${BANK.bsb.replace('-', '')}">${t('نسخ', 'Copy')}</button></span></div>
        <div><span>${t('رقم الحساب', 'Account number')}</span><span><b class="ltr">${BANK.acc}</b> <button class="copy" data-copy="${BANK.acc}">${t('نسخ', 'Copy')}</button></span></div>
        <div><span>${t('المرجع', 'Reference')}</span><b class="ltr">Arabic Church</b></div>
      </div>
    </div>
  </div></section>`;
};

// ---------------- visit
pages.visit = async (main) => {
  const expect = [
    ['🗣', 'الاجتماعات باللغة العربية', 'Services are in Arabic'],
    ['🎵', 'ترانيم وتسبيح وعظة من الكتاب المقدس', 'Worship songs and a Bible message'],
    ['🧒', 'مدارس أحد لكل الأعمار من سن ما قبل المدرسة', 'Sunday school for all ages, from pre-school up'],
    ['☕', 'وقت شركة وتعارف بعد الاجتماع', 'Fellowship time after the service'],
  ];
  main.innerHTML = pageHero('أول مرة تزورنا؟', 'Plan your visit', 'يسعدنا جدًا أن نستقبلك! هذا كل ما تحتاج أن تعرفه.', "We'd love to welcome you! Here is everything you need to know.") + `
  <section class="sec"><div class="wrap grid g2" style="align-items:start">
    <div>
      <h2 class="display" style="color:var(--navy)">${t('ماذا تتوقع؟', 'What to expect')}</h2>
      <div class="grid" style="gap:16px">${expect.map(x => `<div class="expect"><span class="ic">${x[0]}</span><div><b>${t(x[1], x[2])}</b></div></div>`).join('')}</div>
      <h3 style="margin-top:30px;color:var(--navy)">${t('متى وأين؟', 'When & where')}</h3>
      <p><b>${t('كل أحد الساعة 1:00 ظهرًا', 'Every Sunday at 1:00 pm')}</b><br><span class="ltr">${ADDRESS}</span></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a class="pill pill-navy" href="tel:${PHONE}">📞 ${t('اتصل', 'Call')}</a>
        <a class="pill pill-line" href="https://wa.me/${WA}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="pill pill-line" href="mailto:${EMAIL}">✉️ ${t('راسلنا', 'Email')}</a>
      </div>
      <iframe class="map" style="margin-top:24px" loading="lazy" title="map" src="https://maps.google.com/maps?q=${encodeURIComponent(ADDRESS)}&z=15&output=embed"></iframe>
    </div>
    <div class="card card-pad gold-top">
      <h2 class="display" style="color:var(--navy)">${t('أخبرنا أنك قادم', 'Let us know you’re coming')}</h2>
      <p class="muted">${t('اترك بياناتك وسيتواصل معك أحد من الكنيسة ليرحّب بك.', 'Leave your details and someone from the church will reach out to welcome you.')}</p>
      <form class="form" id="vForm">
        <label>${t('الاسم', 'Name')} *<input name="name" required maxlength="80" autocomplete="name"></label>
        <div class="row2"><label>${t('الهاتف', 'Phone')}<input name="phone" type="tel" maxlength="30" autocomplete="tel" dir="ltr"></label>
          <label>${t('البريد الإلكتروني', 'Email')}<input name="email" type="email" maxlength="120" autocomplete="email" dir="ltr"></label></div>
        <label>${t('أفضل وقت للتواصل', 'Best time to contact you')}<input name="when" maxlength="80"></label>
        <label>${t('ملاحظات', 'Notes')}<textarea name="notes" maxlength="1000" style="min-height:90px"></textarea></label>
        <button class="pill pill-navy" type="submit">${t('أرسل', 'Send')}</button>
      </form>
    </div>
  </div></section>`;
  $('#vForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button');
    if (!f.phone.value.trim() && !f.email.value.trim()) return toast(t('اكتب رقم الهاتف أو البريد الإلكتروني', 'Please add a phone number or email'));
    btn.disabled = true;
    try {
      const res = await hubPost({ action: 'visitor', name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), when: f.when.value.trim(), notes: (f.notes.value.trim() + ' (website)').trim(), owner: ownerId() });
      if (!res.ok) throw new Error();
      f.reset(); toast(t('شكرًا! سنتواصل معك قريبًا 🤍', 'Thank you! We’ll be in touch soon 🤍'));
    } catch (err) { toast(t('تعذّر الإرسال، حاول مرة أخرى', 'Could not send, please try again')); }
    btn.disabled = false;
  });
};

// ---------------- 📷 معرض الصور (ألبومات من Google Drive)
const galImg = (id, w = 800) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
let galCache = null;
function galleryData() {
  if (!galCache) galCache = hubGet('gallery').then(d => (d && d.ok ? d.albums : [])).catch(() => { galCache = null; return []; });
  return galCache;
}
function fmtAlbumDate(d) {
  try { return new Date(d + 'T12:00:00').toLocaleDateString(lang === 'en' ? 'en-AU' : 'ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; }
}
const galThumb = (albumId, i, id, w) => `<button class="gal-item" type="button" data-gal="${esc(albumId)}" data-i="${i}" aria-label="${t('عرض الصورة', 'View photo')}"><img src="${galImg(id, w)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`;

pages.gallery = async (main, rest) => {
  main.innerHTML = pageHero('صور الكنيسة', 'Photo gallery', 'لحظات من خدماتنا ومناسباتنا.', 'Moments from our services and events.') + `
  <section class="sec"><div class="wrap" id="galBox">${skel(6)}</div></section>`;
  const albums = await galleryData();
  const box = $('#galBox'); if (!box) return;
  if (!albums.length) { box.innerHTML = `<p class="empty">${t('لا توجد صور بعد', 'No photos yet')}</p>`; return; }
  const one = rest[0] && albums.find(a => a.id === rest[0]);
  if (one) {
    box.innerHTML = `<a href="#/gallery" class="gal-back">${t('→ كل الألبومات', '← All albums')}</a>
      <h2 class="display" style="color:var(--navy);margin:10px 0 4px">${esc(one.name)}</h2>
      <p class="muted" style="margin:0 0 22px">${fmtAlbumDate(one.date)} · ${one.photos.length} ${t('صورة', 'photos')}</p>
      <div class="gal-grid">${one.photos.map((p, i) => galThumb(one.id, i, p.id, 600)).join('')}</div>`;
    return;
  }
  box.innerHTML = `<div class="grid g3">${albums.map(a => `<a class="card album fade-in" href="#/gallery/${esc(a.id)}">
      <div class="album-cover">${a.photos.slice(0, 3).map(p => `<img src="${galImg(p.id, 700)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</div>
      <div class="card-pad"><h3>${esc(a.name)}</h3><div class="meta">🗓 ${fmtAlbumDate(a.date)} · 📷 ${a.photos.length}</div></div></a>`).join('')}</div>`;
};

function homeGallery() {
  const sec = $('#homeGal'); if (!sec) return;
  galleryData().then(albums => {
    const all = []; albums.forEach(a => a.photos.forEach((p, i) => all.push([a.id, i, p.id])));
    if (all.length < 4 || !$('#homeGal')) return;
    $('#homeGalGrid').innerHTML = all.slice(0, 8).map(([aid, i, id]) => galThumb(aid, i, id, 500)).join('');
    sec.hidden = false;
  });
}

// lightbox
let lb = null;
function openLightbox(albumId, i) {
  galleryData().then(albums => {
    const a = albums.find(x => x.id === albumId); if (!a) return;
    if (!lb) {
      lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
      lb.innerHTML = `<button class="lb-x" type="button" aria-label="Close">✕</button><button class="lb-nav lb-prev" type="button" aria-label="Previous">‹</button>
        <img alt="" referrerpolicy="no-referrer"><button class="lb-nav lb-next" type="button" aria-label="Next">›</button><div class="lb-cap"></div>`;
      document.body.appendChild(lb);
      lb.addEventListener('click', e => {
        if (e.target.closest('.lb-prev')) return lbGo(-1);
        if (e.target.closest('.lb-next')) return lbGo(1);
        if (e.target.closest('.lb-x') || e.target === lb) closeLightbox();
      });
      document.addEventListener('keydown', e => {
        if (!lb || !lb.classList.contains('open')) return;
        if (e.key === 'Escape') closeLightbox();
        const f = en() ? 1 : -1; if (e.key === 'ArrowRight') lbGo(f); if (e.key === 'ArrowLeft') lbGo(-f);
      });
      let x0 = null;
      lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) lbGo((dx < 0) === en() ? 1 : -1); x0 = null; });
    }
    lb._a = a; lb._i = i; lbShow(); lb.classList.add('open'); document.body.style.overflow = 'hidden';
  });
}
function lbShow() {
  const a = lb._a, n = a.photos.length; lb._i = (lb._i + n) % n;
  lb.querySelector('img').src = galImg(a.photos[lb._i].id, 1600);
  lb.querySelector('.lb-cap').textContent = `${a.name} · ${lb._i + 1} / ${n}`;
  [1, -1].forEach(d => { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = galImg(a.photos[(lb._i + d + n) % n].id, 1600); });
}
function lbGo(d) { lb._i += d; lbShow(); }
function closeLightbox() { lb.classList.remove('open'); document.body.style.overflow = ''; }
document.addEventListener('click', e => { const g = e.target.closest('[data-gal]'); if (g) openLightbox(g.dataset.gal, +g.dataset.i); });

pages['404'] = async (main) => {
  main.innerHTML = pageHero('الصفحة غير موجودة', 'Page not found') + `<section class="sec center"><a class="pill pill-navy" href="#/">${t('الرئيسية', 'Home')}</a></section>`;
};

// ------------------------------------------------------------------ global clicks
document.addEventListener('click', async e => {
  const pb = e.target.closest('[data-pray]');
  if (pb && !pb.classList.contains('done')) {
    const id = pb.dataset.pray; const list = store.get('sl_prayed', []);
    if (list.includes(id)) return;
    pb.classList.add('done'); pb.querySelector('span').textContent = t('صلّيت', 'Prayed');
    const b = pb.querySelector('b');
    try {
      const r = await hubPost({ action: 'prayed', id });
      if (r.ok) { b.textContent = '(' + num(r.prayed) + ')'; list.push(id); store.set('sl_prayed', list); delete mem.prayers; toast(t('آمين 🙏', 'Amen 🙏')); }
    } catch (err) {}
    return;
  }
  const cp = e.target.closest('[data-copy]');
  if (cp) { try { await navigator.clipboard.writeText(cp.dataset.copy); toast(t('تم النسخ ✅', 'Copied ✅')); } catch (err) {} return; }
  const ics = e.target.closest('[data-ics]');
  if (ics) {
    const d = JSON.parse(ics.dataset.ics);
    const [y, m, dd] = String(d.d).split('-'); const [hh = '10', mi = '00'] = String(d.tm || '10:00').split(':');
    const start = `${y}${m.padStart(2, '0')}${dd.padStart(2, '0')}T${hh.padStart(2, '0')}${mi.padStart(2, '0')}00`;
    const endH = String(Math.min(23, +hh + 2)).padStart(2, '0');
    const end = `${y}${m.padStart(2, '0')}${dd.padStart(2, '0')}T${endH}${mi.padStart(2, '0')}00`;
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Salt & Light Arabic Church//EN', 'BEGIN:VEVENT',
      `UID:${start}-${Math.random().toString(36).slice(2)}@saltlightarabic.church`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;TZID=Australia/Melbourne:${start}`, `DTEND;TZID=Australia/Melbourne:${end}`,
      `SUMMARY:${String(d.ti).replace(/[,;\n]/g, ' ')}`, `LOCATION:${String(d.lo || ADDRESS).replace(/[,;\n]/g, ' ')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'event.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
});

// ------------------------------------------------------------------ router

// ---------------- 📊 عدّاد زيارات بسيط (من غير أسماء ولا بيانات شخصية)
let hitRef = '';
try { const r = document.referrer ? new URL(document.referrer).hostname : ''; if (r && r !== location.hostname) hitRef = r; } catch (e) {}
function webHit(page) {
  try {
    if (/localhost|127\.0\.0\.1/.test(location.hostname) || navigator.webdriver) return;
    let v = '';
    try { v = localStorage.getItem('sl_vid') || ''; if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('sl_vid', v); } } catch (e) { v = 'nostore'; }
    hubPost({ action: 'web_hit', page: String(page).slice(0, 40), v, lang: en() ? 'en' : 'ar', ref: hitRef, m: matchMedia('(max-width: 760px)').matches ? 1 : 0 }).catch(() => {});
    hitRef = '';
  } catch (e) {}
}

async function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  if (location.hash === '#top' || location.hash === '#main') return;
  const name = parts[0] || '';
  const fn = pages[name] || pages['404'];
  const navName = ['search', 'mybible', 'plans'].includes(name) ? 'bible' : name;
  $$('.nav a[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === navName));
  const main = $('#main');
  if (route._last !== location.hash) window.scrollTo({ top: 0 });
  route._last = location.hash;
  updateLiveBar();
  const run = fn(main, parts.slice(1));
  tickCountdowns();
  try { await run; } catch (e) { console.error(e); }
  tickCountdowns();
  const hv = $('#homeVid');
  if (hv) ytFeed().then(f => {
    hv.innerHTML = f.videos[0] ? ytPoster(f.videos[0], t('آخر خدمة', 'Latest service'))
      : `<a class="pill pill-navy" href="https://www.youtube.com/channel/${YT_CHANNEL}/streams" target="_blank" rel="noopener">YouTube ↗</a>`;
  });
  homeGallery();
  webHit(name || 'home');
}
window.addEventListener('hashchange', route);
$('#year').textContent = new Date().getFullYear();
applyLang();
// shared helpers for the Bible module (js/bible.js)
window.SL = { pages, t, en: () => en(), num, esc, nl2br, store, toast, hubGet, hubPost, ownerId, pageHero, share, booksData, versesData, route, AR_DIG, SEP, fmtDate, parseDate, cached, $, $$ };
document.addEventListener('DOMContentLoaded', route);
setInterval(updateLiveBar, 60000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
