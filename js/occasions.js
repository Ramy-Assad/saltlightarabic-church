// 🎉 تهاني المناسبات: بتظهر لوحدها في وقتها وتختفي بعده (بتوقيت ملبورن)
// للتجربة: ‎?occasion=xmas | newyear | palm | goodfriday | easter | pentecost | mother | father | eastxmas
(function () {
  const en = () => document.documentElement.lang === 'en';
  function mel() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    return new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
  }
  const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
  const add = (d, n) => new Date(d.getTime() + n * 864e5);
  function easter(y) { // التقويم الغربي
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31),
      da = ((h + l - 7 * m + 114) % 31) + 1;
    return D(y, mo, da);
  }
  const nthSunday = (y, m, n) => { let d = D(y, m, 1); while (d.getUTCDay() !== 0) d = add(d, 1); return add(d, 7 * (n - 1)); };

  function list(y) {
    const E = easter(y), ny = y; // y = سنة التاريخ
    return [
      { id: 'xmas', from: D(y, 12, 18), to: D(y, 12, 30), fx: 'snow', icon: '🎄',
        ar: 'عيد ميلاد مجيد وسنة جديدة سعيدة', en: 'Merry Christmas & a Happy New Year',
        sar: '«لأَنَّهُ يُولَدُ لَنَا وَلَدٌ وَنُعْطَى ابْنًا» (إشعياء ٩: ٦)', sen: '“For to us a child is born, to us a son is given” (Isaiah 9:6)' },
      { id: 'newyear', from: D(y, 12, 31), to: D(y + 1, 1, 3), fx: 'fireworks', icon: '✨',
        ar: `سنة جديدة سعيدة ${y + 1} وعيد ميلاد مجيد`, en: `Happy New Year ${y + 1} & Merry Christmas`,
        sar: '«كَلَّلْتَ السَّنَةَ بِجُودِكَ» (مزمور ٦٥: ١١)', sen: '“You crown the year with your bounty” (Psalm 65:11)' },
      { id: 'newyear', from: D(y - 1, 12, 31), to: D(y, 1, 3), fx: 'fireworks', icon: '✨',
        ar: `سنة جديدة سعيدة ${y} وعيد ميلاد مجيد`, en: `Happy New Year ${y} & Merry Christmas`,
        sar: '«كَلَّلْتَ السَّنَةَ بِجُودِكَ» (مزمور ٦٥: ١١)', sen: '“You crown the year with your bounty” (Psalm 65:11)' },
      { id: 'eastxmas', from: D(y, 1, 6), to: D(y, 1, 8), fx: 'stars', icon: '⭐',
        ar: 'عيد ميلاد مجيد لكل من يحتفل اليوم', en: 'Merry Christmas to all celebrating today',
        sar: '«المَجْدُ للهِ فِي الأَعَالِي، وَعَلَى الأَرْضِ السَّلاَمُ» (لوقا ٢: ١٤)', sen: '“Glory to God in the highest, and on earth peace” (Luke 2:14)' },
      { id: 'palm', from: add(E, -8), to: add(E, -7), fx: 'leaves', icon: '🌿',
        ar: 'أحد الشعانين', en: 'Palm Sunday',
        sar: '«أُوصَنَّا! مُبَارَكٌ الآتِي بِاسْمِ الرَّبِّ» (يوحنا ١٢: ١٣)', sen: '“Hosanna! Blessed is he who comes in the name of the Lord” (John 12:13)' },
      { id: 'goodfriday', from: add(E, -2), to: add(E, -2), fx: '', icon: '✝️',
        ar: 'الجمعة العظيمة', en: 'Good Friday',
        sar: '«لكِنَّ اللهَ بَيَّنَ مَحَبَّتَهُ لَنَا… الْمَسِيحُ مَاتَ لأَجْلِنَا» (رومية ٥: ٨)', sen: '“While we were still sinners, Christ died for us” (Romans 5:8)' },
      { id: 'easter', from: add(E, -1), to: add(E, 3), fx: 'petals', icon: '🌅',
        ar: 'المسيح قام! بالحقيقة قام', en: 'Christ is risen! He is risen indeed',
        sar: '«لَيْسَ هُوَ ههُنَا، لكِنَّهُ قَامَ!» (لوقا ٢٤: ٦)', sen: '“He is not here; he has risen!” (Luke 24:6)' },
      { id: 'pentecost', from: add(E, 48), to: add(E, 50), fx: 'flames', icon: '🕊️',
        ar: 'عيد الخمسين — حلول الروح القدس', en: 'Pentecost',
        sar: '«وَامْتَلأَ الْجَمِيعُ مِنَ الرُّوحِ الْقُدُسِ» (أعمال ٢: ٤)', sen: '“All of them were filled with the Holy Spirit” (Acts 2:4)' },
      { id: 'father', from: add(nthSunday(y, 9, 1), -1), to: add(nthSunday(y, 9, 1), 1), fx: 'stars', icon: '👔',
        ar: 'كل عام وكل أب بخير', en: 'Happy Father’s Day',
        sar: '«كَمَا يَتَرَأَّفُ الأَبُ عَلَى الْبَنِينَ يَتَرَأَّفُ الرَّبُّ» (مزمور ١٠٣: ١٣)', sen: '“As a father has compassion on his children, so the Lord…” (Psalm 103:13)' },
      { id: 'mother', from: D(y, 3, 20), to: D(y, 3, 22), fx: 'hearts', icon: '💐',
        ar: 'كل عام وكل أم بخير', en: 'Happy Mother’s Day',
        sar: '«يَقُومُ أَوْلاَدُهَا وَيُطَوِّبُونَهَا» (أمثال ٣١: ٢٨)', sen: '“Her children arise and call her blessed” (Proverbs 31:28)' },
    ];
  }
  function current() {
    const force = new URLSearchParams(location.search).get('occasion');
    const today = mel(), y = today.getUTCFullYear();
    const all = list(y);
    if (force) return all.find(o => o.id === force) || null;
    return all.find(o => today >= o.from && today <= o.to) || null; // الترتيب = الأولوية (مناسبات الكنيسة الأول)
  }

  // ---------- الرسومات المتحركة (خفيفة، وبتقف بعد شوية)
  function fx(kind) {
    if (!kind || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cv = document.getElementById('occFx');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'occFx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); }
    const ctx = cv.getContext('2d'); let W, H, dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    const R = Math.random, P = [], N = kind === 'fireworks' ? 0 : Math.min(46, Math.round(W / 30));
    const colors = { snow: ['#ffffff', '#e8f0ff'], stars: ['#f6d77a', '#fff3c4'], hearts: ['#e85a7a', '#f6a2b6'], leaves: ['#4f9a4a', '#7cc06d'],
      petals: ['#ffffff', '#ffd9e2', '#f6d77a'], flames: ['#ff9c3a', '#f6d77a'], fireworks: ['#f6d77a', '#ffffff', '#ff7a7a', '#8fd0ff'] }[kind];
    const mk = (top) => ({ x: R() * W, y: top ? -20 - R() * H * 0.3 : R() * H, r: 2 + R() * 4, vy: .5 + R() * 1.2, vx: (R() - .5) * .6, a: R() * 6.28, s: (R() - .5) * .04, c: colors[(R() * colors.length) | 0] });
    for (let i = 0; i < N; i++) P.push(mk(false));
    const sparks = []; let nextBurst = 0;
    const t0 = performance.now(), LIFE = 22000; let raf;
    function shape(p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.globalAlpha = .85;
      if (kind === 'snow') { ctx.beginPath(); ctx.arc(0, 0, p.r * .8, 0, 6.29); ctx.fill(); }
      else if (kind === 'stars') { ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? p.r * .45 : p.r * 1.5; ctx.lineTo(Math.cos(k * .628) * rr, Math.sin(k * .628) * rr); } ctx.fill(); }
      else if (kind === 'hearts') { const s = p.r / 3; ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(-6, -2, -3, -7, 0, -3.5); ctx.bezierCurveTo(3, -7, 6, -2, 0, 3); ctx.fill(); }
      else if (kind === 'flames') { ctx.beginPath(); ctx.ellipse(0, 0, p.r * .6, p.r * 1.4, 0, 0, 6.29); ctx.fill(); }
      else { ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.4, p.r * .6, 0, 0, 6.29); ctx.fill(); } // leaves / petals
      ctx.restore();
    }
    function frame(now) {
      const el = now - t0, fade = el > LIFE - 2500 ? Math.max(0, (LIFE - el) / 2500) : 1;
      ctx.clearRect(0, 0, W, H); cv.style.opacity = fade;
      if (kind === 'fireworks') {
        if (now > nextBurst && el < LIFE - 2500) {
          const x = W * (.15 + R() * .7), y = H * (.12 + R() * .35), c = colors[(R() * colors.length) | 0], n = 34;
          for (let k = 0; k < n; k++) { const ang = k / n * 6.283, sp = 1.6 + R() * 2.4; sparks.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1, c }); }
          nextBurst = now + 700 + R() * 900;
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += .035; s.vx *= .985; s.life -= .012;
          if (s.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = s.life; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, 6.29); ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else {
        const up = kind === 'flames';
        P.forEach(p => {
          p.y += up ? -p.vy : p.vy; p.x += p.vx + Math.sin((now / 900) + p.a) * .3; p.a += p.s;
          if (!up && p.y > H + 20) Object.assign(p, mk(true));
          if (up && p.y < -20) Object.assign(p, mk(false), { y: H + 20 });
          shape(p);
        });
      }
      if (el < LIFE && !document.hidden) raf = requestAnimationFrame(frame); else { cv.remove(); removeEventListener('resize', size); }
    }
    raf = requestAnimationFrame(frame);
  }

  // ---------- شريط التهنئة
  function render() {
    const o = current(); const old = document.getElementById('occBar'); if (old) old.remove(); curBar = null;
    if (!o) return;
    const key = 'occ_closed_' + o.id + '_' + o.from.toISOString().slice(0, 10);
    try { if (localStorage.getItem(key) && !new URLSearchParams(location.search).get('occasion')) return; } catch (e) {}
    const bar = document.createElement('div'); bar.id = 'occBar'; bar.className = 'occ occ-' + o.id;
    bar.innerHTML = `<div class="wrap occ-in"><span class="occ-ic" aria-hidden="true">${o.icon}</span>
      <div class="occ-tx"><b>${en() ? o.en : o.ar}</b><span>${en() ? o.sen : o.sar}</span></div>
      <button type="button" class="occ-x" aria-label="${en() ? 'Close' : 'إغلاق'}">✕</button></div>`;
    bar.insertAdjacentHTML('afterbegin', '<span class="occ-lights" aria-hidden="true"><i></i><i></i></span><span class="occ-sweep" aria-hidden="true"></span>');
    curBar = bar; place(bar);
    bar.querySelector('.occ-x').onclick = () => { try { localStorage.setItem(key, '1'); } catch (e) {} bar.remove(); curBar = null; const c = document.getElementById('occFx'); if (c) c.remove(); };
    return o;
  }
  // مكان الشريط: تحت صورة الكنيسة الكبيرة (أو عنوان الصفحة)، وإلا تحت القائمة
  let curBar = null;
  function place(bar) {
    bar = bar || curBar; if (!bar) return;
    const hero = document.querySelector('main .hero, main .page-hero, .hero, .page-hero');
    const target = hero || document.querySelector('.site-header');
    if (target && target.nextElementSibling !== bar) target.after(bar);
  }
  const mo = new MutationObserver(() => place());
  function watch() { const m = document.querySelector('main') || document.body; mo.observe(m, { childList: true }); }
  let shown = false;
  function boot() {
    const o = render(); watch();
    if (o && !shown) { shown = true; fx(o.fx); }
  }
  window.occasionsRefresh = () => render(); // عند تغيير اللغة
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
