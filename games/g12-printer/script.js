/* תעלומת המדפסת · The Printer Mystery — game engine (vanilla JS). Built on the engine of "תעלומה בטיסה 207". */
(function () {
  "use strict";
  var D = window.GAME_DATA;
  var WORDS = D.words;
  var BY = {};
  WORDS.forEach(function (w) { BY[w.id] = w; });
  var IMG = {}; (window.IMAGES || []).forEach(function (k) { IMG[k] = 1; });
  var KEY = "printer2050-v1";
  var CH_HOURS = [12, 10, 8, 6, 4, 2];
  var LIVES = 4;
  var app = document.getElementById("app");

  /* ---------- storage ---------- */
  function blankStore() { return { chapters: {}, weak: {}, name: "", cls: "", sid: "", sentences: [], slow: false, sound: true, finished: false }; }
  var store = (function () {
    try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && typeof s === "object") { var b = blankStore(); for (var k in b) if (!(k in s)) s[k] = b[k]; return s; } } catch (e) {}
    return blankStore();
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function disp(id) { var w = BY[id]; return w ? w.en : id; }
  function h(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function sceneHTML(key, alt, icon) {
    if (IMG[key]) return '<figure class="scene"><img src="img/' + key + '.webp?v=1" alt="' + esc(alt) + '" width="1280" height="720" decoding="async"></figure>';
    return '<figure class="scene ph" role="img" aria-label="' + esc(alt) + '"><div class="ph-in"><span class="ph-ic" aria-hidden="true">' + (icon || "") + '</span><span class="ph-glow" aria-hidden="true"></span></div></figure>';
  }
  function chWords(n) { return WORDS.filter(function (w) { return w.ch === n; }); }
  function chunk(list, max) { var n = Math.ceil(list.length / max), size = Math.ceil(list.length / n), out = []; for (var i = 0; i < list.length; i += size) out.push(list.slice(i, i + size)); return out; }
  var PRAISE = ["Excellent! ", "Spot on! ", "Well done! ", "Perfect! ", "Exactly! ", "Great job! ", "Brilliant! ", "כל הכבוד! "];
  function praise() { return PRAISE[Math.floor(Math.random() * PRAISE.length)]; }
  var toastTimer;
  function toast(msg) { var t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2600); }
  function scrollTop() { try { window.scrollTo({ top: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); } }
  function norm(s) { return String(s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.!?,"“”:;]/g, "").replace(/\s+/g, " ").trim(); }
  function lev(a, b) { var m = a.length, n = b.length, d = [], i, j; for (i = 0; i <= m; i++) { d[i] = [i]; } for (j = 0; j <= n; j++) d[0][j] = j; for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- teacher dashboard log ---------- */
  var QK = "printer2050-queue";
  function queue() { try { return JSON.parse(localStorage.getItem(QK)) || []; } catch (e) { return []; } }
  function setQueue(q) { try { localStorage.setItem(QK, JSON.stringify(q.slice(-400))); } catch (e) {} }
  function doneCount() { var c = 0; for (var i = 1; i <= 6; i++) if (store.chapters[i] && store.chapters[i].done) c++; return c; }
  function totalScore() { var t = 0; for (var k in store.chapters) t += store.chapters[k].best || 0; return t + (run && run.active ? run.score : 0); }
  function send(type, data) {
    if (!store.sid) return;
    var ev = { type: type, sid: store.sid, name: store.name, cls: store.cls, score: totalScore(), stage: doneCount(), t: Date.now(), ua: navigator.userAgent.slice(0, 120) };
    for (var k in data) ev[k] = data[k];
    var q = queue(); q.push(ev); setQueue(q); flush();
  }
  var flushing = false, flushStarted = 0;
  function flush() {
    if (!window.fetch) return;
    if (flushing && Date.now() - flushStarted < 20000) return;
    var q = queue(); if (!q.length) { flushing = false; return; }
    flushing = true; flushStarted = Date.now();
    var batch = q.slice(0, 20), ctrl = null, timer = null;
    try { ctrl = new AbortController(); timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 12000); } catch (e) {}
    var opt = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ events: batch }) };
    if (ctrl) opt.signal = ctrl.signal;
    fetch("api/log", opt)
      .then(function (r) {
        // sent, or refused as malformed (4xx): either way this batch leaves the queue so it can't block the rest
        if (r.ok || (r.status >= 400 && r.status < 500)) setQueue(queue().slice(batch.length));
        return r.ok || (r.status >= 400 && r.status < 500);
      })
      .catch(function () { return false; })
      .then(function (moved) { if (timer) clearTimeout(timer); flushing = false; if (moved && queue().length) setTimeout(flush, 50); });
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flush(); });
  setInterval(flush, 15000);
  window.addEventListener("online", flush);
  function logAnswer(it, ok, given, extra) {
    var w = it.w ? BY[it.w] : null;
    var ev = { room: run ? run.n : 0, word: w ? w.en : (it.word || ""), qtype: it.qtype || it.kind, prompt: (it.prompt || "").slice(0, 200), given: String(given == null ? "" : given).slice(0, 80), correctAnswer: String(it.correct || (w ? w.en : "")).slice(0, 80), ok: !!ok, tries: it.tries || 0 };
    if (extra) for (var k in extra) ev[k] = extra[k];
    send("answer", ev);
  }

  /* ---------- speech ---------- */
  var hasTTS = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  var voice = null;
  function pickVoice() {
    if (!hasTTS) return;
    var vs = window.speechSynthesis.getVoices() || [];
    var us = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); });
    var pref = us.filter(function (v) { return /Samantha|Google US|Aria|Jenny|Natural|Ava|Allison|Microsoft Zira/i.test(v.name); });
    voice = pref[0] || us[0] || vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null;
  }
  if (hasTTS) { pickVoice(); try { window.speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {} }
  /* Pre-recorded human-voice clips (audio/<name>.mp3, mapped in data.js); speechSynthesis is only the fallback. */
  var AUD = D.audio || {};
  var player = null, seqToken = 0;
  function stopAudio() {
    seqToken++;
    if (player) try { player.pause(); } catch (e) {}
    if (readPlayer) try { readPlayer.pause(); } catch (e) {}
    if (hasTTS) try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  function ttsSpeak(clean, rate) {
    if (!hasTTS) return;
    try {
      var ss = window.speechSynthesis;
      if (ss.speaking || ss.pending) ss.cancel();
      var u = new SpeechSynthesisUtterance(clean);
      u.lang = "en-US"; if (voice) u.voice = voice;
      u.rate = rate || (store.slow ? 0.65 : 0.9); u.pitch = 1;
      ss.speak(u);
      if (ss.paused) ss.resume();
    } catch (e) {}
  }
  function clipFor(text) { return AUD[String(text).replace(/\s+/g, " ").trim()]; }
  function playClip(clip, fallbackText) {
    try {
      stopAudio();
      if (!player) { player = new Audio(); player.preload = "auto"; }
      player.src = "audio/" + clip + ".mp3";
      player.playbackRate = store.slow ? 0.8 : 1;
      try { player.preservesPitch = true; } catch (e) {}
      var p = player.play();
      if (p && p.catch) p.catch(function (err) { if (err && (err.name === "NotAllowedError" || err.name === "AbortError")) return; ttsSpeak(fallbackText); });
      return true;
    } catch (e) { return false; }
  }
  function speak(text, rate, explicit) {
    if (store.sound === false && !explicit) return;
    var clean = String(text).replace(/_{2,}/g, " blank ").replace(/\s+/g, " ").trim();
    var clip = clipFor(clean);
    if (clip && typeof Audio !== "undefined" && playClip(clip, clean)) return;
    ttsSpeak(clean, rate);
  }
  function sayWord(id, explicit) { var w = BY[id]; if (w) speak(w.en, null, explicit); }
  function saySentence(id, explicit) { var w = BY[id]; if (w) speak(w.full, null, explicit); }

  /* ---------- rich story text ---------- */
  function chipHTML(inner) {
    return inner.replace(/\[\[(\w+)(?:\|([^\]]+))?\]\]/g, function (m, id, txt) {
      var label = txt || esc(disp(id));
      return '<button type="button" class="chip" data-w="' + id + '" aria-label="' + label + " – " + esc(BY[id] ? BY[id].he : "") + '">' + label + "</button>";
    });
  }
  function rich(s) {
    return s.split(/(<<[\s\S]*?>>)/).map(function (part) {
      if (part.indexOf("<<") === 0) {
        var inner = part.slice(2, -2);
        var plain = inner.replace(/\[\[(\w+)(?:\|([^\]]+))?\]\]/g, function (m, id, txt) { return txt || disp(id); });
        return '<span class="eline" dir="ltr" lang="en" role="button" tabindex="0" data-say="' + esc(plain) + '">' + chipHTML(esc(inner)) + "</span>";
      }
      return chipHTML(esc(part));
    }).join("");
  }
  var popEl = null, popTimer;
  function showPop(target, text) {
    if (!popEl) { popEl = document.createElement("div"); popEl.className = "pop"; popEl.setAttribute("role", "status"); document.body.appendChild(popEl); }
    popEl.textContent = text; popEl.style.display = "block";
    var r = target.getBoundingClientRect();
    var pw = popEl.offsetWidth;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
    popEl.style.left = left + "px"; popEl.style.top = Math.max(8, r.top - popEl.offsetHeight - 8) + "px";
    clearTimeout(popTimer); popTimer = setTimeout(function () { popEl.style.display = "none"; }, 2400);
  }
  document.addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (chip) { e.stopPropagation(); var id = chip.getAttribute("data-w"), w = BY[id]; var lbl = chip.textContent; if (clipFor(lbl)) speak(lbl, null, true); else sayWord(id, true); if (w) { var nx = chip.nextElementSibling; if (nx && nx.classList.contains("gl")) nx.remove(); else { var g = document.createElement("span"); g.className = "gl"; g.setAttribute("dir", "rtl"); g.setAttribute("role", "status"); g.textContent = w.he; chip.insertAdjacentElement("afterend", g); } } return; }
    var say = e.target.closest("[data-say]");
    if (say) { speak(say.getAttribute("data-say"), null, true); return; }
    var sw = e.target.closest("[data-sayw]");
    if (sw) { sayWord(sw.getAttribute("data-sayw"), true); return; }
    var ss = e.target.closest("[data-says]");
    if (ss) { saySentence(ss.getAttribute("data-says"), true); }
  });
  document.addEventListener("error", function (e) { var t = e.target; if (t && t.tagName === "IMG" && t.closest && t.closest(".scene")) t.closest(".scene").remove(); }, true);
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("eline")) { e.preventDefault(); speak(e.target.getAttribute("data-say"), null, true); }
  });

  /* ---------- top bar ---------- */
  var fb = { bar: document.getElementById("flightbar"), title: document.getElementById("fbTitle"), time: document.getElementById("fbTime"), fill: document.getElementById("fbFill"), plane: document.getElementById("fbPlane") };
  var scoreBox = document.getElementById("scoreBox"), scoreNum = document.getElementById("scoreNum");
  function setFlight(n, frac, title) {
    fb.bar.hidden = false;
    frac = Math.min(1, Math.max(0, frac));
    if (run && run.reviewMode) { fb.title.textContent = run.flightTitle; fb.time.textContent = ""; fb.fill.style.width = Math.round(frac * 100) + "%"; fb.plane.style.right = Math.round(frac * 100) + "%"; return; }
    var start = CH_HOURS[n - 1] * 60, remain = Math.max(0, Math.round(start - 120 * frac));
    var hh = Math.floor(remain / 60), mm = remain % 60;
    fb.title.textContent = title || "";
    fb.time.textContent = remain === 0 ? "הפסגה מתחילה!" : "" + hh + ":" + (mm < 10 ? "0" : "") + mm + " לפסגה";
    var pct = ((720 - remain) / 720) * 100;
    fb.fill.style.width = pct + "%"; fb.plane.style.right = pct + "%";
  }
  function hideBar() { fb.bar.hidden = true; scoreBox.hidden = true; }
  function setScore(v) { scoreBox.hidden = false; scoreNum.textContent = v; }
  document.getElementById("homeBtn").addEventListener("click", function () {
    if (run && run.active && !confirm("Leave this chapter? Your progress in it will not be saved.\nלצאת מהפרק? ההתקדמות בפרק לא תישמר.")) return;
    go("#/");
  });
  var sndBtn = document.getElementById("sndBtn");
  function paintSnd() {
    var on = store.sound !== false;
    sndBtn.innerHTML = on ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>';
    sndBtn.setAttribute("aria-pressed", on ? "true" : "false");
    sndBtn.setAttribute("aria-label", on ? "הקראה אוטומטית פועלת. הקישו כדי לכבות" : "הקראה אוטומטית כבויה. הקישו כדי להפעיל");
    sndBtn.title = on ? "הקראה פועלת" : "הקראה כבויה";
  }
  paintSnd();
  sndBtn.addEventListener("click", function () {
    store.sound = store.sound === false; save(); paintSnd();
    if (store.sound === false) { stopAudio(); toast("ההקראה האוטומטית כבויה. אפשר עדיין להקיש על כפתור ההשמעה כדי לשמוע"); }
    else toast("ההקראה פועלת");
  });
  var fsBtn = document.getElementById("fsBtn");
  if (!document.documentElement.requestFullscreen) fsBtn.hidden = true;
  fsBtn.addEventListener("click", function () {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {});
  });

  /* ---------- routing ---------- */
  var run = null;
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  window.addEventListener("hashchange", route);
  function route() {
    var hs = location.hash || "#/";
    if (run && run.active && !/^#\/ch\//.test(hs)) run.active = false;
    stopAudio();
    var m;
    if ((m = hs.match(/^#\/ch\/(\d)$/))) return startChapter(+m[1]);
    if (hs === "#/map") return viewMap();
    if (hs === "#/words") return viewWords();
    if (hs === "#/teacher") return viewTeacher();
    if (hs === "#/cert") return viewCert();
    if (hs === "#/review") return startReview();
    return viewHome();
  }
  function render(html) { if (popEl) popEl.style.display = "none"; app.innerHTML = ""; var node = typeof html === "string" ? h(html) : html; app.appendChild(node); scrollTop(); return node; }


  /* ---------- story paragraphs (English, tap to hear; tap a yellow word for its sound + Hebrew) ---------- */
  function plainOf(p) { return p.replace(/\[\[(\w+)(?:\|([^\]]+))?\]\]/g, function (m, id, txt) { return txt || disp(id); }).replace(/\s+/g, " ").trim(); }
  function para(p) {
    var t = plainOf(p);
    return '<p class="pline" dir="ltr" lang="en">' + (clipFor(t) ? '<button type="button" class="speak xs" data-say="' + esc(t) + '" aria-label="Listen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></button> ' : "") + chipHTML(esc(p)) + "</p>";
  }
  function playAll(list, btn) {
    stopAudio();
    var my = seqToken, i = 0;
    if (btn) btn.textContent = "Stop";
    function nextClip() {
      if (my !== seqToken) return;
      if (i >= list.length) { if (btn) btn.textContent = "Listen to the whole chapter"; return; }
      var t = plainOf(list[i++]), c = clipFor(t);
      if (!c) return nextClip();
      if (!player) { player = new Audio(); }
      player.src = "audio/" + c + ".mp3"; player.playbackRate = store.slow ? 0.85 : 1;
      player.onended = function () { if (my === seqToken) setTimeout(nextClip, 350); };
      var pr = player.play(); if (pr && pr.catch) pr.catch(function () { if (btn) btn.textContent = "Listen to the whole chapter"; });
    }
    nextClip();
  }
  function lvl() { return run && run.n && !run.reviewMode ? run.n : 3; }
  function storyBlock(list, sum, heList) {
    return '<div class="story en-story">' + list.map(function (p, i) { return para(p) + (heList && heList[i] ? '<details class="ptr"><summary>תרגום לעברית</summary><p>' + esc(heList[i]) + "</p></details>" : ""); }).join("") + "</div>" +
      (sum ? '<details class="hesum"><summary>תקציר בעברית</summary><p>' + esc(sum) + "</p></details>" : "");
  }
  function bindListenAll(node, list) {
    var b = $(".listenall", node); if (!b) return;
    b.onclick = function () { if (/Stop/.test(b.textContent)) { stopAudio(); b.textContent = "Listen to the whole chapter"; } else playAll(list, b); };
  }
  function enHead(en, he) { return '<span dir="ltr" lang="en">' + esc(en) + "</span>" + (he ? '<span class="he-sub">' + esc(he) + "</span>" : ""); }

  /* ---------- home ---------- */
  function nextChapter() { for (var i = 1; i <= 6; i++) if (!(store.chapters[i] && store.chapters[i].done)) return i; return 0; }
  function weakList() { return Object.keys(store.weak).filter(function (k) { return store.weak[k] > 0 && BY[k]; }); }
  function viewHome() {
    hideBar();
    var nx = nextChapter(), anyDone = Object.keys(store.chapters).length > 0, weak = weakList();
    var main = nx === 1 && !anyDone ? "Start the investigation · מתחילים" : nx ? "Continue: Chapter " + nx + " · ממשיכים" : "Case closed! Play again · לשחק שוב";
    var node = render(
      '<section>' +
      '<div class="hero"><span class="kicker">My Printer Is Cooking Dinner · כיתה י״ב · 4 יח״ל</span>' +
      
      "<h1>תעלומת המדפסת</h1><div class=\"sub en\" lang=\"en\">The Printer Mystery · 2050</div></div>" +
      sceneHTML("cast", "Tamar, Dr. Naomi Gold, Chef Dana, the AI chef MIXA and director Victor Crane in front of a giant food printer", "") +
      '<div class="card dark"><div dir="ltr" lang="en" class="en-intro"><p>The year is 2050. On the night before the World Food Summit, Tamar\'s food printer cooks dinner <b>by itself</b> and writes two words on the plate in red sauce: <b>DON\'T EAT.</b> Minutes later, every printer on Earth starts printing spoiled food, and everyone blames MIXA, the artificial intelligence that runs them.</p>' +
      "<p><b>But is it really MIXA?</b> You have 12 hours until the summit opens. In every chapter you learn new words, collect clues and get closer to the truth. </p></div>" +
      '<p class="he-line">שנת 2050: מישהו חיבל במדפסות המזון. יש לכן 12 שעות לגלות מי, לפני שהפסגה נפתחת.</p></div>' +
      (store.name ? '<p class="hello">שלום <b>' + esc(store.name) + "</b>" + (store.cls ? " · " + esc(store.cls) : "") + ' <button class="linkbtn" id="bName" type="button">לא את? שינוי שם</button></p>' : "") +
      '<div class="menu">' +
      '<button class="btn primary" id="bStart" type="button">' + main + "</button>" +
      '<button class="btn" id="bMap" type="button">All chapters · כל הפרקים</button>' +
      (weak.length ? '<button class="btn" id="bReview" type="button">Review hard words · חזרה (' + weak.length + ")</button>" : "") +
      '<button class="btn" id="bWords" type="button">Word list · רשימת המילים</button>' +
      (anyDone ? '<button class="btn" id="bCert" type="button">My certificate · התעודה שלי</button>' : "") +
      '<button class="btn ghost" id="bTeacher" type="button">למורה</button>' +
      "</div></section>");
    $("#bStart", node).onclick = function () { go("#/ch/" + (nx || 1)); };
    $("#bMap", node).onclick = function () { go("#/map"); };
    $("#bWords", node).onclick = function () { go("#/words"); };
    $("#bTeacher", node).onclick = function () { go("#/teacher"); };
    if ($("#bReview", node)) $("#bReview", node).onclick = function () { go("#/review"); };
    if ($("#bCert", node)) $("#bCert", node).onclick = function () { go("#/cert"); };
    if ($("#bName", node)) $("#bName", node).onclick = function () { askName(function () { viewHome(); }, true); };
  }

  /* ---------- name + class (for the teacher's dashboard) ---------- */
  function askName(then, forceNew) {
    hideBar();
    var node = render('<section><div class="stagehead en-head"><div class="k en" lang="en">AGENT ID</div><h2>' + enHead("Your agent card", "תעודת סוכנת: שם וכיתה, כדי שהמורה תראה את ההתקדמות") + "</h2></div>" +
      '<form class="card" id="nf"><label for="nm"><b>Full name · שם מלא</b></label><input type="text" id="nm" maxlength="40" required autocomplete="name" value="' + esc(forceNew ? "" : store.name) + '" placeholder="שם פרטי ושם משפחה">' +
      '<label for="cl" style="display:block;margin-top:.8rem"><b>Class · כיתה</b></label><input type="text" id="cl" maxlength="12" required value="' + esc(forceNew ? "" : store.cls) + '" placeholder="למשל: יב 2">' +
      '<p class="muted" id="nerr" role="alert"></p>' +
      '<div class="row end"><button class="btn primary" type="submit">Let\'s go · יוצאות לדרך ←</button></div></form></section>');
    $("#nf", node).onsubmit = function (e) {
      e.preventDefault();
      var nm = $("#nm", node).value.trim().replace(/\s+/g, " "), cl = $("#cl", node).value.trim();
      if (nm.length < 2 || !cl) { $("#nerr", node).textContent = "Please fill in your name and class · צריך למלא שם וכיתה "; return; }
      if (forceNew || nm !== store.name) { var keep = { slow: store.slow, sound: store.sound }; if (forceNew) { store = blankStore(); store.slow = keep.slow; store.sound = keep.sound; } store.sid = uid(); }
      store.name = nm; store.cls = cl; if (!store.sid) store.sid = uid(); save();
      send("start", {});
      then();
    };
    setTimeout(function () { try { $("#nm", node).focus(); } catch (e) {} }, 50);
  }

  /* ---------- map ---------- */
  function starsFor(c) { if (!c || !c.max) return 0; var p = c.best / c.max; return p >= 0.9 ? 3 : p >= 0.7 ? 2 : 1; }
  function viewMap() {
    hideBar();
    var nx = nextChapter();
    var cards = D.chapters.map(function (c) {
      var st = store.chapters[c.n], done = st && st.done;
      var s = starsFor(st);
      return '<button type="button" class="chcard' + (done ? " done" : "") + (c.n === nx ? " next" : "") + '" data-ch="' + c.n + '">' +
        (done ? '<span class="badge">✔ Done</span>' : "") +
        '<span class="ic" aria-hidden="true">' + c.icon + '</span><span><span class="t" dir="ltr" lang="en">Chapter ' + c.n + ": " + esc(c.title) + "</span><br>" +
        '<span class="s">' + esc(c.he) + "</span> · <span class=\"s\">" + chWords(c.n).length + " מילים</span><br><span class=\"s lvl\" dir=\"ltr\" lang=\"en\">" + esc(c.level) + "</span>" +
        (done ? '<br><span class="stars" aria-label="' + s + ' stars">' + "★★★".slice(0, s) + "☆☆☆".slice(0, 3 - s) + "</span>" : c.n === nx ? '<br><span class="s">Next in the story</span>' : "") +
        "</span></button>";
    }).join("");
    var clues = D.chapters.filter(function (c) { return c.clue && store.chapters[c.n] && store.chapters[c.n].done; }).map(function (c) { return '<li dir="ltr" lang="en">' + esc(c.clue) + "</li>"; }).join("");
    var node = render('<section><div class="stagehead en-head"><div class="k en" lang="en">MAP · CASE 2050</div><h2>' + enHead("Choose a chapter", "כל פרק הוא שיעור של כ־15 דקות. הכי מותח לשחק לפי הסדר!") + "</h2></div>" +
      '<div class="chgrid">' + cards + "</div>" +
      '<div class="card dark" style="margin-top:1rem"><h3><span dir="ltr" lang="en">Case file</span> · תיק החקירה</h3>' + (clues ? '<ul class="casefile">' + clues + "</ul>" : '<p class="muted" style="color:rgba(255,255,255,.75)" dir="ltr" lang="en">No clues yet. Finish a chapter to collect your first clue!</p>') + "</div></section>");
    $all(".chcard", node).forEach(function (b) { b.onclick = function () { go("#/ch/" + b.getAttribute("data-ch")); }; });
  }

  /* ---------- chapter run ---------- */
  var STAGES = {
    story: ["STORY", "The story", "הסיפור"], learn: ["LEARN", "New words for the investigation", "מילים חדשות"],
    match: ["MATCH · HEBREW", "Match each word to its Hebrew meaning", "התאמה: מילה ופירוש בעברית"],
    matchdef: ["MATCH · DEFINITIONS", "Match each word to its English definition", "התאמה: מילה והגדרה באנגלית"],
    mc: ["MEANING IN CONTEXT", "What does the word mean here?", "רב־ברירה: משמעות בהקשר"], fill: ["COMPLETE THE TEXT", "Complete the case notes", "השלמת משפטים"],
    listen: ["LISTEN & SPELL", "Listen, choose and write", "האזנה וכתיב"], cliff: ["TO BE CONTINUED", "End of the chapter", "סוף הפרק"],
    deduce: ["SOLVE", "Who replaced the bio-ink?", "מי החליף את הדיו?"], reading: ["READ & LISTEN", "MIXA's secret letter", "קריאה והאזנה + שאלות הבנה"],
    report: ["THE REPORT", "Tamar's report to the summit", "הדוח לפסגה: מילים מכל הפרקים"], write: ["WRITE", "Your own sentences", "כותבים משפטים משלכן"], ending: ["THE END", "Case closed", "התעלומה נפתרה"]
  };
  function startChapter(n) {
    if (n < 1 || n > 6) return go("#/map");
    if (!store.name || !store.sid) return askName(function () { startChapter(n); });
    var steps = ["story", "learn", "match", "matchdef", "mc", "fill"];
    if (n === 6) steps = steps.concat(["deduce", "reading", "report", "write", "ending"]); else steps = steps.concat(["listen", "cliff"]);
    run = { n: n, ch: D.chapters[n - 1], steps: steps, i: 0, score: 0, max: 0, active: true, first: 0, total: 0, missed: {}, okCount: 0, answered: 0 };
    setScore(0);
    send("chapter_start", { room: n });
    nextStep(0);
  }
  function stepFrac(sub) { return (run.i + (sub || 0)) / run.steps.length; }
  function barTitle() { return run.flightTitle || ("Ch. " + run.n + ": " + run.ch.title); }
  function nextStep(i) {
    if (!run || !run.active) return;
    run.i = i;
    if (i >= run.steps.length) return;
    var key = run.steps[i];
    run.flightTitle = null;
    setFlight(run.n, stepFrac(0), barTitle());
    var fn = { story: stStory, learn: stLearn, match: stMatch, matchdef: stMatchDef, mc: stMC, fill: stFill, listen: stListen, cliff: stCliff, deduce: stDeduce, reading: stReading, report: stReport, write: stWrite, ending: stEnding }[key];
    fn(function () { nextStep(i + 1); });
  }
  function stageHead(key, extra, heExtra) {
    var s = STAGES[key];
    var dots = run.steps.map(function (k, j) { return "<i" + (j <= run.i ? ' class="on"' : "") + "></i>"; }).join("");
    return '<div class="stagehead en-head"><div class="k en" lang="en">' + s[0] + "</div><h2>" + enHead(s[1], s[2]) + "</h2>" + (extra ? '<p dir="ltr" lang="en" class="instr">' + extra + "</p>" : "") + (heExtra && lvl() < 5 ? '<p class="he-instr">' + heExtra + "</p>" : "") + '<div class="progress" aria-hidden="true">' + dots + "</div></div>";
  }
  function addScore(pts, maxPts, firstTry) {
    run.score += pts; run.max += maxPts; run.total++; if (firstTry) run.first++;
    setScore(run.score);
  }
  function markWeak(id) { if (!id || !BY[id]) return; store.weak[id] = (store.weak[id] || 0) + 1; save(); if (run) run.missed[id] = 1; }

  function stStory(next) {
    var c = run.ch;
    var node = render("<section>" + stageHead("story") +
      '<article class="card"><div class="chapterhead"><span class="big" aria-hidden="true">' + c.icon + '</span><div><span class="tag en" lang="en">Chapter ' + c.n + ' of 6</span><h2 style="margin:.2rem 0 0" dir="ltr" lang="en">' + esc(c.title) + '</h2><span class="muted">' + esc(c.he) + '</span><div class="lvl" dir="ltr" lang="en">' + esc(c.level) + '</div><div class="lvl he">' + esc(c.levelHe) + "</div></div></div>" +
      sceneHTML("ch" + c.n, c.alt || "", c.icon) +
      '<div class="row" style="margin:.2rem 0 .4rem"><button class="btn blue small listenall" type="button">Listen to the whole chapter</button></div>' +
      storyBlock(c.intro, c.sum, c.introHe) +
      '<p class="hinttext" dir="ltr" lang="en">Tap a <b>highlighted word</b> to hear it and see its meaning. plays a paragraph.</p><p class="hinttext">לוחצים על מילה מסומנת כדי לשמוע אותה ולראות את הפירוש.</p></article>' +
      '<div class="row end"><button class="btn primary" id="go" type="button">' + (c.n === 1 ? "Start investigating" : "Continue the investigation") + " ←</button></div></section>");
    bindListenAll(node, c.intro);
    $("#go", node).onclick = next;
  }

  function stLearn(next) {
    var list = shuffle(chWords(run.n)), i = 0;
    var node = render("<section>" + stageHead("learn", "Read, listen and understand. " + list.length + " words in this chapter.") + '<div class="card learn" id="lc"></div>' +
      '<div class="row between"><button class="btn small" id="prev" type="button">→ Back</button><button class="btn primary" id="nxt" type="button">Next ←</button></div></section>');
    function show() {
      var w = list[i];
      $("#lc", node).innerHTML = '<div class="emo" aria-hidden="true">' + w.emoji + "</div>" +
        '<div class="row" style="justify-content:center"><div class="word en" lang="en">' + esc(w.en) + '</div><button class="speak" type="button" data-sayw="' + w.id + '" aria-label="Listen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></button></div>' +
        (w.pos ? '<div><span class="tag en" lang="en">' + esc(w.pos) + "</span></div>" : "") +
        '<div class="def en" lang="en">' + esc(w.df) + "</div>" +
        '<div class="he">' + esc(w.he) + "</div>" +
        '<div class="ex"><span class="en" lang="en">' + esc(w.full) + ' <button class="speak sm" type="button" data-says="' + w.id + '" aria-label="Listen to the sentence"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></button></span></div>' +
        '<div class="dots" aria-hidden="true">' + list.map(function (x, j) { return "<i" + (j === i ? ' class="on"' : "") + "></i>"; }).join("") + "</div>" +
        '<div class="counter">' + (i + 1) + " / " + list.length + "</div>";
      $("#prev", node).disabled = i === 0;
      $("#nxt", node).textContent = i === list.length - 1 ? "Done, let's practise! ←" : "Next ←";
      sayWord(w.id);
      setFlight(run.n, stepFrac((i + 1) / list.length * 0.9), barTitle());
    }
    $("#prev", node).onclick = function () { if (i > 0) { i--; show(); } };
    $("#nxt", node).onclick = function () { if (i < list.length - 1) { i++; show(); } else next(); };
    show();
  }
  /* matching boards: kind "he" (Hebrew meaning) or "def" (English definition) */
  function matchBoards(key, kind, max, extra, next, heExtra) {
    var boards = chunk(shuffle(chWords(run.n)), max), b = 0, total = chWords(run.n).length, doneN = 0;
    var node = render("<section>" + stageHead(key, extra, heExtra) + '<div class="card"><div class="qtop"><span class="counter" id="bc"></span><span class="muted" id="bl"></span></div><div class="mstat" id="mstat" aria-live="polite"></div><div class="match' + (kind === "def" ? " defs" : "") + '"><div class="col" id="colA"></div><div class="col" id="colB"></div></div></div></section>');
    function board() {
      var list = boards[b];
      $("#bc", node).textContent = "Board " + (b + 1) + " of " + boards.length;
      $("#bl", node).textContent = list.length + " pairs";
      // In RTL the first grid column is on the right: Hebrew/definitions there, English on the left.
      var colR = $("#colA", node), colL = $("#colB", node); colR.innerHTML = ""; colL.innerHTML = "";
      shuffle(list).forEach(function (w) { colR.appendChild(h('<button type="button" class="mt' + (kind === "def" ? " en dfx" : "") + '"' + (kind === "def" ? ' lang="en"' : "") + ' data-id="' + w.id + '" data-side="m">' + esc(kind === "def" ? w.df : w.he) + "</button>")); });
      shuffle(list).forEach(function (w) { colL.appendChild(h('<button type="button" class="mt en word" lang="en" data-id="' + w.id + '" data-side="w">' + esc(w.en) + "</button>")); });
      var selW = null, selM = null, errs = {}, left = list.length;
      var ms = $("#mstat", node); ms.className = "mstat"; ms.textContent = "";
      function mstat(txt, cls) { ms.textContent = txt; ms.className = "mstat show " + (cls || ""); clearTimeout(ms._t); ms._t = setTimeout(function () { ms.className = "mstat"; }, 2600); }
      function tryPair() {
        if (!selW || !selM) return;
        var a = selW, m = selM; selW = selM = null;
        var id = a.getAttribute("data-id"), w = BY[id];
        if (id === m.getAttribute("data-id")) {
          a.className += " done"; m.className += " done"; a.classList.remove("sel"); m.classList.remove("sel"); a.disabled = m.disabled = true;
          addScore(errs[id] ? 5 : 10, 10, !errs[id]); run.answered++; if (!errs[id]) run.okCount++;
          if (!errs[id]) logAnswer({ w: id, qtype: kind === "def" ? "match-en" : "match-he", prompt: kind === "def" ? w.df : w.he, correct: w.en }, true, w.en);
          left--; doneN++; setFlight(run.n, stepFrac(doneN / total), barTitle());
          if (left === 0) {
            if (b < boards.length - 1) { mstat(praise() + " Next board!", "ok"); setTimeout(function () { b++; board(); }, 900); }
            else { mstat(praise() + " All pairs found!", "ok"); setTimeout(next, 1000); }
          }
        } else {
          if (!errs[id]) { errs[id] = 1; markWeak(id); logAnswer({ w: id, qtype: kind === "def" ? "match-en" : "match-he", prompt: kind === "def" ? w.df : w.he, correct: w.en }, false, (kind === "def" ? BY[m.getAttribute("data-id")].df : BY[m.getAttribute("data-id")].he)); }
          [a, m].forEach(function (x) { x.classList.remove("sel"); x.classList.add("shake"); setTimeout(function () { x.classList.remove("shake"); }, 400); });
          var mw = BY[m.getAttribute("data-id")];
          mstat("Not a pair " + (kind === "def" ? w.en + " means: " + w.df : mw.he + " = " + mw.en), "bad");
        }
      }
      $all(".mt", node).forEach(function (btn) {
        btn.onclick = function () {
          if (btn.disabled) return;
          if (btn.getAttribute("data-side") === "w") { sayWord(btn.getAttribute("data-id")); if (selW) selW.classList.remove("sel"); selW = btn; }
          else { if (selM) selM.classList.remove("sel"); selM = btn; }
          btn.classList.add("sel"); tryPair();
        };
      });
    }
    board();
  }
  function stMatch(next) { matchBoards("match", "he", lvl() === 1 ? 5 : lvl() === 2 ? 6 : 7, "Tap an English word, then tap its Hebrew meaning.", next, "לוחצים על מילה באנגלית ואז על הפירוש בעברית."); }
  function stMatchDef(next) { matchBoards("matchdef", "def", lvl() <= 2 ? 4 : 5, "Tap a word, then tap its English definition.", next, "לוחצים על מילה ואז על ההגדרה שלה באנגלית."); }


  /* ---------- generic quiz runner (lives, hints, feedback) ---------- */
  function heartsHTML(n) { var s = ""; for (var i = 0; i < LIVES; i++) s += i < n ? "●" : "○"; return '<span class="hearts" aria-label="' + n + ' lives">' + s + "</span>"; }
  function runQuiz(key, items, extra, done, holder, heExtra) {
    var original = items.slice();
    var queue = items.map(function (it) { return Object.assign({ tries: 0 }, it); });
    var total = queue.length, finished = 0, lives = LIVES;
    var node;
    if (holder) { holder.innerHTML = '<div class="card q" id="qc"></div>'; node = holder; } else node = render("<section>" + stageHead(key, extra, heExtra) + '<div class="card q" id="qc"></div></section>');
    var qc = $("#qc", node);
    run.answeredIds = {};
    function outOfLives() {
      stopAudio();
      qc.innerHTML = '<div class="center"><div style="font-size:3rem" aria-hidden="true"></div><h3 dir="ltr" lang="en">Out of lives</h3><p dir="ltr" lang="en">That\'s OK, this is how we learn. Let\'s try this stage again, in a new order. You\'ll do better this time! </p><p class="muted">נגמרו הלבבות. מתחילים את השלב מחדש.</p>' +
        '<div class="row" style="justify-content:center;margin-top:.8rem"><button class="btn primary" type="button" id="again">↺ Try again · שוב</button></div></div>';
      send("lives_out", { room: run.n, qtype: key });
      $("#again", qc).onclick = function () { runQuiz(key, shuffle(original), extra, done, holder, heExtra); };
    }
    function show() {
      if (!run || !run.active) return;
      if (!queue.length) return done();
      var it = queue.shift();
      run.cur = it;
      qc.innerHTML = '<div class="qtop"><span class="counter">' + Math.min(finished + 1, total) + " / " + total + "</span>" + (it.tries ? '<span class="again">Second chance</span>' : "") + heartsHTML(lives) + "</div>";
      var body = document.createElement("div"); qc.appendChild(body);
      var fbk = h('<div class="feedback" aria-live="polite"></div>'); qc.appendChild(fbk);
      var answered = false;
      ITEM[it.kind](body, it, function result(ok, info) {
        if (answered) return; answered = true;
        info = info || {};
        run.answered++;
        logAnswer(it, ok, info.given, info.hint ? { hint: 1 } : null);
        if (ok) {
          var pts = it.tries === 0 ? (info.hint ? 7 : 10) : 5;
          addScore(pts, it.tries === 0 ? 10 : 0, it.tries === 0 && !info.hint);
          if (it.tries === 0) run.okCount++;
          finished++; if (it.w) run.answeredIds[it.w] = 1;
          if (run.reviewMode && it.w && it.tries === 0) { store.weak[it.w] = Math.max(0, (store.weak[it.w] || 0) - 1); if (!store.weak[it.w]) delete store.weak[it.w]; save(); }
          fbk.className = "feedback show ok"; fbk.innerHTML = '<span dir="auto">' + praise() + "</span>" + (info.note ? '<span class="sub en-fb" dir="ltr" lang="en">' + info.note + "</span>" : "") + (lvl() <= 2 && it.w && BY[it.w] ? '<span class="sub he-fb">' + esc(BY[it.w].en) + " = " + esc(BY[it.w].he) + "</span>" : "");
          if (info.say) speak(info.say);
          setFlight(run.n, stepFrac(finished / total), barTitle());
          var cont = h('<div class="row end" style="margin-top:.6rem"><button class="btn primary small" type="button">Continue ←</button></div>');
          qc.appendChild(cont);
          var b = $("button", cont); var t = setTimeout(show, info.say ? 3200 : 1700);
          b.onclick = function () { clearTimeout(t); show(); };
        } else {
          if (it.tries === 0) { run.max += 10; run.total++; }
          it.tries++; lives--;
          if (it.w) markWeak(it.w);
          if (it.tries < 3) queue.push(it); else { finished++; if (it.w) run.answeredIds[it.w] = 1; }
          var hb = $(".hearts", qc); if (hb) { hb.outerHTML = heartsHTML(lives); }
          fbk.className = "feedback show bad"; fbk.innerHTML = '<span dir="ltr" lang="en">Not quite! </span>' + (info.note ? '<span class="sub en-fb" dir="ltr" lang="en">' + info.note + "</span>" : "") + (info.why ? '<span class="sub en-fb why" dir="ltr" lang="en">' + esc(info.why) + "</span>" : "") + (info.he ? '<span class="sub he-fb">' + info.he + "</span>" : "") + '<span class="sub en-fb" dir="ltr" lang="en">' + (lives <= 0 ? "" : it.tries < 3 ? "We'll come back to this one soon." : "") + "</span>";
          if (info.say) speak(info.say);
          var cont2 = h('<div class="row end" style="margin-top:.6rem"><button class="btn blue small" type="button">Got it, continue ←</button></div>');
          qc.appendChild(cont2);
          var b2 = $("button", cont2); b2.onclick = function () { if (lives <= 0) outOfLives(); else show(); }; b2.focus({ preventScroll: true });
        }
      });
    }
    show();
  }
  function wordNote(id) { var w = BY[id]; return '<span class="en" lang="en"><b>' + esc(w.en) + "</b></span> = " + esc(w.he); }
  function enNote(id) { var w = BY[id]; return "<b>" + esc(w.en) + "</b>: " + esc(w.df); }
  function heNote(id) { var w = BY[id]; return "רמז: <span class=\"en\" lang=\"en\">" + esc(w.en) + "</span> = " + esc(w.he); }
  function posKey(w) { return w.pos || (w.en.indexOf(" ") >= 0 || /[?!]/.test(w.en) ? "phrase" : "x"); }
  function distractors(id, n, hard) {
    var w = BY[id], pk = posKey(w);
    if (!hard) return shuffle(WORDS.filter(function (x) { return x.id !== id && x.he !== w.he && x.ch === w.ch; })).concat(shuffle(WORDS.filter(function (x) { return x.id !== id && x.ch !== w.ch; }))).slice(0, n);
    // harder distractors: same part of speech first (same chapter, then others), then anything
    var a = shuffle(WORDS.filter(function (x) { return x.id !== id && x.he !== w.he && x.ch === w.ch && posKey(x) === pk; }));
    var b = shuffle(WORDS.filter(function (x) { return x.id !== id && x.he !== w.he && x.ch !== w.ch && posKey(x) === pk; }));
    var c = shuffle(WORDS.filter(function (x) { return x.id !== id && x.he !== w.he && posKey(x) !== pk; }));
    return a.slice(0, 2).concat(b, a.slice(2), c).filter(function (x, i, arr) { return arr.indexOf(x) === i; }).slice(0, n);
  }
  function lookalikes(id, n) {
    var w = BY[id], t = w.en.toLowerCase();
    return WORDS.filter(function (x) { return x.id !== id; }).map(function (x) { return { x: x, d: lev(t, x.en.toLowerCase()) / Math.max(t.length, x.en.length) + Math.random() * 0.15 }; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, n).map(function (o) { return o.x; });
  }
  function optButtons(container, opts, cls, onPick) {
    var en = cls.indexOf("en") >= 0;
    var wrap = h('<div class="opts' + (en && cls.indexOf("long") < 0 ? " two" : "") + '"></div>');
    opts.forEach(function (o) {
      var b = h('<button type="button" class="opt ' + cls + '"' + (en ? ' lang="en" dir="ltr"' : "") + ">" + esc(o.label) + "</button>");
      b.onclick = function () { $all("button", wrap).forEach(function (x) { x.disabled = true; }); onPick(o, b, wrap); };
      wrap.appendChild(b);
    });
    container.appendChild(wrap);
    return wrap;
  }
  function revealOpts(wrap, opts) { $all("button", wrap).forEach(function (b, j) { if (opts[j].ok) b.classList.add("ok"); }); }
  function fiftyHint(container, wrap, opts, onUse) {
    var hb = h('<div><button class="hintbtn" type="button">Hint: remove two answers</button></div>');
    $("button", hb).onclick = function () {
      onUse(); this.disabled = true; this.textContent = "Two wrong answers removed";
      var bad = []; $all("button", wrap).forEach(function (b, j) { if (!opts[j].ok) bad.push(b); });
      shuffle(bad).slice(0, 2).forEach(function (b) { b.disabled = true; b.classList.add("gone"); });
    };
    container.appendChild(hb);
  }
  function markSentence(w) {
    var parts = w.s.split("___"), ans = w.ans.split(/\s*\.\.\.\s*/);
    var out = esc(parts[0]);
    for (var i = 1; i < parts.length; i++) out += "<mark>" + esc(ans[i - 1] || ans[0]) + "</mark>" + esc(parts[i]);
    if (parts.length === 2 && /^\s*$/.test(parts[0])) out = out.replace(/<mark>(.)/, function (m, c) { return "<mark>" + c.toUpperCase(); });
    return out;
  }
  function gapText(w) { return w.ans.split(/\s*\.\.\.\s*/); }
  function gappedHTML(w, cls) {
    var parts = esc(w.s).split("___"), html = parts[0];
    for (var k = 1; k < parts.length; k++) html += '<span class="' + (cls || "gap") + '" data-k="' + (k - 1) + '">?</span>' + parts[k];
    return html;
  }
  function filledHTML(w) { return markSentence(w).replace(/<mark>/g, '<b class="filled">').replace(/<\/mark>/g, "</b>"); }

  var ITEM = {
    /* Multiple choice: the word in context -> its meaning (English definitions, same part of speech) */
    mc: function (box, it, res) {
      var w = BY[it.w], L = lvl(), heMode = L <= 2;
      it.qtype = heMode ? "meaning-he" : "context"; it.prompt = w.full; it.correct = heMode ? w.he : w.df;
      box.innerHTML = '<div class="prompt" dir="ltr" lang="en">Read the sentence. What does the highlighted word mean here?' + (heMode ? ' <span class="he-inl">(בחרי את הפירוש בעברית)</span>' : "") + '</div><div class="sentence" lang="en">' + markSentence(w) + ' <button class="speak sm" type="button" data-says="' + w.id + '" aria-label="Listen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></button></div>';
      var opts = shuffle([{ label: heMode ? w.he : w.df, ok: true, w: w }].concat(distractors(w.id, 3, L >= 5).map(function (x) { return { label: heMode ? x.he : x.df, ok: false, w: x }; })));
      var hint = false;
      var wrap = optButtons(box, opts, heMode ? "he" : "en long", function (o, b) {
        b.classList.add(o.ok ? "ok" : "bad"); revealOpts(wrap, opts);
        res(o.ok, { hint: hint, given: o.w.en, note: o.ok ? enNote(w.id) + (heMode ? "" : ' <span class="he-inl">(' + esc(w.he) + ")</span>") : "You chose the meaning of <b>" + esc(o.w.en) + "</b>. Here, <b>" + esc(w.en) + "</b> means: " + esc(w.df) + ".", why: o.ok ? null : w.why, he: o.ok ? null : heNote(w.id) });
      });
      fiftyHint(box, wrap, opts, function () { hint = true; });
    },
    /* Sentence completion inside a short paragraph of case notes (longer context), word bank with same-POS distractors */
    fill: function (box, it, res) {
      var w = BY[it.w], custom = it.custom, shown = custom ? [custom[1]] : gapText(w), sentence = custom ? custom[0] : w.s;
      it.qtype = it.qtype || "completion"; it.prompt = sentence; it.correct = shown.join(" ... ");
      var atStart = /^\s*___/.test(sentence);
      function cap(s, k) { return atStart && k === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
      var ctxHTML;
      if (custom) { var parts = esc(sentence).split("___"); ctxHTML = '<span class="cur">' + parts[0] + '<span class="gap" data-k="0">?</span>' + parts[1] + "</span>"; }
      else {
        var group = (it.group || [it.w]).map(function (id) { return BY[id]; });
        ctxHTML = group.map(function (g) {
          if (g.id === w.id) return '<span class="cur">' + gappedHTML(g) + "</span>";
          return '<span class="ctx">' + (run.answeredIds && run.answeredIds[g.id] ? filledHTML(g) : gappedHTML(g, "gap2").replace(/\?/g, "_____")) + "</span>";
        }).join(" ");
      }
      box.innerHTML = '<div class="prompt" dir="ltr" lang="en">' + (custom ? "Which word completes the report?" : (it.group && it.group.length > 1 ? "Case notes: which word completes the highlighted sentence?" : "Which word completes the sentence?")) + '</div><div class="sentence para" lang="en">' + ctxHTML + "</div>";
      var hintUsed = false;
      var hint = h('<div><button class="hintbtn" type="button">Hint</button><span class="hinttext" hidden>' + (lvl() <= 2 && !custom ? esc(w.he) + " · " : '<span dir="ltr" lang="en">' + esc(w.df) + "</span> · ") + '<span dir="ltr" lang="en">starts with <b>' + esc(shown[0].charAt(0).toUpperCase()) + "</b></span></span></div>");
      $("button", hint).onclick = function () { hintUsed = true; $(".hinttext", hint).hidden = false; this.hidden = true; };
      var bank = h('<div class="bank"></div>');
      shuffle(it.bank).forEach(function (id) {
        var b = h('<button type="button" class="opt en" lang="en">' + esc(BY[id].en) + "</button>");
        b.onclick = function () {
          $all("button", bank).forEach(function (x) { x.disabled = true; });
          var ok = id === it.w;
          $all(".cur .gap", box).forEach(function (g, k) { g.textContent = cap(shown[k] || shown[0], k); g.classList.add(ok ? "ok" : "fix"); });
          b.classList.add(ok ? "ok" : "bad");
          var full = custom ? sentence.replace("___", cap(shown[0], 0)) : w.full;
          var cw = BY[id];
          res(ok, { hint: hintUsed, given: cw.en, say: full, note: ok ? enNote(it.w) : "You chose <b>" + esc(cw.en) + "</b> (" + esc(cw.df) + "). The missing word is <b>" + esc(shown.join(" ... ")) + "</b>.", why: ok ? null : (custom ? w.df : w.why), he: ok ? null : "בחרת " + '<span class="en" lang="en">' + esc(cw.en) + "</span> (" + esc(cw.he) + "). " + heNote(it.w) });
        };
        bank.appendChild(b);
      });
      box.appendChild(bank); box.appendChild(hint);
    },
    /* Listening: hear the word, choose how it is written (look-alike distractors) */
    listen: function (box, it, res) {
      var w = BY[it.w];
      it.qtype = "listening"; it.prompt = "" + w.en; it.correct = w.en;
      box.innerHTML = '<div class="prompt" dir="ltr" lang="en">Listen and choose the word you hear.</div><div class="center" style="margin:.4rem 0 1rem"><button class="speak big" type="button" data-sayw="' + w.id + '" aria-label="Listen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></button></div>';
      var opts = shuffle([{ label: w.en, ok: true, w: w }].concat((lvl() <= 2 ? distractors(w.id, 3) : lookalikes(w.id, 3)).map(function (x) { return { label: x.en, ok: false, w: x }; })));
      var wrap = optButtons(box, opts, "en", function (o, b) {
        b.classList.add(o.ok ? "ok" : "bad"); revealOpts(wrap, opts);
        res(o.ok, { given: o.label, note: enNote(w.id), say: o.ok ? null : w.en, he: o.ok ? null : heNote(w.id) });
      });
      setTimeout(function () { sayWord(w.id); }, 250);
    },
    /* Dictation: hear the sentence, type the missing word */
    dict: function (box, it, res) {
      var w = BY[it.w], target = gapText(w)[0];
      it.qtype = "spelling"; it.prompt = w.s; it.correct = target;
      box.innerHTML = '<div class="prompt" dir="ltr" lang="en">Listen to the sentence and type the missing word.</div><div class="center" style="margin:.2rem 0 .6rem"><button class="speak big" type="button" data-says="' + w.id + '" aria-label="Listen to the sentence"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></button></div>' +
        '<div class="sentence" lang="en">' + gappedHTML(w) + "</div>" +
        '<form class="typerow"><input type="text" lang="en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="The missing word" placeholder="type the missing word"><button class="btn primary small" type="submit">Check ✔</button></form>' +
        '<div><button class="hintbtn" type="button">Hint: first letter</button></div><p class="close-msg" aria-live="polite" dir="ltr"></p>';
      var inp = $("input", box), hintUsed = false, closeUsed = false;
      $(".hintbtn", box).onclick = function () { hintUsed = true; this.disabled = true; this.textContent = "" + w.df + " · starts with " + target.charAt(0).toUpperCase(); if (!inp.value) inp.value = target.charAt(0); inp.focus(); };
      $("form", box).onsubmit = function (e) {
        e.preventDefault();
        var v = inp.value.trim(); if (!v) return;
        var a = norm(v), t = norm(target);
        if (a !== t && !closeUsed && lev(a, t) <= 1) { closeUsed = true; $(".close-msg", box).textContent = "So close! Check one letter and try again. כמעט!"; inp.focus(); return; }
        var ok = a === t;
        inp.disabled = true; $("button[type=submit]", box).disabled = true;
        var g = $(".gap", box); g.textContent = target; g.classList.add(ok ? "ok" : "fix");
        res(ok, { hint: hintUsed, given: v, say: w.full, note: ok ? enNote(w.id) : "The correct spelling is <b>" + esc(target) + "</b>. You wrote: " + esc(v) + ".", why: ok ? null : w.why, he: ok ? null : heNote(w.id) });
      };
      setTimeout(function () { saySentence(w.id); try { inp.focus({ preventScroll: true }); } catch (e) {} }, 300);
    },
    /* Reading comprehension */
    comp: function (box, it, res) {
      var q = D.reading.questions[it.q];
      it.qtype = "reading"; it.prompt = q.q; it.correct = q.opts[q.a]; it.word = "Reading Q" + (it.q + 1) + (q.type === "inference" ? " (inference)" : "");
      box.innerHTML = '<div class="prompt" dir="ltr" lang="en">' + (q.type === "inference" ? "Read between the lines:" : "Find it in the letter:") + '</div><div class="sentence" lang="en">' + esc(q.q) + '</div><div class="row" style="margin:.2rem 0 .6rem"><button class="hintbtn" type="button" id="reread">Read the letter again</button></div>';
      var opts = shuffle(q.opts.map(function (t, j) { return { label: t, ok: j === q.a }; }));
      var wrap = optButtons(box, opts, "en long", function (o, b) {
        b.classList.add(o.ok ? "ok" : "bad"); revealOpts(wrap, opts);
        res(o.ok, { given: o.label, note: o.ok ? esc(q.why) : "The answer is: <b>" + esc(q.opts[q.a]) + "</b>", why: o.ok ? null : q.why });
      });
      $("#reread", box).onclick = function () { var l = $("#letterbox"); if (l) { l.open = true; l.scrollIntoView({ behavior: "smooth", block: "start" }); } };
    }
  };

  function stMC(next) {
    var items = shuffle(chWords(run.n)).map(function (w) { return { kind: "mc", w: w.id }; });
    runQuiz("mc", items, "Read a sentence from the investigation and choose the meaning of the highlighted word. You can remove two answers (fewer points).", next, null, lvl() <= 2 ? "בוחרים את הפירוש הנכון של המילה המסומנת, לפי ההקשר." : "בוחרים את ההגדרה הנכונה של המילה המסומנת, לפי ההקשר.");
  }
  function bankFor(id, extraIds) {
    var w = BY[id], pk = posKey(w), L = lvl();
    if (L <= 2) return shuffle(chWords(w.ch).filter(function (x) { return x.id !== id; })).slice(0, 3).map(function (x) { return x.id; }).concat([id]);
    if (L <= 4) return shuffle(chWords(w.ch).filter(function (x) { return x.id !== id; })).slice(0, 5).map(function (x) { return x.id; }).concat([id]);
    var same = shuffle(chWords(w.ch).filter(function (x) { return x.id !== id && posKey(x) === pk; }));
    var rest = shuffle(chWords(w.ch).filter(function (x) { return x.id !== id && posKey(x) !== pk; }));
    return same.slice(0, 3).concat(rest).slice(0, 5).map(function (x) { return x.id; }).concat([id]);
  }
  function stFill(next) {
    var gs = lvl() <= 2 ? 1 : lvl() <= 4 ? 3 : 4;
    var groups = gs === 1 ? shuffle(chWords(run.n)).map(function (w) { return [w]; }) : chunk(shuffle(chWords(run.n)), gs), items = [];
    groups.forEach(function (g) { var ids = g.map(function (w) { return w.id; }); g.forEach(function (w) { items.push({ kind: "fill", w: w.id, bank: bankFor(w.id), group: ids }); }); });
    runQuiz("fill", items, "Read the case notes and choose the word that completes the highlighted sentence.", next, null, "קוראים את קטע הרשימות ובוחרים את המילה שמשלימה את המשפט המודגש.");
  }
  function stListen(next) {
    var list = shuffle(chWords(run.n));
    var typeable = list.filter(function (w) { return w.s.split("___").length === 2 && gapText(w)[0].split(" ").length <= 2 && !/^[A-Z]/.test(gapText(w)[0]); });
    var nd = lvl() <= 2 ? 2 : 4, nl = lvl() <= 2 ? 4 : 3;
    var dict = typeable.slice(0, nd), rest = list.filter(function (w) { return dict.indexOf(w) < 0; }).slice(0, nl);
    var items = [];
    for (var k = 0; k < 4; k++) { if (rest[k]) items.push({ kind: "listen", w: rest[k].id }); if (dict[k]) items.push({ kind: "dict", w: dict[k].id }); }
    runQuiz("listen", items, "Listen and choose the word, then listen to a sentence and type the missing word.", next, null, "מקשיבים ובוחרים, ואז מקשיבים למשפט ומקלידים את המילה החסרה.");
  }

  function finishChapter() {
    var prev = store.chapters[run.n] || {};
    var best = Math.max(prev.best || 0, run.score);
    store.chapters[run.n] = { done: true, best: best, max: Math.max(run.max, prev.max || 0), last: run.score, at: Date.now() };
    if (best === run.score) store.chapters[run.n].max = run.max;
    save();
    var pct = run.max ? run.score / run.max : 1;
    send("room_done", { room: run.n, roomScore: run.score, stars: pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : 1, okCount: run.okCount, total: run.answered });
  }
  function summaryHTML() {
    var pct = run.max ? Math.round(run.score / run.max * 100) : 100;
    var s = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
    var missed = Object.keys(run.missed);
    return '<div class="card center"><div class="bigstars" aria-label="' + s + ' stars">' + "★★★".slice(0, s) + "☆☆☆".slice(0, 3 - s) + "</div>" +
      '<p dir="ltr" lang="en"><b>' + run.score + "</b> points out of " + run.max + " · " + run.first + " correct on the first try</p>" +
      (missed.length ? '<p class="muted" dir="ltr" lang="en">Words to review: ' + missed.map(function (id) { return esc(disp(id)); }).join(", ") + "</p>" : '<p dir="ltr" lang="en">Not a single mistake! </p>') + "</div>";
  }
  function stCliff(next) {
    var c = run.ch;
    finishChapter(); run.active = false;
    setFlight(run.n, 1, "Chapter " + run.n + " complete!");
    var node = render("<section>" + stageHead("cliff") +
      '<article class="card dark">' + storyBlock(c.cliff, null, c.cliffHe) +
      '<p style="color:var(--gold2);font-weight:700;margin-top:.8rem" dir="ltr" lang="en">To be continued in Chapter ' + (c.n + 1) + "... </p></article>" +
      '<div class="card"><h3><span dir="ltr" lang="en">New clue in the case file</span></h3><p dir="ltr" lang="en" class="clue">' + esc(c.clue) + "</p></div>" + summaryHTML() +
      '<div class="row end noprint"><button class="btn" id="map" type="button">Chapters</button><button class="btn primary" id="nx" type="button">Chapter ' + (c.n + 1) + " </button></div></section>");
    $("#map", node).onclick = function () { go("#/map"); };
    $("#nx", node).onclick = function () { go("#/ch/" + (c.n + 1)); };
  }

  /* ---------- chapter 6 finale ---------- */
  function stDeduce(next) {
    var clues = D.chapters.filter(function (c) { return c.clue; }).map(function (c) { return '<li dir="ltr" lang="en">' + esc(c.clue) + "</li>"; }).join("");
    var opts = shuffle(D.deduce.opts);
    var node = render("<section>" + stageHead("deduce", "Read the clues from all the chapters and decide.", "קוראים את כל הרמזים ומחליטים.") +
      '<div class="card dark"><h3><span dir="ltr" lang="en">Case file</span></h3><ul class="casefile">' + clues + "</ul></div>" +
      '<div class="card q"><div class="prompt" dir="ltr" lang="en">' + esc(D.deduce.q) + '</div><div id="dopts"></div><div class="feedback" id="dfb" aria-live="polite"></div></div></section>');
    var first = true;
    optButtons($("#dopts", node), opts, "en long", function onPick(o, b, wrap) {
      var f = $("#dfb", node);
      logAnswer({ qtype: "deduce", word: "Who did it?", prompt: D.deduce.q, correct: "Victor Crane" }, o.ok, o.label.replace(/^\S+\s/, ""));
      if (o.ok) {
        b.classList.add("ok"); addScore(first ? 20 : 10, 20, first);
        f.className = "feedback show ok"; f.innerHTML = '<span dir="ltr" lang="en">Correct! ' + esc(o.why) + '</span><span class="sub he-fb">' + esc(o.he) + "</span>";
        var r = h('<div class="row end" style="margin-top:.6rem"><button class="btn primary" type="button">Read MIXA\'s letter ←</button></div>');
        $(".q", node).appendChild(r); $("button", r).onclick = next;
      } else {
        b.classList.add("bad"); first = false;
        f.className = "feedback show bad"; f.innerHTML = '<span dir="ltr" lang="en">Not this suspect. ' + esc(o.why) + '</span><span class="sub he-fb">' + esc(o.he) + '</span><span class="sub en-fb" dir="ltr" lang="en">Look again at clues 3, 4 and 5, and try again!</span>';
        setTimeout(function () { $all("button", wrap).forEach(function (x) { if (!x.classList.contains("bad")) x.disabled = false; }); }, 600);
      }
    });
  }
  var readPlayer = null;
  function stReading(next) {
    var R = D.reading;
    run.flightTitle = "MIXA's letter";
    setFlight(run.n, stepFrac(0), barTitle());
    var paras = R.rich.split(/\n\n+/).map(function (p) { return "<p>" + chipHTML(esc(p)).replace(/\n/g, "<br>") + "</p>"; }).join("");
    var node = render("<section>" + stageHead("reading", "Read and listen to the letter, then answer " + R.questions.length + " questions. Some answers are not written directly: you have to read between the lines.", "קוראים ומקשיבים למכתב ועונים על שאלות, חלקן שאלות הסקה.") +
      '<details class="card letter" id="letterbox" open><summary><span><span class="en" lang="en">' + esc(R.title) + "</span></span></summary>" +
      '<div class="row" style="margin:.4rem 0 .8rem"><button class="btn blue small" type="button" id="narr">Listen to the letter</button><span class="muted" id="ntime" dir="ltr"></span></div>' +
      '<div class="lettertext" lang="en" dir="ltr">' + paras + "</div></details>" +
      '<div id="rq"></div></section>');
    if (!readPlayer) { readPlayer = new Audio(); readPlayer.preload = "none"; }
    readPlayer.src = R.audio;
    var nb = $("#narr", node);
    nb.onclick = function () {
      if (!readPlayer.paused) { readPlayer.pause(); nb.textContent = "Continue listening"; return; }
      if (player) try { player.pause(); } catch (e) {}
      readPlayer.playbackRate = store.slow ? 0.85 : 1;
      var p = readPlayer.play(); nb.textContent = "Pause";
      if (p && p.catch) p.catch(function () { nb.textContent = "Listen to the letter"; toast("Tap again to listen"); });
      send("reading_play", { room: 6 });
    };
    readPlayer.onended = function () { nb.textContent = "Listen again"; };
    readPlayer.ontimeupdate = function () { var t = Math.floor(readPlayer.currentTime), d = Math.floor(readPlayer.duration || 0); var el = $("#ntime", node); if (el) el.textContent = d ? Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2) + " / " + Math.floor(d / 60) + ":" + ("0" + d % 60).slice(-2) : ""; };
    var go2 = h('<div class="row end"><button class="btn primary" type="button">I\'ve read it, to the questions ←</button></div>');
    $("#rq", node).appendChild(go2);
    $("button", go2).onclick = function () {
      go2.remove();
      var items = R.questions.map(function (q, j) { return { kind: "comp", q: j }; });
      var holder = $("#rq", node);
      runQuiz("reading", items, "", function () { readPlayer.pause(); next(); }, holder);
      $("#letterbox", node).open = false;
      holder.scrollIntoView({ behavior: "smooth", block: "start" });
    };
  }
  function stReport(next) {
    var bank = D.report.map(function (r) { return r[1]; });
    var items = D.report.map(function (r) { return { kind: "fill", w: r[1], bank: bank, custom: [r[0], r[2]], qtype: "final" }; });
    run.flightTitle = "The report";
    runQuiz("report", items, "Tamar is writing her report for the summit. Help her complete it with words from all the chapters.", next, null, "משלימים את הדוח של תמר במילים מכל הפרקים.");
  }
  function stemOf(w) {
    var s = w.en.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/something/g, " ").replace(/[?!.]/g, "").replace(/\s+/g, " ").trim();
    var first = s.split(" ")[0];
    if (s.indexOf(" ") >= 0) return first.length > 3 ? first.slice(0, Math.max(3, first.length - 1)) : s.split(" ").slice(0, 2).join(" ");
    if (s.length <= 4) return s;
    return s.replace(/(e|y)$/, "");
  }
  function stWrite(next) {
    var pool = shuffle(WORDS.filter(function (w) { return w.pos === "adj" || w.pos === "v" || w.pos === "n"; })).slice(0, 10);
    var sentences = [], sel = null;
    var node = render("<section>" + stageHead("write", "Now you're the writer! Write 3 sentences in English about the case, or about your own life. Each sentence: one word from the list and at least 8 words.", "כותבות 3 משפטים באנגלית. בכל משפט מילה אחת מהרשימה ולפחות 8 מילים.") +
      '<div class="card"><div class="prompt" dir="ltr" lang="en">1️⃣ Choose a word:</div><div class="wchips" id="chips"></div>' +
      '<div class="prompt" dir="ltr" lang="en">2️⃣ Write a sentence with it:</div><textarea id="ta" lang="en" dir="ltr" placeholder="Example: The director decided to replace the bio-ink because he wanted to save money." aria-label="Your sentence"></textarea>' +
      '<div class="row between" style="margin-top:.5rem"><button class="hintbtn" type="button" id="ex">Example sentence</button><button class="btn primary small" type="button" id="add">Add ✔</button></div>' +
      '<div class="feedback" id="wfb"></div><div id="list" style="margin-top:.6rem"></div>' +
      '<div class="row end" style="margin-top:.8rem"><button class="btn blue" type="button" id="done" disabled>Done (0/3) ←</button></div></div></section>');
    var chips = $("#chips", node);
    pool.forEach(function (w) {
      var c = h('<button type="button" class="wchip" lang="en">' + esc(w.en) + "</button>");
      c.onclick = function () { $all(".wchip", chips).forEach(function (x) { x.classList.remove("sel"); }); c.classList.add("sel"); sel = w; sayWord(w.id); };
      chips.appendChild(c);
    });
    var fbx = $("#wfb", node);
    function bad(en, he) { fbx.className = "feedback show bad"; fbx.innerHTML = '<span dir="ltr" lang="en">' + en + '</span><span class="sub he-fb">' + he + "</span>"; }
    $("#ex", node).onclick = function () {
      if (!sel) return bad("First choose a word ", "קודם בוחרים מילה");
      fbx.className = "feedback show ok"; fbx.innerHTML = '<span dir="ltr" lang="en">' + esc(sel.full) + '</span><span class="sub en-fb" dir="ltr" lang="en">Now write a sentence of your own.</span>';
    };
    $("#add", node).onclick = function () {
      var txt = $("#ta", node).value.trim().replace(/\s+/g, " ");
      if (!sel) return bad("First choose a word from the list ", "קודם בוחרים מילה מהרשימה");
      var n = txt.split(" ").filter(Boolean).length;
      var hasWord = txt.toLowerCase().indexOf(stemOf(sel)) >= 0;
      if (/[\u0590-\u05FF]/.test(txt)) return bad("Write the sentence in English ", "כותבים את המשפט באנגלית");
      if (n < 8) return bad("Your sentence is too short. Write at least 8 words.", "המשפט קצר מדי: לפחות 8 מילים");
      if (!hasWord) return bad('I couldn\'t find the word <b>' + esc(sel.en) + "</b> in your sentence. Try again!", "לא מצאתי את המילה במשפט");
      sentences.push({ w: sel.id, t: txt });
      addScore(10, 10, true);
      send("sentence", { room: 6, word: sel.en, qtype: "writing", prompt: "Write a sentence", given: txt.slice(0, 80), ok: true });
      fbx.className = "feedback show ok"; fbx.innerHTML = '<span dir="auto">' + praise() + "</span>" + '<span class="sub en-fb" dir="ltr" lang="en">Great sentence! Tap it to hear it.</span>';
      $("#list", node).appendChild(h('<div class="mysent" lang="en" dir="ltr" data-say="' + esc(txt) + '" role="button" tabindex="0">' + esc(txt) + "</div>"));
      $("#ta", node).value = "";
      var chipBtn = $all(".wchip", chips).filter(function (x) { return x.classList.contains("sel"); })[0];
      if (chipBtn) chipBtn.remove(); sel = null;
      var d = $("#done", node); d.textContent = "Done (" + Math.min(3, sentences.length) + "/3) ←"; d.disabled = sentences.length < 3;
      setFlight(run.n, stepFrac(Math.min(1, sentences.length / 3)), barTitle());
    };
    $("#done", node).onclick = function () { store.sentences = sentences; save(); next(); };
  }
  function rankFor(acc) { return acc >= 90 ? "Chief Investigator" : acc >= 75 ? "Senior Agent" : acc >= 60 ? "Field Agent" : "Junior Agent"; }
  function stEnding(next) {
    finishChapter(); run.active = false;
    setFlight(6, 1, "The summit is saved!");
    var tot = 0, mx = 0; for (var k in store.chapters) { tot += store.chapters[k].best || 0; mx += store.chapters[k].max || 0; }
    var acc = mx ? Math.round(tot / mx * 100) : 0;
    store.finished = true; save();
    send("finish", { accuracy: acc, rank: rankFor(acc) });
    var node = render("<section>" + stageHead("ending") +
      '<article class="card">' + sceneHTML("end", "Tamar and Dr. Gold smile in front of a printer printing pizza, with the world map glowing green behind them", "") +
      '<div class="row" style="margin:.2rem 0 .4rem"><button class="btn blue small listenall" type="button">Listen to the whole chapter</button></div>' +
      storyBlock(D.ending, "תמר חושפת את האמת: MIXA לא תקפה, היא ניסתה להציל. כל האזהרות היו שלה. קריין רצה להאשים את הבינה המלאכותית ולמכור מדפסות חדשות. הדיו המקורי חוזר, ובבית המדפסת כותבת לתמר: תודה.") +
      '<p style="font-weight:800;font-size:1.25rem;color:var(--blue);text-align:center" dir="ltr" lang="en">You solved the Printer Mystery! </p></article>' + summaryHTML() +
      '<div class="row end"><button class="btn" id="map" type="button">Chapters</button><button class="btn primary" id="cert" type="button">My certificate</button></div></section>');
    bindListenAll(node, D.ending);
    $("#map", node).onclick = function () { go("#/map"); };
    $("#cert", node).onclick = function () { go("#/cert"); };
  }
  /* ---------- review of weak words ---------- */
  function startReview() {
    var weak = weakList().sort(function (a, b) { return store.weak[b] - store.weak[a]; }).slice(0, 10);
    if (!weak.length) { toast("No words to review right now "); return go("#/"); }
    run = { n: 1, ch: { title: "Review" }, steps: ["listen"], i: 0, score: 0, max: 0, active: true, first: 0, total: 0, missed: {}, okCount: 0, answered: 0, reviewMode: true, flightTitle: "Review hard words" };
    setScore(0);
    var items = [];
    weak.forEach(function (id) { items.push({ kind: "listen", w: id }); });
    shuffle(weak).forEach(function (id) { items.push({ kind: "mc", w: id }); });
    shuffle(weak).forEach(function (id) { items.push({ kind: "fill", w: id, bank: bankFor(id) }); });
    runQuiz("listen", items, "Practise the words that were hard for you. Every first-try correct answer removes a word from the list.", function () {
      run.active = false;
      var node = render('<section><div class="stagehead"><h2 dir="ltr" lang="en">Review complete!</h2></div>' + summaryHTML() + '<div class="row end"><button class="btn primary" type="button" id="hm">Home</button></div></section>');
      $("#hm", node).onclick = function () { go("#/"); };
    });
  }

  /* ---------- certificate ---------- */
  function viewCert() {
    hideBar();
    var rows = "", total = 0, max = 0, dc = 0;
    D.chapters.forEach(function (c) {
      var st = store.chapters[c.n];
      if (st && st.done) { dc++; total += st.best; max += st.max; }
      rows += "<tr><td>פרק " + c.n + ": " + esc(c.he) + "</td><td>" + (st && st.done ? '<span class="counter">' + st.best + " / " + st.max + "</span> " + "★★★".slice(0, starsFor(st)) : "—") + "</td></tr>";
    });
    var all = dc === 6, acc = max ? Math.round(total / max * 100) : 0;
    var sent = (store.sentences || []).map(function (s) { return '<div class="mysent" lang="en" dir="ltr">' + esc(s.t) + "</div>"; }).join("");
    var node = render("<section>" +
      '<div class="cert"><div style="font-size:2.4rem" aria-hidden="true"></div><h2>' + (all ? "תעודת הצטיינות" : "תעודת התקדמות") + "</h2>" +
      '<div class="en muted" lang="en">The Printer Mystery · My Printer Is Cooking Dinner</div>' +
      '<div class="name">' + esc(store.name || "______") + "</div>" + (store.cls ? '<div class="muted">' + esc(store.cls) + "</div>" : "") +
      (all ? "<p>על <b>פענוח תעלומת המדפסת</b><br>ועל לימוד 80 מילים וביטויים באנגלית: התאמה, הבנה בהקשר, השלמה, האזנה וקריאה! </p><p class=\"en\" lang=\"en\">Rank: <b>" + rankFor(acc) + "</b> · " + acc + "%</p>" : "<p>הושלמו " + dc + " מתוך 6 פרקים. כל הכבוד, ממשיכים!</p>") +
      "<table>" + rows + "<tr><td><b>סה״כ</b></td><td><b class=\"counter\">" + total + (max ? " / " + max : "") + "</b></td></tr></table>" +
      (sent ? "<p><b>המשפטים שכתבתי:</b></p>" + sent : "") +
      '<p class="muted">' + new Date().toLocaleDateString("he-IL") + "</p></div>" +
      '<div class="row end noprint" style="margin-top:1rem"><button class="btn" id="hm" type="button">למסך הראשי</button><button class="btn primary" id="pr" type="button">הדפסה / שמירה</button></div></section>');
    $("#pr", node).onclick = function () { window.print(); };
    $("#hm", node).onclick = function () { go("#/"); };
  }

  /* ---------- word list ---------- */
  function viewWords() {
    hideBar();
    var rows = D.chapters.map(function (c) {
      return '<tr class="chrow"><td colspan="4">' + c.icon + " Chapter " + c.n + ": " + esc(c.title) + " · " + esc(c.he) + "</td></tr>" +
        chWords(c.n).map(function (w) {
          return '<tr><td><button class="speak sm" type="button" data-sayw="' + w.id + '" aria-label="השמעת ' + esc(w.en) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></button></td><td class="e" lang="en">' + esc(w.en) + (w.pos ? ' <span class="pos">' + esc(w.pos) + "</span>" : "") + "</td><td>" + esc(w.he) + '</td><td class="x" lang="en" data-says="' + w.id + '">' + esc(w.full) + "</td></tr>";
        }).join("");
    }).join("");
    var node = render('<section><div class="stagehead"><div class="k en" lang="en" style="text-align:right">WORD LIST</div><h2>רשימת המילים (80)</h2><p>My Printer Is Cooking Dinner. לוחצים על כפתור ההשמעה כדי לשמוע, ועל המשפט כדי לשמוע אותו.</p></div>' +
      '<div class="tablewrap"><table class="wtable"><thead><tr><th></th><th>English</th><th>עברית</th><th class="x">Example</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<div class="row end noprint" style="margin-top:1rem"><button class="btn" id="hm" type="button">למסך הראשי</button><button class="btn primary" id="pr" type="button">הדפסה</button></div></section>');
    $("#pr", node).onclick = function () { window.print(); };
    $("#hm", node).onclick = function () { go("#/"); };
  }

  /* ---------- teacher ---------- */
  function viewTeacher() {
    hideBar();
    var node = render('<section><div class="stagehead"><h2>למורה</h2><p>איך המשחק בנוי ואיך משתמשים בו בכיתה</p></div>' +
      '<div class="card"><h3>לוח המורה</h3><p>כל תלמידה מכניסה שם וכיתה בתחילת המשחק. כל תשובה נשמרת: ציון, התקדמות, פירוט לפי שאלה, המילים שהכי הרבה טעו בהן וייצוא ל־CSV.</p>' +
      '<div class="row"><a class="btn blue small" href="teacher.html">כניסה ללוח המורה</a></div></div>' +
      '<div class="card"><h3>מבנה</h3><p>6 פרקים, כל פרק כ־15 דקות. 80 המילים והביטויים מהדף מחולקים לפרקים: 13–14 בכל פרק.</p>' +
      "<p>בכל פרק התלמידות עוברות שלבים מהקל לקשה:</p><ol>" +
      "<li><b>סיפור</b>: פרק בתעלומה באנגלית (B1–B2), כל פסקה מוקלטת בקול אנושי, מילות היעד מסומנות (לוחצים לשמוע ולראות פירוש), ותקציר קצר בעברית למי שצריכה.</li>" +
      "<li><b>לימוד</b>: כרטיסיות: מילה, הקראה, פירוש בעברית, הגדרה באנגלית ומשפט דוגמה מוקלט.</li>" +
      "<li><b>התאמה לעברית</b>: מילה באנגלית ↔ הפירוש שלה בעברית.</li>" +
      "<li><b>התאמה להגדרות</b>: מילה ↔ הגדרה באנגלית.</li>" +
      "<li><b>רב־ברירה בהקשר</b>: משפט עם מילה מסומנת, בוחרים את ההגדרה באנגלית (מסיחים מאותו חלק דיבר).</li>" +
      "<li><b>השלמת משפטים</b>: בתוך קטע של 3–4 משפטים (הקשר רחב), ממאגר מילים, עם רמז (הגדרה ואות ראשונה).</li>" +
      "<li><b>האזנה וכתיב</b>: שומעים מילה ובוחרים, שומעים משפט ומקלידים את המילה החסרה.</li>" +
      "<li><b>סוף פרק</b>: רמז חדש לתיק החקירה וסוף מותח.</li></ol>" +
      "<p>בפרק 6: מסיקים מי החליף את הדיו, קוראים ומקשיבים למכתב הסודי של MIXA (כ־320 מילים, מוקלט) ועונים על 6 שאלות הבנה והסקה, משלימים דוח עם מילים מכל הפרקים, וכותבים 3 משפטים משלהן. בסוף יש תעודה להדפסה.</p>" +
      "<p>בכל שלב תרגול יש 4 לבבות. טעות מורידה לב, מסבירה בעברית ובאנגלית למה, והשאלה חוזרת בסוף השלב. כשנגמרים הלבבות, השלב מתחיל מחדש בסדר אחר. מילים שהיו קשות נשמרות ל״חזרה על מילים קשות״. בכל משחק חוזר הסדר מתערבב.</p></div>" +
      '<div class="card"><h3>טיפים לכיתה</h3><ul><li>כל הפרקים פתוחים: אפשר לשחק פרק אחד בכל שיעור.</li>' +
      "<li>במקרן: כפתור המסך המלא למעלה למסך מלא.</li><li>בטלפון: ההתקדמות נשמרת במכשיר. כדאי לבדוק שהטלפון לא על שקט.</li></ul>" +
      '<label class="switch"><input type="checkbox" id="slow"' + (store.slow ? " checked" : "") + "> הקראה איטית יותר</label>" +
      '<div class="row" style="margin-top:.6rem"><button class="btn small" type="button" id="test">בדיקת קול</button><button class="btn small" type="button" id="words">רשימת המילים</button><button class="btn small" type="button" id="reset">איפוס התקדמות במכשיר</button></div></div>' +
      '<div class="row end"><button class="btn" id="hm" type="button">למסך הראשי</button></div></section>');
    $("#slow", node).onchange = function () { store.slow = this.checked; save(); sayWord("advance", true); };
    $("#test", node).onclick = function () { saySentence("advance", true); };
    $("#words", node).onclick = function () { go("#/words"); };
    $("#reset", node).onclick = function () { if (confirm("למחוק את כל ההתקדמות במכשיר הזה?")) { var slow = store.slow; store = blankStore(); store.slow = slow; save(); toast("ההתקדמות אופסה"); } };
    $("#hm", node).onclick = function () { go("#/"); };
  }

  /* ---------- offline cache ---------- */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  // test hook (used by automated QA only; harmless for players)
  window.__P2050 = { data: D, store: function () { return store; }, run: function () { return run; }, flush: flush };

  route();
})();
