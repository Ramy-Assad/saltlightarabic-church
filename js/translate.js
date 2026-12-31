/* الترجمة الفورية — Live translation
 * #/translate        صفحة الزوار: الترجمة الإنجليزية لحظة بلحظة (قراءة أو استماع)
 * #/translate/host   صفحة الجهاز اللي في الكنيسة: بيسمع الواعظ ويبعت كل جملة للسيرفر يترجمها
 */
(() => {
  const { pages, t, esc, store, toast, hubGet, hubPost, $, $$ } = window.SL;
  const SITE = 'https://saltlightarabic.church/translate';
  let timer = null, wake = null;
  const stopTimers = () => { clearTimeout(timer); timer = null; };
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); }
      if (!on && wake) { await wake.release(); wake = null; }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && keepAwake.want) keepAwake(true); });
  const onRoute = () => { if (!location.hash.startsWith('#/translate')) { document.documentElement.classList.remove('tr-mode'); stopTimers(); keepAwake.want = false; keepAwake(false); hostStop(true); try { host.worker && host.worker.terminate(); } catch (e) {} host.worker = null; host.wReady = null; try { speechSynthesis.cancel(); } catch (e) {} } };
  window.addEventListener('hashchange', onRoute);

  function qrSvg(text, cell = 8) {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
  }

  // ================================================================ صفحة الزوار
  pages.translate = (main, rest = []) => {
    stopTimers();
    if (rest[0] === 'host') return hostPage(main);
    document.documentElement.classList.add('tr-mode');
    const pref = Object.assign({ size: 1.6, ar: false, speak: false, theme: 0 }, store.get('tr_prefs', {}));
    if (!pref.v2) { pref.size = Math.max(pref.size, 1.6); pref.v2 = 1; } // القراءة بقت أكبر من الأول
    main.innerHTML = `
    <section class="tr-page" dir="ltr" lang="en">
      <div class="wrap tr-wrap">
        <header class="tr-head">
          <div>
            <div class="tr-kicker">Salt &amp; Light Arabic Church</div>
            <h1>Live English Translation</h1>
            <p class="tr-ar" dir="rtl" lang="ar">الترجمة الفورية للإنجليزية</p>
          </div>
          <span class="tr-status" id="trStatus"><i></i><b>Connecting…</b></span>
        </header>
        <div class="tr-tools">
          <button type="button" id="trSpeak" class="tr-btn ${pref.speak ? 'on' : ''}" aria-pressed="${pref.speak}">🔊 <span>Listen</span></button>
          <button type="button" id="trSmaller" class="tr-btn" aria-label="Smaller text">A−</button>
          <button type="button" id="trBigger" class="tr-btn" aria-label="Bigger text">A+</button>
          <button type="button" id="trAr" class="tr-btn ${pref.ar ? 'on' : ''}" aria-pressed="${pref.ar}">عربي</button>
          <button type="button" id="trTheme" class="tr-btn" aria-label="Colours">🌓 <span>Colours</span></button>
          <button type="button" id="trFull" class="tr-btn tr-btn-full" aria-label="Full screen">⛶ <span>Full screen</span></button>
        </div>
        <div class="tr-feed" id="trFeed" style="--trs:${pref.size}rem" aria-live="polite">
          <div class="tr-empty" id="trEmpty">
            <div class="tr-empty-ic">🌐</div>
            <b>The translation will appear here as soon as the service starts.</b>
            <span>Keep this page open — it updates by itself. Sunday service starts at 1:00 PM.</span>
          </div>
        </div>
        <button type="button" class="tr-jump" id="trJump" hidden>↓ Latest</button>
        <div class="tr-fullbar" id="trFullBar" hidden>
          <button type="button" data-f="-" aria-label="Smaller text">A−</button>
          <b id="trSizeLbl"></b>
          <button type="button" data-f="+" aria-label="Bigger text">A+</button>
          <button type="button" data-f="t" aria-label="Colours">🌓</button>
          <button type="button" data-f="x" aria-label="Exit full screen">✕</button>
        </div>
        <p class="tr-note">Translated live by AI — small mistakes are possible. Tap <b>Listen</b> and use headphones to hear it spoken.</p>
      </div>
    </section>`;
    const feed = $('#trFeed'), statusEl = $('#trStatus'), jump = $('#trJump');
    let since = 0, sid = '', live = null, fails = 0, follow = true, spokenUpTo = 0;
    const save = () => store.set('tr_prefs', pref);
    const page = $('.tr-page'), fullBar = $('#trFullBar'), sizeLbl = $('#trSizeLbl');
    // لو كان واقف على آخر سطر قبل التكبير/ملء الشاشة، يفضل على آخر سطر بعده
    const keepEnd = (was = follow) => {
      if (!was) return;
      follow = true; jump.hidden = true;
      const go = () => { feed.scrollTop = feed.scrollHeight; follow = true; jump.hidden = true; };
      go(); requestAnimationFrame(go); setTimeout(go, 120);
    };
    const setSize = d => {
      const was = follow;
      pref.size = Math.min(4.5, Math.max(1, +(pref.size + d).toFixed(2)));
      feed.style.setProperty('--trs', pref.size + 'rem'); sizeLbl.textContent = Math.round(pref.size * 16); save(); keepEnd(was);
    };
    setSize(0);
    $('#trBigger').onclick = () => setSize(0.2);
    $('#trSmaller').onclick = () => setSize(-0.2);
    // الألوان: داكن • أصفر على أسود (لضعاف النظر) • فاتح
    const applyTheme = () => { page.classList.remove('th-1', 'th-2'); if (pref.theme) page.classList.add('th-' + pref.theme); };
    applyTheme();
    const nextTheme = () => { pref.theme = ((pref.theme || 0) + 1) % 3; applyTheme(); save(); };
    $('#trTheme').onclick = nextTheme;
    // ملء الشاشة: الكلام في الصفحة كلها، والأزرار تحت وبتختفي لوحدها بعد ٤ ثواني (لمسة ترجّعها)
    let hideT = 0;
    const showBar = () => { fullBar.classList.remove('gone'); clearTimeout(hideT); hideT = setTimeout(() => fullBar.classList.add('gone'), 4000); };
    const setFull = on => {
      const was = follow;
      page.classList.toggle('tr-full', on); fullBar.hidden = !on; document.documentElement.classList.toggle('tr-full-on', on);
      if (on) { showBar(); try { page.requestFullscreen && page.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) {} }
      else { clearTimeout(hideT); try { document.fullscreenElement && document.exitFullscreen(); } catch (e) {} }
      keepEnd(was); setTimeout(() => keepEnd(was), 300);
    };
    $('#trFull').onclick = () => setFull(true);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && page.classList.contains('tr-full')) setFull(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && page.classList.contains('tr-full')) setFull(false); });
    fullBar.onclick = e => {
      const f = e.target.closest('button')?.dataset.f; if (!f) return;
      if (f === '+') setSize(0.25); else if (f === '-') setSize(-0.25); else if (f === 't') nextTheme(); else if (f === 'x') return setFull(false);
      showBar();
    };
    feed.addEventListener('click', () => { if (page.classList.contains('tr-full')) { fullBar.classList.contains('gone') ? showBar() : fullBar.classList.add('gone'); } });
    $('#trAr').onclick = e => { pref.ar = !pref.ar; e.currentTarget.classList.toggle('on', pref.ar); e.currentTarget.setAttribute('aria-pressed', pref.ar); feed.classList.toggle('show-ar', pref.ar); save(); };
    feed.classList.toggle('show-ar', pref.ar);
    const synthOk = 'speechSynthesis' in window;
    if (!synthOk) $('#trSpeak').hidden = true;
    $('#trSpeak').onclick = e => {
      pref.speak = !pref.speak; save();
      e.currentTarget.classList.toggle('on', pref.speak); e.currentTarget.setAttribute('aria-pressed', pref.speak);
      if (pref.speak) { spokenUpTo = since; say('Live translation is on.'); } else speechSynthesis.cancel();
    };
    let voice = null;
    const pickVoice = () => {
      const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      voice = vs.find(v => /en-AU/i.test(v.lang) && /natural|premium|enhanced|google/i.test(v.name)) || vs.find(v => /natural|premium|enhanced|google/i.test(v.name)) || vs.find(v => /en-(AU|GB|US)/i.test(v.lang)) || vs[0] || null;
    };
    if (synthOk) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
    function say(text) {
      if (!synthOk) return;
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice; u.lang = voice ? voice.lang : 'en-AU'; u.rate = speechSynthesis.pending || speechSynthesis.speaking ? 1.12 : 1.02;
      speechSynthesis.speak(u);
    }
    feed.addEventListener('scroll', () => {
      follow = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80;
      jump.hidden = follow;
    }, { passive: true });
    jump.onclick = () => { follow = true; feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' }); jump.hidden = true; };

    function setStatus(state) {
      statusEl.className = 'tr-status ' + state;
      statusEl.querySelector('b').textContent = state === 'live' ? 'LIVE' : state === 'off' ? 'Not live now' : 'Reconnecting…';
    }
    function addLines(lines) {
      if (!lines.length) return;
      $('#trEmpty')?.remove();
      $$('.tr-line.new', feed).forEach(x => x.classList.remove('new'));
      const frag = document.createDocumentFragment();
      for (const l of lines) {
        const d = document.createElement('div');
        d.className = 'tr-line new';
        d.innerHTML = `<p class="en">${esc(l.en)}</p>${l.ar ? `<p class="ar" dir="rtl" lang="ar">${esc(l.ar)}</p>` : ''}`;
        frag.appendChild(d);
        if (pref.speak && l.i > spokenUpTo) { say(l.en); spokenUpTo = l.i; }
      }
      feed.appendChild(frag);
      const all = $$('.tr-line', feed); if (all.length > 300) all.slice(0, all.length - 300).forEach(x => x.remove());
      if (follow) feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
    }
    async function poll() {
      if (!location.hash.startsWith('#/translate') || location.hash.startsWith('#/translate/host')) return;
      try {
        const r = await hubGet(`tr_feed&since=${since}&_=${Date.now()}`);
        if (!r || !r.ok) throw new Error('bad');
        fails = 0;
        if (r.sid && sid && r.sid !== sid) { feed.querySelectorAll('.tr-line').forEach(x => x.remove()); since = 0; }
        if (r.sid) sid = r.sid;
        if (r.n < since) since = 0;
        addLines(r.lines || []);
        if (r.lines && r.lines.length) since = r.lines[r.lines.length - 1].i;
        live = !!r.live; setStatus(live ? 'live' : 'off');
        keepAwake.want = live; keepAwake(live);
      } catch (e) { fails++; setStatus(fails > 2 ? 'retry' : (live ? 'live' : 'retry')); }
      timer = setTimeout(poll, live ? 2000 : document.hidden ? 20000 : 8000);
    }
    poll();
  };

  // ================================================================ صفحة الجهاز (الإذاعة)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const host = { on: false, rec: null, queue: [], sending: false, pin: '', mode: 'ar', dialect: 'ar-EG', sent: 0, stream: null, ctx: null, raf: 0, lastFinalAt: 0, interim: '' };
  window.__trHost = host; // للتشخيص
  function hostStop(silent) {
    if (!host.on && silent) return;
    host.on = false;
    try { host.rec && host.rec.stop(); } catch (e) {}
    host.rec = null;
    whisperStop();
    cancelAnimationFrame(host.raf);
    try { host.stream && host.stream.getTracks().forEach(tk => tk.stop()); } catch (e) {}
    try { host.ctx && host.ctx.close(); } catch (e) {}
    host.stream = null; host.ctx = null;
    clearInterval(host.hb); host.hb = 0;
    if (host.pin) hubPost({ action: 'tr_stop', pin: host.pin }).catch(() => {});
    keepAwake.want = false; keepAwake(false);
  }

  // لو التاب اتقفل وهو شغّال، نقفل الجلسة على طول
  addEventListener('pagehide', () => {
    if (!host.on || !host.pin) return;
    try { navigator.sendBeacon(HUB, new Blob([JSON.stringify({ action: 'tr_stop', pin: host.pin })], { type: 'text/plain' })); } catch (e) {}
  });

  function hostPage(main) {
    document.documentElement.classList.remove('tr-mode');
    host.pin = store.get('tr_pin', '');
    main.innerHTML = `
    <section class="sec tr-host">
      <div class="wrap tr-host-in">
        <h1 class="sec-title">🎙️ جهاز الترجمة الفورية</h1>
        <p class="muted">الصفحة دي بتتفتح على اللابتوب أو الموبايل اللي في الكنيسة. بتسمع الواعظ وتبعت الترجمة الإنجليزية للزوار.</p>
        <div id="hostBody"></div>
      </div>
    </section>`;
    if (!host.pin) return hostLogin();
    hubPost({ action: 'tr_login', pin: host.pin }).then(r => (r && r.ok ? hostPanel(r) : hostLogin(true))).catch(() => hostPanel({}));
  }

  function hostLogin(bad) {
    const b = $('#hostBody');
    b.innerHTML = `
      <form class="card tr-login" id="trLogin">
        <label>الرقم السري للخادم
          <input type="password" inputmode="numeric" autocomplete="off" id="trPin" required>
        </label>
        ${bad ? '<p class="err">الرقم غير صحيح</p>' : ''}
        <button class="pill pill-navy" type="submit">دخول</button>
        <p class="muted small">أي رقم خادم شغّال (القسيس، المسؤولين، أو فريق الميديا والتسبيح).</p>
      </form>`;
    $('#trLogin').onsubmit = async e => {
      e.preventDefault();
      const pin = $('#trPin').value.trim();
      const r = await hubPost({ action: 'tr_login', pin }).catch(() => null);
      if (r && r.ok) { host.pin = pin; store.set('tr_pin', pin); hostPanel(r); } else hostLogin(true);
    };
  }

  function hostPanel(info) {
    const b = $('#hostBody');
    host.mode = store.get('tr_mode', 'ar'); host.dialect = store.get('tr_dialect', 'ar-EG');
    b.innerHTML = `
      ${SR ? '' : `<div class="card warn">⚠️ المتصفح ده مش بيدعم التعرّف على الكلام. افتح الصفحة من
        <br><b dir="ltr">Google Chrome</b><br>على لابتوب أو موبايل أندرويد.</div>`}
      <div class="card tr-ctrl">
        <label class="tr-engine">محرك التعرّف على الكلام
          <select id="trEngine">
            <option value="gemini">Gemini — الأدق، بيفهم السياق (تأخير حوالي 15 ثانية) ✓ مستحسن</option>
            <option value="chrome">Chrome — سريع، بس ساعات بيقطّع</option>
            <option value="base">Whisper Base — على الجهاز، أسرع بس أقل دقة (تحميل حوالي 80 ميجا)</option>
            <option value="small">Whisper Small — على الجهاز نفسه، ثابت (تحميل حوالي 250 ميجا أول مرة)</option>
            <option value="turbo">Whisper Turbo — الأدق (تحميل حوالي 900 ميجا أول مرة، محتاج ماك حديث)</option>
          </select>
        </label>
        <label class="tr-engine" id="trSpeedWrap">سرعة الترجمة (Gemini)
          <select id="trSpeed">
            <option value="fast">أسرع — الترجمة بتظهر بعد حوالي ٨ ثواني ✓ مستحسن</option>
            <option value="calm">أهدى — جمل أطول وسياق أكتر (حوالي ١٥ ثانية)</option>
          </select>
        </label>
        <div class="tr-row">
          <label>مين بيتكلم في الميكروفون؟
            <select id="trMode">
              <option value="ar">الواعظ بالعربي — ترجمة تلقائية بالذكاء الاصطناعي</option>
              <option value="en">مترجم بيتكلم إنجليزي — يتبعت زي ما هو</option>
            </select>
          </label>
          <label id="trDialectWrap">اللهجة
            <select id="trDialect">
              <option value="ar-EG">مصري</option>
              <option value="ar-JO">شامي (أردني)</option>
              <option value="ar-LB">لبناني</option>
              <option value="ar-SA">فصحى / خليجي</option>
              <option value="ar-IQ">عراقي</option>
            </select>
          </label>
        </div>
        <details class="tr-ctx" id="trCtx" open>
          <summary>📖 تفاصيل العظة <small>— بتخلّي الترجمة أدق</small></summary>
          <label>الموضوع<input id="trTopic" dir="auto" maxlength="400" placeholder="مثال: النعمة في حياتنا"></label>
          <label>الشاهد<input id="trPassage" dir="auto" maxlength="400" placeholder="مثال: يوحنا 3"></label>
          <label>أسماء ممكن تتقال<textarea id="trNames" dir="auto" rows="2" maxlength="400"></textarea></label>
          <div class="tr-ctx-act">
            <button class="pill pill-line" id="trCtxSave">💾 حفظ</button>
            <button class="pill pill-line" id="trCtxDef">↺ رجّع الافتراضي</button>
            <span class="muted small" id="trCtxMsg"></span>
          </div>
          <p class="muted small">بتتملا لوحدها من «عظة اليوم» اللي في التطبيق. لو غيّرتها، التعديل بيتحفظ لحد ما تتنشر عظة جديدة.</p>
        </details>
        <div class="tr-meter"><span>مستوى الصوت</span><div><i id="trLevel"></i></div><small id="trMic"></small></div>
        <div class="tr-actions">
          <button class="pill pill-gold tr-go" id="trGo">▶ ابدأ الترجمة</button>
          <button class="pill pill-line" id="trQrBtn">📱 اعرض كود QR للزوار</button>
          <button class="pill pill-line" id="trOut">خروج</button>
        </div>
        <div class="tr-state" id="trState">${info.live ? '🟢 فيه جلسة شغّالة دلوقتي' : '⚪ متوقف'}</div>
      </div>
      <div class="tr-cols">
        <div class="card"><h3>اللي بيتسمع (عربي)</h3><div class="tr-log ar" id="trHeard"><p class="muted">—</p></div><p class="tr-interim" id="trInterim"></p></div>
        <div class="card"><h3 dir="ltr">Sent to visitors (English)</h3><div class="tr-log en" dir="ltr" id="trSent"><p class="muted">—</p></div></div>
      </div>
      <details class="card tr-help">
        <summary>إزاي أوصّل صوت الميكسر بالجهاز؟</summary>
        <ol>
          <li>وصّل خرج الميكسر (AUX أو REC OUT) بكارت صوت USB، أو بكابل في مدخل الميكروفون في اللابتوب.</li>
          <li>من إعدادات الصوت في الجهاز اختار المدخل ده كميكروفون أساسي.</li>
          <li>افتح الصفحة دي من Google Chrome، واسمح للميكروفون لما يطلب.</li>
          <li>شوف «مستوى الصوت» بيتحرك لما حد يتكلم، وبعدين دوس «ابدأ الترجمة».</li>
          <li>خلّي الجهاز متوصل بالشاحن، والشاشة مفتوحة.</li>
        </ol>
        <p class="muted small">لو مفيش كابل: ممكن تحط الموبايل جنب سماعة الكنيسة، بس الدقة بتقل.</p>
      </details>
      <div class="tr-qr-modal" id="trQr" hidden>
        <div class="tr-qr-box">
          ${qrSvg(SITE, 10)}
          <b dir="ltr">English translation</b>
          <span dir="ltr">Scan with your phone camera</span>
          <code dir="ltr">saltlightarabic.church/translate</code>
          <button class="pill pill-navy" id="trQrClose">إغلاق</button>
        </div>
      </div>`;
    host.engine = store.get('tr_engine2', 'gemini');
    $('#trMode').value = host.mode; $('#trDialect').value = host.dialect; $('#trEngine').value = host.engine;
    host.speed = store.get('tr_speed', 'fast'); $('#trSpeed').value = host.speed;
    $('#trSpeed').onchange = e => { host.speed = e.target.value; store.set('tr_speed', host.speed); };
    const syncMode = () => { $('#trDialectWrap').hidden = host.mode !== 'ar' || host.engine !== 'chrome'; $('#trSpeedWrap').hidden = host.engine !== 'gemini'; };
    $('#trEngine').onchange = e => { const was = host.on; if (was) stopUi(); host.engine = e.target.value; store.set('tr_engine2', host.engine); syncMode(); if (was) toast('دوس «ابدأ الترجمة» تاني'); };
    syncMode();
    $('#trMode').onchange = e => { host.mode = e.target.value; store.set('tr_mode', host.mode); syncMode(); if (host.on && host.engine === 'chrome') restartRec(); };
    $('#trDialect').onchange = e => { host.dialect = e.target.value; store.set('tr_dialect', host.dialect); if (host.on) restartRec(); };
    $('#trOut').onclick = () => { hostStop(); store.set('tr_pin', ''); host.pin = ''; hostLogin(); };
    $('#trQrBtn').onclick = () => { $('#trQr').hidden = false; $('#trQr').requestFullscreen?.().catch(() => {}); };
    $('#trQrClose').onclick = () => { $('#trQr').hidden = true; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    $('#trGo').onclick = () => (host.on ? stopUi() : start());
    const ctx = info.ctx || {}, def = ctx.def || {};
    const fill = c => { $('#trTopic').value = c.topic || ''; $('#trPassage').value = c.passage || ''; $('#trNames').value = c.names || ''; };
    fill(ctx);
    const cmsg = t => { $('#trCtxMsg').textContent = t; if (t) setTimeout(() => { if ($('#trCtxMsg')) $('#trCtxMsg').textContent = ''; }, 3000); };
    $('#trCtxSave').onclick = async () => {
      cmsg('بيحفظ…');
      const r = await hubPost({ action: 'tr_ctx', pin: host.pin, ...ctxVals() }).catch(() => null);
      cmsg(r && r.ok ? '✓ اتحفظ' : 'مفيش اتصال بالسيرفر');
    };
    $('#trCtxDef').onclick = () => { fill(def); cmsg('اتملت بالافتراضي — دوس حفظ'); };
    meter();
  }

  function ctxVals() {
    const v = id => ($(id) ? $(id).value.trim() : '');
    return { topic: v('#trTopic'), passage: v('#trPassage'), names: v('#trNames') };
  }

  async function meter() {
    try {
      if (host.stream) return;
      host.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      const tr = host.stream.getAudioTracks()[0];
      const mic = $('#trMic');
      if (mic) {
        const lb = tr ? tr.label : '';
        mic.textContent = lb ? 'الميكروفون: ' + lb : '';
        if (/blackhole|virtual|loopback|soundflower|aggregate/i.test(lb)) mic.innerHTML = `⚠️ الجهاز بيسمع من ميكروفون وهمي: <b dir="ltr">${esc(lb)}</b><br>غيّره من إعدادات الصوت في الجهاز ← الإدخال (Input)، واختار ميكروفون اللابتوب أو كارت الصوت المتوصل بالميكسر، وبعدين اعمل تحديث للصفحة.`;
      }
      host.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const an = host.ctx.createAnalyser(); an.fftSize = 512;
      host.ctx.createMediaStreamSource(host.stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const loop = () => {
        an.getByteTimeDomainData(buf);
        let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128));
        if (m > 14) { host.loudSince = host.loudSince || Date.now(); host.lastLoud = Date.now(); } else if (Date.now() - (host.lastLoud || 0) > 1500) host.loudSince = 0;
        const el = $('#trLevel'); if (!el) return;
        el.style.width = Math.min(100, m / 1.1) + '%';
        el.style.background = m > 100 ? '#e5484d' : m > 12 ? '#30a46c' : '#c9ccd3';
        host.raf = requestAnimationFrame(loop);
      };
      loop();
    } catch (e) { const mic = $('#trMic'); if (mic) mic.textContent = 'مفيش إذن للميكروفون — اسمح له من علامة القفل جنب عنوان الصفحة'; }
  }

  function stopUi() {
    hostStop();
    const g = $('#trGo'); if (g) { g.textContent = '▶ ابدأ الترجمة'; g.classList.remove('on'); }
    const s = $('#trState'); if (s) s.textContent = '⚪ متوقف — الزوار هيشوفوا «Not live now»';
    $('#trInterim') && ($('#trInterim').textContent = '');
    meter();
  }

  async function start() {
    const r = await hubPost({ action: 'tr_start', pin: host.pin, mode: host.mode, hb: 1, ...ctxVals() }).catch(() => null);
    if (!r || !r.ok) { toast(r && r.error === 'pin' ? 'الرقم السري مبقاش شغّال' : 'مفيش اتصال بالسيرفر'); return; }
    host.on = true; host.sent = 0; host.queue = [];
    // نبض كل دقيقة: لو الصفحة اتقفلت أو النت فصل، السيرفر بيقفل الجلسة بعد ٣ دقايق
    clearInterval(host.hb);
    host.hb = setInterval(() => { if (host.on) hubPost({ action: 'tr_ping', pin: host.pin }).catch(() => {}); }, 60000);
    $('#trHeard').innerHTML = ''; $('#trSent').innerHTML = '';
    const g = $('#trGo'); g.textContent = '■ إيقاف'; g.classList.add('on');
    $('#trState').textContent = '🔴 شغّال — بيترجم دلوقتي';
    keepAwake.want = true; keepAwake(true);
    if (host.engine === 'chrome') {
      if (!SR) { toast('المتصفح ده مش بيدعم محرك Chrome — اختار Whisper'); stopUi(); return; }
      startRec();
    } else if (host.engine === 'gemini') startGemini();
    else startWhisper();
  }

  function restartRec() { try { host.rec && host.rec.abort(); } catch (e) {} }

  function startRec() {
    if (!host.on || !SR) return;
    const rec = new SR();
    host.rec = rec;
    rec.lang = host.mode === 'en' ? 'en-AU' : host.dialect;
    rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    // الواعظ مش بيسكت كتير، فمنستناش نهاية الجملة: كل كام كلمة ثابتة بنبعتها على طول
    host.done = 0; host.changed = Date.now();
    rec.onresult = ev => {
      host.lastResult = Date.now();
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i], txt = res[0].transcript.trim();
        if (res.isFinal) {
          const w = txt.split(/\s+/).filter(Boolean);
          const rest = w.slice(host.done).join(' ');
          host.done = 0;
          if (rest) enqueue(rest);
        } else interim += ' ' + txt;
      }
      interim = interim.trim();
      if (interim !== host.interim) host.changed = Date.now();
      host.interim = interim;
      const el = $('#trInterim'); if (el) el.textContent = interim.split(/\s+/).slice(host.done).join(' ');
    };
    clearInterval(host.tick);
    host.tick = setInterval(() => {
      if (!host.on || host.rec !== rec) return clearInterval(host.tick);
      const w = host.interim ? host.interim.split(/\s+/).filter(Boolean) : [];
      const fresh = w.length - host.done, quiet = Date.now() - host.changed;
      // جلسة Chrome الطويلة بتتقل مع الوقت وتفوّت كلام، فبنجددها كل دقيقة تقريبًا في أول سكتة
      const age = Date.now() - (host.startedAt || Date.now());
      if (!host.renewing && ((age > 55000 && quiet > 600) || age > 110000)) {
        host.renewing = true;
        if (fresh > 0) { enqueue(w.slice(host.done).join(' ')); host.done = w.length; }
        try { rec.stop(); } catch (e) {}
        return;
      }
      // ٢٢ كلمة جديدة، أو ١٠ كلمات وسكتة قصيرة → نبعت الكلام الثابت ونسيب آخر كلمتين ممكن يتغيروا
      if (fresh >= 22 || (fresh >= 10 && quiet > 900) || (fresh >= 3 && quiet > 2500)) {
        const keep = quiet > 2500 ? 0 : 2;
        const upto = w.length - keep;
        if (upto > host.done) { enqueue(w.slice(host.done, upto).join(' ')); host.done = upto; }
      }
    }, 400);
    rec.onerror = ev => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { toast('الميكروفون مقفول — اسمح له من إعدادات المتصفح'); stopUi(); }
      else if (ev.error === 'network') { const s = $('#trState'); if (s) s.textContent = '🟠 النت ضعيف — بيحاول تاني…'; }
    };
    rec.onend = () => { host.interim = ''; host.done = 0; host.renewing = false; if (host.on && host.rec === rec) startRec(); };
    host.startedAt = Date.now();
    try { rec.start(); } catch (e) { setTimeout(startRec, 1000); }
  }

  // ================================================================ Whisper (على الجهاز، مجاني)
  const TFJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
  const WORKER_SRC = `
import { pipeline, env } from '${TFJS}';
env.allowLocalModels = false;
let asr = null;
self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'load') {
    try {
      asr = await pipeline('automatic-speech-recognition', m.model, { device: m.device, dtype: m.dtype,
        progress_callback: (p) => { if (p.status === 'progress') self.postMessage({ type: 'progress', file: p.file, loaded: p.loaded, total: p.total }); } });
      await asr(new Float32Array(16000), { language: 'arabic', task: 'transcribe' });
      self.postMessage({ type: 'ready' });
    } catch (err) { self.postMessage({ type: 'error', error: String(err && err.message || err) }); }
  } else if (m.type === 'run') {
    const t0 = performance.now();
    try {
      const o = await asr(m.audio, { language: m.lang, task: 'transcribe', no_repeat_ngram_size: 4 });
      self.postMessage({ type: 'text', id: m.id, text: o.text || '', ms: performance.now() - t0, dur: m.audio.length / 16000 });
    } catch (err) { self.postMessage({ type: 'text', id: m.id, text: '', ms: 0, err: String(err && err.message || err) }); }
  }
};`;
  const WORKLET_SRC = `class Cap extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(4096); this.n = 0; }
  process(inputs) { const ch = inputs[0] && inputs[0][0]; if (ch) { for (let i = 0; i < ch.length; i++) { this.b[this.n++] = ch[i]; if (this.n === 4096) { this.port.postMessage(this.b.slice(0)); this.n = 0; } } } return true; }
}
registerProcessor('cap', Cap);`;
  // جمل ويسبر بيخترعها لما يكون فيه سكوت أو موسيقى
  const HALLU = /اشتركوا|الاشتراك في القناة|نانسي|قنقر|شكرا للمشاهدة|شكراً للمشاهدة|شكرا على المشاهدة|^\W*$|subscribe|thank you for watching/i;

  async function whisperLoad() {
    if (host.wReady && host.wModel === host.engine) return host.wReady;
    try { host.worker && host.worker.terminate(); } catch (e) {}
    host.wModel = host.engine;
    let device = 'wasm', f16 = false;
    try { const ad = navigator.gpu && await navigator.gpu.requestAdapter(); if (ad) { device = 'webgpu'; f16 = ad.features.has('shader-f16'); } } catch (e) {}
    const turbo = host.engine === 'turbo';
    const model = turbo ? 'onnx-community/whisper-large-v3-turbo' : host.engine === 'base' ? 'onnx-community/whisper-base' : 'onnx-community/whisper-small';
    const dtype = device === 'webgpu' ? { encoder_model: turbo && f16 ? 'fp16' : 'fp32', decoder_model_merged: 'q4' } : 'q8';
    const w = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' })), { type: 'module' });
    host.worker = w; host.wPending = new Map();
    const files = {};
    host.wReady = new Promise((res, rej) => {
      w.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') {
          files[m.file] = [m.loaded || 0, m.total || 0];
          const v = Object.values(files), l = v.reduce((a, x) => a + x[0], 0), tt = v.reduce((a, x) => a + x[1], 0);
          const st = $('#trState'); if (st) st.textContent = `⏳ تحميل نموذج Whisper… ${tt ? Math.round(l / tt * 100) : 0}% (${Math.round(l / 1048576)} ميجا) — أول مرة بس`;
        } else if (m.type === 'ready') res(device);
        else if (m.type === 'error') { rej(new Error(m.error)); }
        else if (m.type === 'text') { const cb = host.wPending.get(m.id); host.wPending.delete(m.id); cb && cb(m); }
      };
      w.onerror = e => rej(new Error(e.message || 'worker'));
    });
    w.postMessage({ type: 'load', model, device, dtype });
    host.wReady.catch(() => { host.wReady = null; });
    return host.wReady;
  }

  async function startWhisper() {
    const st = $('#trState');
    if (st) st.textContent = '⏳ بيجهّز Whisper…';
    let device;
    try { device = await whisperLoad(); }
    catch (e) { toast('Whisper مش راضي يشتغل على الجهاز ده'); if (st) st.textContent = '⚠️ ' + String(e.message || e).slice(0, 160); host.on = false; const g = $('#trGo'); if (g) { g.textContent = '▶ ابدأ الترجمة'; g.classList.remove('on'); } return; }
    if (!host.on) return;
    if (!host.stream || !host.ctx) await meter();
    const ctx = host.ctx;
    try { await ctx.resume(); } catch (e) {}
    if (!ctx.__cap) { await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'text/javascript' }))); ctx.__cap = true; }
    const node = new AudioWorkletNode(ctx, 'cap');
    const src = ctx.createMediaStreamSource(host.stream);
    src.connect(node);
    const mute = ctx.createGain(); mute.gain.value = 0; node.connect(mute).connect(ctx.destination);
    const ratio = ctx.sampleRate / 16000;
    const W = host.w = { node, src, parts: [], len: 0, silent: 0, voiced: 0, id: 0, busy: 0, lastText: '', lag: 0, device };
    if (st) st.textContent = `🔴 شغّال (Whisper · ${device === 'webgpu' ? 'GPU' : 'CPU'}) — بيسمع…${device === 'webgpu' ? '' : ' ⚠️ الجهاز ده مفيهوش كارت شاشة يدعم WebGPU، فممكن يبقى بطيء'}`;
    node.port.onmessage = e => {
      if (host.w !== W) return;
      const x = e.data, n = Math.floor(x.length / ratio), y = new Float32Array(n);
      let sum = 0;
      for (let i = 0; i < n; i++) { const p = i * ratio, k = Math.floor(p), f = p - k; const v = x[k] * (1 - f) + (x[k + 1] ?? x[k]) * f; y[i] = v; sum += v * v; }
      const rms = Math.sqrt(sum / Math.max(1, n)), ms = n / 16;
      W.parts.push(y); W.len += n;
      if (rms < 0.012) W.silent += ms; else { W.silent = 0; W.voiced += ms; }
      const sec = W.len / 16000;
      if ((sec >= 4 && W.silent >= 450) || sec >= 11) cutChunk(W);
    };
  }

  function cutChunk(W) {
    const parts = W.parts, len = W.len, voiced = W.voiced;
    W.parts = []; W.len = 0; W.voiced = 0; W.silent = 0;
    if (voiced < 700) return; // سكوت أو دوشة بس
    const a = new Float32Array(len); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; }
    const id = ++W.id, sentAt = Date.now();
    W.busy++;
    host.wPending.set(id, m => {
      W.busy--;
      if (host.w !== W) return;
      let txt = String(m.text || '').replace(/\s+/g, ' ').trim();
      W.lag = Math.round((Date.now() - sentAt) / 100) / 10;
      const st = $('#trState');
      if (st && host.on) st.textContent = `🔴 شغّال (Whisper · ${W.device === 'webgpu' ? 'GPU' : 'CPU'}) — اتبعت ${host.sent} جملة · التأخير ${W.lag} ث${W.busy > 2 ? ' · ⚠️ الجهاز متأخر' : ''}`;
      if (m.err) console.warn('whisper', m.err);
      if (!txt || HALLU.test(txt) || txt === W.lastText) return;
      // تكرار نفس الكلمة كتير = هلوسة
      const ws = txt.split(' '); if (ws.length > 6 && new Set(ws).size < ws.length / 3) return;
      W.lastText = txt;
      enqueue(txt);
    });
    host.worker.postMessage({ type: 'run', id, audio: a, lang: host.mode === 'en' ? 'english' : 'arabic' }, [a.buffer]);
  }

  // ================================================================ Gemini (على السيرفر)
  function wavB64(samples) {
    const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(samples[i]));
    const g = peak > 0.001 ? Math.min(8, 0.9 / peak) : 1; // نعلّي الصوت الواطي
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * g)) * 32767, true);
    const bytes = new Uint8Array(buf); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  async function startGemini() {
    const st = $('#trState');
    if (!host.stream || !host.ctx) await meter();
    if (!host.stream) { toast('مفيش ميكروفون'); stopUi(); return; }
    const ctx = host.ctx;
    try { await ctx.resume(); } catch (e) {}
    if (!ctx.__cap) { await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'text/javascript' }))); ctx.__cap = true; }
    if (!host.on) return;
    const node = new AudioWorkletNode(ctx, 'cap');
    const src = ctx.createMediaStreamSource(host.stream);
    src.connect(node);
    const mute = ctx.createGain(); mute.gain.value = 0; node.connect(mute).connect(ctx.destination);
    const ratio = ctx.sampleRate / 16000;
    const W = host.w = { node, src, parts: [], len: 0, silent: 0, voiced: 0, q: [], busy: false, lag: 0, errs: 0, gemini: true };
    if (st) st.textContent = '🔴 شغّال (Gemini) — بيسمع… أول ترجمة بعد ' + (host.speed === 'calm' ? 'حوالي 15 ثانية' : 'ثواني قليلة');
    node.port.onmessage = e => {
      if (host.w !== W) return;
      const x = e.data, n = Math.floor(x.length / ratio), y = new Float32Array(n);
      let sum = 0;
      for (let i = 0; i < n; i++) { const p = i * ratio, k = Math.floor(p), f = p - k; const v = x[k] * (1 - f) + (x[k + 1] ?? x[k]) * f; y[i] = v; sum += v * v; }
      const rms = Math.sqrt(sum / Math.max(1, n)), ms = n / 16;
      W.parts.push(y); W.len += n;
      if (rms < 0.01) W.silent += ms; else { W.silent = 0; W.voiced += ms; }
      const sec = W.len / 16000;
      // «أسرع»: نقطع عند أول سكتة بعد ٤ ثواني (بحد أقصى ٩) — «أهدى»: بعد ٩ ثواني (بحد أقصى ١٦)
      const fast = host.speed !== 'calm';
      if ((sec >= (fast ? 4 : 9) && W.silent >= (fast ? 300 : 350)) || sec >= (fast ? 9 : 16)) geminiCut(W);
    };
  }

  function geminiCut(W) {
    const parts = W.parts, len = W.len, voiced = W.voiced;
    W.parts = []; W.len = 0; W.voiced = 0; W.silent = 0;
    if (voiced < 800) return;
    const a = new Float32Array(len); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; }
    W.q.push({ audio: wavB64(a), at: Date.now() });
    if (W.q.length > 4) W.q.splice(0, W.q.length - 4); // لو اتأخرنا جدًا نسيب الأقدم
    geminiSend(W);
  }

  async function geminiSend(W) {
    if (W.busy) return;
    W.busy = true;
    while (W.q.length && host.w === W) {
      const item = W.q.shift();
      let r = null;
      for (let k = 0; k < 2 && !r; k++) {
        r = await hubPost({ action: 'tr_audio', pin: host.pin, mode: host.mode, audio: item.audio }).catch(() => null);
        if (!r) await new Promise(res => setTimeout(res, 1000));
      }
      if (host.w !== W) break;
      const st = $('#trState');
      if (r && r.ok) {
        W.errs = 0;
        W.lag = Math.round((Date.now() - item.at) / 1000);
        if (!r.empty) {
          host.sent++;
          const h = $('#trHeard'); if (h && r.ar) { h.insertAdjacentHTML('beforeend', `<p dir="rtl">${esc(r.ar)}</p>`); trim(h); h.scrollTop = h.scrollHeight; }
          const s2 = $('#trSent'); if (s2) { s2.insertAdjacentHTML('beforeend', `<p>${esc(r.en)}</p>`); trim(s2); s2.scrollTop = s2.scrollHeight; }
        }
        if (st) st.textContent = `🔴 شغّال (Gemini) — اتبعت ${host.sent} جزء · كل جزء بيوصل بعد ${W.lag + (host.speed === 'calm' ? 10 : 5)} ثانية تقريبًا${W.q.length > 1 ? ' · ⚠️ النت بطيء' : ''}`;
      } else {
        W.errs++;
        const e = r && r.error;
        const msg = e === 'nokey' ? '⚠️ مفتاح Gemini مش متسجّل على السيرفر لسه' : e === 'quota' ? '⚠️ خلص الحد المجاني لـ Gemini — جرّب بعد شوية أو فعّل الخطة المدفوعة' : e === 'pin' ? '⚠️ الرقم السري مبقاش شغّال' : '⚠️ مشكلة في الاتصال — بيحاول تاني' + (r && r.detail ? ' (' + String(r.detail).slice(0, 80) + ')' : '');
        if (st) st.textContent = msg;
        if (e === 'nokey' || e === 'pin') { toast(msg); stopUi(); break; }
        if (e === 'quota') await new Promise(res => setTimeout(res, 15000));
      }
    }
    W.busy = false;
  }

  function whisperStop() {
    const W = host.w; host.w = null;
    if (!W) return;
    try { W.src.disconnect(); W.node.disconnect(); W.node.port.onmessage = null; } catch (e) {}
  }

  function enqueue(text) {
    // جمل طويلة جدًا بنقسمها عشان الترجمة تبقى أسرع وأوضح
    const words = text.split(/\s+/);
    for (let i = 0; i < words.length; i += 45) host.queue.push(words.slice(i, i + 45).join(' '));
    const h = $('#trHeard');
    if (h) { h.insertAdjacentHTML('beforeend', `<p dir="${host.mode === 'en' ? 'ltr' : 'rtl'}">${esc(text)}</p>`); trim(h); h.scrollTop = h.scrollHeight; }
    send();
  }
  const trim = el => { while (el.children.length > 80) el.firstElementChild.remove(); };

  async function send() {
    if (host.sending) return;
    host.sending = true;
    while (host.queue.length) {
      const text = host.queue[0];
      let r = null;
      for (let a = 0; a < 3 && !r; a++) {
        r = await hubPost({ action: 'tr_push', pin: host.pin, mode: host.mode, text }).catch(() => null);
        if (r && !r.ok && r.error === 'pin') { toast('الرقم السري مبقاش شغّال'); stopUi(); host.sending = false; return; }
        if (!r || !r.ok) { r = null; await new Promise(res => setTimeout(res, 800 * (a + 1))); }
      }
      host.queue.shift();
      const s = $('#trSent');
      if (s) {
        s.insertAdjacentHTML('beforeend', r ? `<p>${esc(r.en)}</p>` : `<p class="err">⚠️ not sent</p>`);
        trim(s); s.scrollTop = s.scrollHeight;
      }
      if (r) host.sent++;
      const st = $('#trState'); if (st && host.on) st.textContent = `🔴 شغّال — اتبعت ${host.sent} جملة`;
    }
    host.sending = false;
  }
})();
