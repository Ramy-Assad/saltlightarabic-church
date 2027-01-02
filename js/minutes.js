/* محضر الاجتماعات — صفحة خاصة لسكرتيرة الكنيسة
 * #/minutes/<المفتاح>   الجهاز بيسمع الاجتماع ويكتب الكلام نص ورا بعض (مصري/عراقي/سوري)
 * كل ~٣٠ ثانية صوت بيتبعت للسيرفر (Gemini) والنص بيرجع ويتضاف في آخر الصفحة.
 * النص بيتحفظ على الجهاز أول بأول، ونسخة احتياطية في Google Docs الكنيسة.
 */
(() => {
  const { pages, esc, store, toast, hubPost, $ } = window.SL;
  const WORKLET = `class Cap extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(4096); this.n = 0; }
  process(inputs) { const ch = inputs[0] && inputs[0][0]; if (ch) { for (let i = 0; i < ch.length; i++) { this.b[this.n++] = ch[i]; if (this.n === 4096) { this.port.postMessage(this.b.slice(0)); this.n = 0; } } } return true; }
}
registerProcessor('cap', Cap);`;

  const S = { key: '', on: false, paused: false, stream: null, ctx: null, node: null, src: null, rec: null, recParts: [],
    parts: [], len: 0, silent: 0, voiced: 0, q: [], busy: false, sent: 0, failed: 0, t0: 0, acc: 0, tick: null, wake: null, raf: 0 };
  const draft = () => store.get('mn_draft', null);
  const saveDraft = (o) => store.set('mn_draft', Object.assign(draft() || {}, o, { at: Date.now() }));

  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !S.wake) { S.wake = await navigator.wakeLock.request('screen'); S.wake.addEventListener('release', () => { S.wake = null; }); }
      if (!on && S.wake) { await S.wake.release(); S.wake = null; }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.on && !S.paused) keepAwake(true); });
  window.addEventListener('beforeunload', e => { if (S.on || S.q.length || S.going) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/minutes')) document.documentElement.classList.remove('mn-mode'); });

  pages.minutes = async (main, rest = []) => {
    document.documentElement.classList.add('mn-mode');
    if (rest[0]) { S.key = rest[0]; store.set('mn_key', rest[0]); history.replaceState(null, '', '#/minutes'); }
    else S.key = store.get('mn_key', '');
    if (!S.key) { main.innerHTML = `<section class="mn-page"><div class="mn-wrap"><h1>📝 محضر الاجتماع</h1><p class="mn-note">هذه الصفحة خاصة. افتحها من اللينك الذي أرسله لك مسؤول التطبيق.</p></div></section>`; return; }
    main.innerHTML = `<section class="mn-page"><div class="mn-wrap"><p class="mn-note">⏳ جارٍ التحقق…</p></div></section>`;
    const r = await hubPost({ action: 'mn_check', k: S.key }).catch(() => null);
    if (!r || !r.ok) {
      main.innerHTML = `<section class="mn-page"><div class="mn-wrap"><h1>📝 محضر الاجتماع</h1><p class="mn-note">${r && r.error === 'key' ? 'اللينك غير صحيح أو تم تغييره. اطلب اللينك الجديد من مسؤول التطبيق.' : 'لا يوجد اتصال بالإنترنت. حاول مرة أخرى.'}</p></div></section>`;
      if (r && r.error === 'key') store.set('mn_key', '');
      return;
    }
    render(main);
  };

  function today() { return new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }

  function render(main) {
    const d = draft();
    const title = d && d.title ? d.title : 'اجتماع مجلس الكنيسة — ' + today();
    main.innerHTML = `<section class="mn-page" dir="rtl"><div class="mn-wrap">
      <div class="mn-head">
        <h1>📝 محضر الاجتماع</h1>
        <input id="mnTitle" class="mn-title" value="${esc(title)}" aria-label="عنوان الاجتماع">
        <details class="mn-more"><summary>أسماء الحاضرين (اختياري)</summary>
          <textarea id="mnNames" rows="2" placeholder="مثلًا: القس …، الأخ …، الأخت … — تساعد في كتابة الأسماء صح">${esc((d && d.names) || '')}</textarea>
          <label class="mn-chk"><input type="checkbox" id="mnKeepAudio" ${store.get('mn_keep_audio', true) ? 'checked' : ''}> احتفظ بالتسجيل الصوتي على هذا الجهاز لتحميله في النهاية</label>
        </details>
      </div>
      <div class="mn-bar">
        <button id="mnGo" class="mn-go">🎙️ ابدأ التسجيل</button>
        <button id="mnPause" class="mn-btn" hidden>⏸ إيقاف مؤقت</button>
        <button id="mnEnd" class="mn-btn mn-end" hidden>■ إنهاء</button>
        <span class="mn-time" id="mnTime">00:00:00</span>
        <span class="mn-level"><i id="mnLevel"></i></span>
      </div>
      <p class="mn-state" id="mnState">اضغط «ابدأ التسجيل» وضع الجهاز في منتصف الطاولة. النص سيظهر هنا كل نصف دقيقة تقريبًا.</p>
      <textarea id="mnText" class="mn-text" placeholder="النص سيظهر هنا… يمكنك التعديل عليه في أي وقت، حتى أثناء التسجيل.">${esc((d && d.text) || '')}</textarea>
      <div class="mn-tools">
        <button class="mn-btn" id="mnCopy">📋 نسخ الكل</button>
        <button class="mn-btn" id="mnWord">⬇️ تحميل Word</button>
        <button class="mn-btn" id="mnTxt">⬇️ تحميل نص</button>
        <button class="mn-btn" id="mnAudio" hidden>🎧 تحميل التسجيل الصوتي</button>
        <button class="mn-btn mn-new" id="mnNew">🗒️ اجتماع جديد</button>
      </div>
      <p class="mn-note">🔒 الصوت لا يُحفظ على السيرفر. النص محفوظ على هذا الجهاز أول بأول، ونسخة احتياطية منه في Google Drive الخاص بالكنيسة. الكتابة تتم بالذكاء الاصطناعي وقد تحتوي على أخطاء، فراجعيها قبل اعتماد المحضر. يُفضَّل إبلاغ الحاضرين أن الاجتماع يُسجَّل.</p>
    </div></section>`;
    const ta = $('#mnText');
    ta.addEventListener('input', () => saveDraft({ text: ta.value }));
    $('#mnTitle').addEventListener('input', e => saveDraft({ title: e.target.value }));
    $('#mnNames').addEventListener('input', e => saveDraft({ names: e.target.value }));
    $('#mnKeepAudio').addEventListener('change', e => store.set('mn_keep_audio', e.target.checked));
    $('#mnGo').onclick = () => (S.on ? null : start());
    $('#mnPause').onclick = () => (S.paused ? resume() : pause());
    $('#mnEnd').onclick = end;
    $('#mnCopy').onclick = async () => { try { await navigator.clipboard.writeText(ta.value); toast('تم النسخ'); } catch (e) { ta.select(); document.execCommand('copy'); toast('تم النسخ'); } };
    $('#mnTxt').onclick = () => download(new Blob(['\ufeff' + fullText()], { type: 'text/plain;charset=utf-8' }), fileName('txt'));
    $('#mnWord').onclick = () => download(new Blob(['\ufeff' + wordHtml()], { type: 'application/msword' }), fileName('doc'));
    $('#mnAudio').onclick = () => { if (S.recParts.length) download(new Blob(S.recParts, { type: S.recParts[0].type || 'audio/webm' }), fileName(/mp4/.test(S.recParts[0].type) ? 'm4a' : 'webm')); };
    $('#mnNew').onclick = () => {
      if (S.on) return toast('أنهي التسجيل أولًا');
      if (ta.value.trim() && !confirm('سيتم مسح النص الحالي من الصفحة. هل حمّلتِ نسخة منه؟')) return;
      store.set('mn_draft', null); S.recParts = []; S.mid = ''; seqN = 0; nextShow = 0; ready.clear(); render(main);
    };
    S.mid = (d && d.mid) || '';
    if (S.recParts.length) $('#mnAudio').hidden = false;
  }

  const fullText = () => $('#mnTitle').value.trim() + '\n\n' + $('#mnText').value.trim() + '\n';
  const fileName = ext => ($('#mnTitle').value.trim() || 'محضر اجتماع').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80) + '.' + ext;
  function wordHtml() {
    const paras = $('#mnText').value.trim().split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('');
    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc($('#mnTitle').value)}</title>
<style>body{direction:rtl;font-family:'Arial';font-size:14pt;line-height:1.6}h1{font-size:18pt}p{margin:0 0 8pt}</style></head><body dir="rtl"><h1>${esc($('#mnTitle').value)}</h1>${paras}</body></html>`;
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  // ---------------------------------------------------------------- التسجيل
  async function start() {
    try {
      S.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    } catch (e) { toast('لا يوجد إذن للميكروفون — اسمحي له من علامة القفل بجانب عنوان الصفحة'); return; }
    S.ctx = new (window.AudioContext || window.webkitAudioContext)();
    try { await S.ctx.resume(); } catch (e) {}
    await S.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })));
    S.src = S.ctx.createMediaStreamSource(S.stream);
    S.node = new AudioWorkletNode(S.ctx, 'cap');
    S.src.connect(S.node);
    const mute = S.ctx.createGain(); mute.gain.value = 0; S.node.connect(mute).connect(S.ctx.destination);
    const an = S.ctx.createAnalyser(); an.fftSize = 512; S.src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    const loop = () => {
      an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128));
      const el = $('#mnLevel'); if (el) { el.style.width = Math.min(100, m / 1.1) + '%'; el.style.background = S.paused ? '#c9ccd3' : m > 100 ? '#e5484d' : m > 10 ? '#30a46c' : '#c9ccd3'; }
      S.raf = requestAnimationFrame(loop);
    };
    loop();
    const ratio = S.ctx.sampleRate / 16000;
    S.node.port.onmessage = e => {
      if (S.paused) return;
      const x = e.data, n = Math.floor(x.length / ratio), y = new Float32Array(n);
      let sum = 0;
      for (let i = 0; i < n; i++) { const p = i * ratio, k = Math.floor(p), f = p - k; const v = x[k] * (1 - f) + (x[k + 1] ?? x[k]) * f; y[i] = v; sum += v * v; }
      const rms = Math.sqrt(sum / Math.max(1, n)), ms = n / 16;
      S.parts.push(y); S.len += n;
      if (rms < 0.008) S.silent += ms; else { S.silent = 0; S.voiced += ms; }
      const sec = S.len / 16000;
      // نقطع عند أول سكتة بعد ٢٥ ثانية (بحد أقصى ٤٠ ثانية) علشان الجمل ما تتقطعش
      if ((sec >= 25 && S.silent >= 500) || sec >= 40) cut();
    };
    if ($('#mnKeepAudio').checked && window.MediaRecorder) {
      try {
        const mt = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
        S.rec = new MediaRecorder(S.stream, mt ? { mimeType: mt, audioBitsPerSecond: 48000 } : undefined);
        S.recParts = [];
        S.rec.ondataavailable = ev => { if (ev.data && ev.data.size) S.recParts.push(ev.data); };
        S.rec.start(60000);
      } catch (e) { S.rec = null; }
    }
    if (!S.mid) { S.mid = 'm' + Date.now().toString(36); saveDraft({ mid: S.mid, title: $('#mnTitle').value }); }
    S.on = true; S.paused = false; S.t0 = Date.now(); S.acc = 0;
    clearInterval(S.tick); S.tick = setInterval(showTime, 1000);
    keepAwake(true);
    $('#mnGo').hidden = true; $('#mnPause').hidden = false; $('#mnEnd').hidden = false;
    $('#mnPause').textContent = '⏸ إيقاف مؤقت';
    state();
  }

  function elapsed() { return S.acc + (S.on && !S.paused ? Date.now() - S.t0 : 0); }
  function showTime() {
    const s = Math.floor(elapsed() / 1000), p = n => String(n).padStart(2, '0');
    const el = $('#mnTime'); if (el) el.textContent = `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
  }
  function state(extra) {
    const el = $('#mnState'); if (!el) return;
    const waiting = S.q.length + (S.going || 0);
    el.textContent = (S.paused ? '⏸ متوقف مؤقتًا' : S.on ? '🔴 جارٍ التسجيل والكتابة' : '✅ انتهى التسجيل')
      + (waiting ? ` · ${waiting} جزء في الانتظار` : '') + (extra ? ' · ' + extra : '');
  }

  function pause() {
    S.paused = true; S.acc += Date.now() - S.t0; cut();
    try { S.rec && S.rec.state === 'recording' && S.rec.pause(); } catch (e) {}
    $('#mnPause').textContent = '▶ استئناف'; keepAwake(false); state();
  }
  function resume() {
    S.paused = false; S.t0 = Date.now();
    try { S.rec && S.rec.state === 'paused' && S.rec.resume(); } catch (e) {}
    $('#mnPause').textContent = '⏸ إيقاف مؤقت'; keepAwake(true); state();
  }
  function end() {
    if (!confirm('إنهاء التسجيل؟')) return;
    if (!S.paused) S.acc += Date.now() - S.t0;
    cut();
    S.on = false; S.paused = false;
    clearInterval(S.tick); cancelAnimationFrame(S.raf); showTime();
    try { S.src.disconnect(); S.node.disconnect(); S.node.port.onmessage = null; } catch (e) {}
    const done = () => { try { S.stream.getTracks().forEach(t => t.stop()); } catch (e) {} try { S.ctx.close(); } catch (e) {} };
    if (S.rec && S.rec.state !== 'inactive') { S.rec.onstop = () => { done(); const b = $('#mnAudio'); if (b && S.recParts.length) b.hidden = false; }; S.rec.stop(); } else done();
    keepAwake(false);
    $('#mnGo').hidden = false; $('#mnGo').textContent = '🎙️ تسجيل جزء جديد'; $('#mnPause').hidden = true; $('#mnEnd').hidden = true;
    state(S.q.length || S.going ? 'سيكتمل النص خلال دقيقة' : 'حمّلي نسخة Word أو انسخي النص');
  }

  function cut() {
    const parts = S.parts, len = S.len, voiced = S.voiced;
    S.parts = []; S.len = 0; S.voiced = 0; S.silent = 0;
    if (voiced < 1500 || !len) return; // سكوت
    const a = new Float32Array(len); let o = 0; for (const p of parts) { a.set(p, o); o += p.length; }
    S.q.push({ audio: wav(a), tries: 0 });
    state(); send();
  }

  function wav(samples) {
    const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(samples[i]));
    const g = peak > 0.001 ? Math.min(8, 0.9 / peak) : 1;
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * g)) * 32767, true);
    const bytes = new Uint8Array(buf); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  // جزءين في نفس الوقت (Gemini أحيانًا بيتأخر)، بس النص بيتضاف بالترتيب؛ لو فشل جزء بيتعاد (مفيش جزء بيضيع)
  let seqN = 0, nextShow = 0;
  const ready = new Map();
  function send() {
    while (S.q.length && inflight() < 2) {
      const item = S.q.shift();
      if (item.seq == null) item.seq = seqN++;
      item.going = true; S.going = (S.going || 0) + 1;
      sendOne(item);
    }
    state();
  }
  const inflight = () => S.going || 0;
  async function sendOne(item) {
    const ta = $('#mnText');
    const r = await hubPost({ action: 'mn_audio', k: S.key, mid: S.mid, title: $('#mnTitle') ? $('#mnTitle').value : '',
      names: $('#mnNames') ? $('#mnNames').value : '', prev: ta ? ta.value.slice(-500) : '', audio: item.audio }).catch(() => null);
    S.going--;
    if (r && r.ok) {
      S.sent++;
      ready.set(item.seq, r.text || '');
      while (ready.has(nextShow)) { const t = ready.get(nextShow); ready.delete(nextShow); nextShow++; const el = $('#mnText'); if (t && el) append(el, t); }
      send();
      return;
    }
    item.tries = (item.tries || 0) + 1;
    const e = r && r.error;
    if (e === 'key') { toast('اللينك لم يعد يعمل'); state('⚠️ اللينك لم يعد يعمل — اطلبي اللينك الجديد'); return; }
    if (e === 'nokey') { state('⚠️ مفتاح Gemini غير موجود على السيرفر'); return; }
    state(e === 'quota' ? '⚠️ تم الوصول للحد المجاني مؤقتًا — سيُعاد المحاولة تلقائيًا' : '⚠️ مشكلة في الاتصال — سيُعاد المحاولة تلقائيًا');
    await new Promise(res => setTimeout(res, Math.min(60000, 4000 * item.tries)));
    S.q.unshift(item); send();
  }

  function append(ta, text) {
    const atEnd = ta.scrollHeight - ta.scrollTop - ta.clientHeight < 40;
    const s = ta.selectionStart, e = ta.selectionEnd, focused = document.activeElement === ta;
    const sep = ta.value && !/\n$/.test(ta.value) ? '\n' : '';
    ta.value += sep + text.trim() + '\n';
    if (focused) { ta.selectionStart = s; ta.selectionEnd = e; }
    if (atEnd) ta.scrollTop = ta.scrollHeight;
    saveDraft({ text: ta.value });
  }
})();
