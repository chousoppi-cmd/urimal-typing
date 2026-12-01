(() => {
"use strict";

/* ================= データ ================= */
const DATA = JSON.parse(document.getElementById("words-data").textContent);
const SOUND_B64 = JSON.parse(document.getElementById("sound-data").textContent);

/* ================= キー配列（2ボル式） ================= */
const KEY = {
  KeyQ:"ㅂ",KeyW:"ㅈ",KeyE:"ㄷ",KeyR:"ㄱ",KeyT:"ㅅ",KeyY:"ㅛ",KeyU:"ㅕ",KeyI:"ㅑ",KeyO:"ㅐ",KeyP:"ㅔ",
  KeyA:"ㅁ",KeyS:"ㄴ",KeyD:"ㅇ",KeyF:"ㄹ",KeyG:"ㅎ",KeyH:"ㅗ",KeyJ:"ㅓ",KeyK:"ㅏ",KeyL:"ㅣ",
  KeyZ:"ㅋ",KeyX:"ㅌ",KeyC:"ㅊ",KeyV:"ㅍ",KeyB:"ㅠ",KeyN:"ㅜ",KeyM:"ㅡ",
  Comma:",",Period:".",Slash:"/",Space:" "
};
const SHIFT = { KeyQ:"ㅃ",KeyW:"ㅉ",KeyE:"ㄸ",KeyR:"ㄲ",KeyT:"ㅆ",KeyO:"ㅒ",KeyP:"ㅖ",Slash:"?" };
const ROWS = [
  ["KeyQ","KeyW","KeyE","KeyR","KeyT","KeyY","KeyU","KeyI","KeyO","KeyP"],
  ["KeyA","KeyS","KeyD","KeyF","KeyG","KeyH","KeyJ","KeyK","KeyL"],
  ["ShiftLeft","KeyZ","KeyX","KeyC","KeyV","KeyB","KeyN","KeyM","Comma","Period","Slash","ShiftRight"],
  ["Space"]
];
// どの指で押すか（L/R + 1親指 2人差し指 3中指 4薬指 5小指）
const FINGER = {
  KeyQ:"L5",KeyA:"L5",KeyZ:"L5",ShiftLeft:"L5",
  KeyW:"L4",KeyS:"L4",KeyX:"L4",
  KeyE:"L3",KeyD:"L3",KeyC:"L3",
  KeyR:"L2",KeyT:"L2",KeyF:"L2",KeyG:"L2",KeyV:"L2",KeyB:"L2",
  KeyY:"R2",KeyU:"R2",KeyH:"R2",KeyJ:"R2",KeyN:"R2",KeyM:"R2",
  KeyI:"R3",KeyK:"R3",Comma:"R3",
  KeyO:"R4",KeyL:"R4",Period:"R4",
  KeyP:"R5",Slash:"R5",ShiftRight:"R5",
  Space:"T1"
};
const FTYPE = { 1:"thumb", 2:"index", 3:"middle", 4:"ring", 5:"pinky" };
const FNAME = { 1:"親指", 2:"人差し指", 3:"中指", 4:"薬指", 5:"小指" };
// 文字 → {code, shift}
const REV = {};
for (const [c, ch] of Object.entries(KEY)) REV[ch] = { code: c, shift: false };
for (const [c, ch] of Object.entries(SHIFT)) REV[ch] = { code: c, shift: true };

/* ================= ハングル分解・合成 ================= */
const CHO  = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
const VSPLIT = { "ㅘ":["ㅗ","ㅏ"],"ㅙ":["ㅗ","ㅐ"],"ㅚ":["ㅗ","ㅣ"],"ㅝ":["ㅜ","ㅓ"],"ㅞ":["ㅜ","ㅔ"],"ㅟ":["ㅜ","ㅣ"],"ㅢ":["ㅡ","ㅣ"] };
const CSPLIT = { "ㄳ":["ㄱ","ㅅ"],"ㄵ":["ㄴ","ㅈ"],"ㄶ":["ㄴ","ㅎ"],"ㄺ":["ㄹ","ㄱ"],"ㄻ":["ㄹ","ㅁ"],"ㄼ":["ㄹ","ㅂ"],"ㄽ":["ㄹ","ㅅ"],"ㄾ":["ㄹ","ㅌ"],"ㄿ":["ㄹ","ㅍ"],"ㅀ":["ㄹ","ㅎ"],"ㅄ":["ㅂ","ㅅ"] };

function toUnits(text) {
  return [...text].map(ch => {
    const c = ch.charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) {
      const o = c - 0xAC00;
      const cho = CHO[Math.floor(o / 588)], jung = JUNG[Math.floor((o % 588) / 28)], jong = JONG[o % 28];
      const jp = VSPLIT[jung] || [jung];
      const fp = jong ? (CSPLIT[jong] || [jong]) : [];
      return { ch, hangul: true, cho, jung, jong, jp, fp, keys: [cho, ...jp, ...fp] };
    }
    if (REV[ch]) return { ch, hangul: false, keys: [ch] };
    return { ch, hangul: false, keys: [] }; // 打てない記号は自動で飛ばす
  });
}
function compose(cho, jung, jong) {
  return String.fromCharCode(0xAC00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong || ""));
}
function partial(u, k) {
  if (!u.hangul || k >= u.keys.length) return u.ch;
  if (k <= 0) return "";
  if (k === 1) return u.cho;
  const vt = Math.min(k - 1, u.jp.length);
  const v = vt === u.jp.length ? u.jung : u.jp[0];
  const ft = k - 1 - u.jp.length;
  let f = "";
  if (ft > 0) f = ft === u.fp.length ? u.jong : u.fp[0];
  return compose(u.cho, v, f);
}

/* ================= 効果音 ================= */
let actx = null, buffers = {}, soundOn = true;
try { soundOn = localStorage.getItem("ut-sound") !== "off"; } catch (e) {}
function initAudio() {
  if (actx) { if (actx.state === "suspended") actx.resume(); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    for (const [name, b64] of Object.entries(SOUND_B64)) {
      const bin = atob(b64), arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      actx.decodeAudioData(arr.buffer).then(buf => { buffers[name] = buf; }).catch(() => {});
    }
  } catch (e) { actx = null; }
}
function play(name) {
  if (!soundOn || !actx) return;
  try {
    const t = actx.currentTime, out = actx.createGain();
    out.gain.value = 1.0;
    out.connect(actx.destination);
    if (name === "click") {
      // ボタンのクリック音：短く軽い「ポッ」
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(1100, t);
      o.frequency.exponentialRampToValueAtTime(620, t + 0.05);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + 0.08);
      return;
    }
    if (name === "miss") {
      // 静かなミス音：低くやわらかい「ポン」
      const o = actx.createOscillator(), g = actx.createGain(), lp = actx.createBiquadFilter();
      o.type = "sine";
      o.frequency.setValueAtTime(240, t);
      o.frequency.exponentialRampToValueAtTime(170, t + 0.12);
      lp.type = "lowpass"; lp.frequency.value = 700;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.28, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(lp); lp.connect(g); g.connect(out);
      o.start(t); o.stop(t + 0.18);
      return;
    }
    // 打鍵音：メカニカルキーボード風の「コトッ」
    if (!play._noise) {
      const len = Math.floor(actx.sampleRate * 0.03), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      play._noise = buf;
    }
    const pitch = 0.94 + Math.random() * 0.12; // 毎回少し揺らして自然に
    const n = actx.createBufferSource(), bp = actx.createBiquadFilter(), ng = actx.createGain();
    n.buffer = play._noise; n.playbackRate.value = pitch;
    bp.type = "bandpass"; bp.frequency.value = 3200 * pitch; bp.Q.value = 0.9;
    ng.gain.setValueAtTime(0.7, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(bp); bp.connect(ng); ng.connect(out);
    n.start(t);
    const o = actx.createOscillator(), og = actx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(190 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.05);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.5, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(og); og.connect(out);
    o.start(t); o.stop(t + 0.07);
  } catch (e) {}
}

/* ================= DOM ================= */
const $ = id => document.getElementById(id);
const menuEl = $("menu"), gameEl = $("game"), resultEl = $("result"), stage = $("stage"), kbEl = $("kb"), input = $("hiddenInput");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

/* キーボード生成 */
const keyEls = {};
ROWS.forEach((row, ri) => {
  const r = document.createElement("div");
  r.className = "kb-row" + (ri === 3 ? " space-row" : "");
  row.forEach(code => {
    const k = document.createElement("div");
    k.className = "key";
    if (code === "Space") { k.classList.add("space"); k.textContent = "Space"; }
    else if (code.startsWith("Shift")) { k.classList.add("wide"); k.textContent = "Shift"; }
    else {
      const en = { Comma: ",", Period: ".", Slash: "/" }[code] || code.replace("Key", "");
      k.innerHTML = `<span class="en">${esc(en)}</span><span class="ko">${esc(KEY[code])}</span>`;
    }
    k.style.setProperty("--fc", `var(--fg-${FTYPE[FINGER[code].slice(1)]})`);
    keyEls[code] = k;
    r.appendChild(k);
  });
  kbEl.appendChild(r);
});

/* 両手の図 */
const fingerEls = {};
const handsEl = $("hands");
function buildHand(side) {
  const order = side === "L" ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5];
  const height = { 1: "42%", 2: "80%", 3: "92%", 4: "80%", 5: "58%" };
  const wrap = document.createElement("div");
  wrap.className = "hand";
  const fs = document.createElement("div");
  fs.className = "fingers";
  order.forEach(n => {
    const f = document.createElement("i");
    f.className = "finger";
    f.style.setProperty("--h", height[n]);
    f.style.setProperty("--fc", `var(--fg-${FTYPE[n]})`);
    f.title = (side === "L" ? "左手・" : "右手・") + FNAME[n];
    fingerEls[side + n] = f;
    fs.appendChild(f);
  });
  wrap.append(fs, Object.assign(document.createElement("div"), { className: "palm" }),
    Object.assign(document.createElement("div"), { className: "hand-lab", textContent: side === "L" ? "左手" : "右手" }));
  return wrap;
}
const fingerText = Object.assign(document.createElement("div"), { className: "finger-text", id: "fingerText" });
handsEl.append(buildHand("L"), fingerText, buildHand("R"));
function fingerLabel(f) {
  const n = f.slice(1);
  if (f === "T1") return "親指";
  return (f[0] === "L" ? "左手・" : "右手・") + FNAME[n];
}
function showFingers(list) {
  for (const el of Object.values(fingerEls)) el.classList.remove("on");
  if (!list.length) { fingerText.innerHTML = ""; return; }
  list.forEach(f => {
    if (f === "T1") { fingerEls.L1.classList.add("on"); fingerEls.R1.classList.add("on"); }
    else fingerEls[f].classList.add("on");
  });
  const dot = f => `<span class="dot" style="--fc:var(--fg-${FTYPE[f.slice(1)]})"></span>`;
  fingerText.innerHTML = `${dot(list[0])}${fingerLabel(list[0])}` +
    (list[1] ? `<span class="plus">＋ ${fingerLabel(list[1])}でShift</span>` : "");
}
function setShiftLabels(on) {
  for (const code in KEY) {
    const lab = keyEls[code] && keyEls[code].querySelector(".ko");
    if (lab) lab.textContent = on && SHIFT[code] ? SHIFT[code] : KEY[code];
  }
}

/* ================= メニュー ================= */
const entries = DATA.entries || [];
const lessonOpts = $("lessonOpts");
lessonOpts.innerHTML =
  `<label class="opt"><input type="radio" name="lesson" value="all" id="lesson-all" checked><span>すべて<small>${entries.filter(e => e.kind === "word").length}語</small></span></label>` +
  (DATA.groups || []).map((g, gi) => {
    const lvBadge = lv => lv ? `<i class="lv lv-${({初級:1,中級:2,上級:3})[lv]}">${lv}</i>` : "";
    const lessonMap = Object.fromEntries((DATA.lessons || []).map(l => [l.id, l]));
    const cnt = entries.filter(e => e.group === g.id && e.kind === "word").length;
    return `<details class="grp"><summary>${esc(g.id)} ${esc(g.title)}<small>${cnt}語</small></summary><div class="grp-body">` +
      `<label class="opt"><input type="radio" name="lesson" value="g:${esc(g.id)}" id="grp-${gi}"><span>${esc(g.id)}をすべて<small>${esc(g.title)}</small></span></label>` +
      g.lessons.map((id, i) => `<label class="opt"><input type="radio" name="lesson" value="${esc(id)}" id="lesson-${gi}-${i}"><span>${esc(id)}${lvBadge((lessonMap[id] || {}).level)}<small>${esc((lessonMap[id] || {}).title || "")}</small></span></label>`).join("") +
      `</div></details>`;
  }).join("");
function syncLessonSum() {
  const el = document.querySelector('input[name="lesson"]:checked');
  if (el) $("lessonSum").innerHTML = el.nextElementSibling.innerHTML;
}
lessonOpts.addEventListener("change", () => { syncLessonSum(); $("lessonDrop").open = false; });
document.addEventListener("click", e => { if (!$("lessonDrop").contains(e.target)) $("lessonDrop").open = false; });
syncLessonSum();

const getVal = name => (document.querySelector(`input[name="${name}"]:checked`) || {}).value;
function configKey() { const lv = getVal("level"); return `${getVal("lesson")}|${getVal("kind")}|${getVal("count")}` + (lv && lv !== "all" ? `|${lv}` : ""); }
function poolFor() {
  const lesson = getVal("lesson"), kind = getVal("kind"), level = getVal("level") || "all";
  return entries.filter(e =>
    (level === "all" || e.level === level) &&
    (lesson === "all" || e.lesson === lesson || lesson === "g:" + e.group) &&
    (kind === "mix" || e.kind === kind) &&
    toUnits(e.ko).some(u => u.keys.length));
}
// 保存データは形を検査してから使う（壊れた値・想定外の型は捨てる）
function loadBest() {
  let raw;
  try { raw = JSON.parse(localStorage.getItem("ut-best") || "{}"); } catch (e) { return {}; }
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const num = v => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e7;
  for (const [k, v] of Object.entries(raw)) {
    if (typeof k !== "string" || k.length > 200 || !v || typeof v !== "object") continue;
    if (num(v.score) && num(v.kpm) && num(v.acc)) out[k] = { score: v.score, kpm: v.kpm, acc: v.acc };
  }
  return out;
}
function saveBest(obj) { try { localStorage.setItem("ut-best", JSON.stringify(obj)); } catch (e) {} }
function refreshLevelCounts() {
  const kind = getVal("kind"), lesson = getVal("lesson");
  for (const lv of ["all", "初級", "中級", "上級"]) {
    const n = entries.filter(e => (lv === "all" || e.level === lv) && (kind === "mix" || e.kind === kind) &&
      (lesson === "all" || e.lesson === lesson || lesson === "g:" + e.group)).length;
    const el = $("lvN-" + lv); if (el) el.textContent = `${n}件`;
  }
}
function refreshMenu() {
  refreshLevelCounts();
  const pool = poolFor(), n = +getVal("count");
  const q = n ? Math.min(n, pool.length) : pool.length;
  $("pool").textContent = pool.length ? `出題候補 ${pool.length} 件 → 今回 ${q} 問` : "この組み合わせの問題はまだありません";
  $("startBtn").disabled = !pool.length;
  const b = loadBest()[configKey()];
  $("bestLine").textContent = b ? `この設定の自己ベスト：${b.score} 点（${b.kpm} 打/分・正確率 ${b.acc}%）` : "";
}
$("setup").addEventListener("change", refreshMenu);
$("setup").addEventListener("submit", e => { e.preventDefault(); startFromMenu(); });
if (matchMedia("(hover: none) and (pointer: coarse)").matches) $("touchNote").hidden = false;
$("foot").textContent = `単語データ：ウリマル学習/vocab より ${DATA.built || "—"} に生成（${(DATA.groups || []).length}まとめ・${(DATA.lessons || []).length}回分・${entries.length}件）`;

/* ================= みんなで競う（Firebase と REST で直接通信。外部スクリプトは読み込まない） =================
   FIREBASE の apiKey / projectId は Firebase コンソール「プロジェクトの設定 → マイアプリ（ウェブ）」の値。
   ウェブ用の apiKey は公開前提の識別子（秘密鍵ではない）。書き込みの制限は Firestore のセキュリティルールで行う。
   空のままなら競うモードは「送信しない」状態で遊べる。 */
const FIREBASE = { apiKey: "AIzaSyBhnpyN7t4RGMuvH3vYTykdq5N0H4MRjRw", projectId: "urimal-typing" };
const NET_ON = !!(FIREBASE.apiKey && FIREBASE.projectId);
const DAILY_N = 20, TA_SEC = 60;
const TA_LV = { all: "", lv1: "初級", lv2: "中級", lv3: "上級" };
const TA_LABEL = { all: "すべて", lv1: "初級", lv2: "中級", lv3: "上級" };
let mode = "practice"; // practice | daily | ta
let taLevel = "all";

function jstDate() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
// 文字列から決まる乱数（日付が同じなら全員同じ出題になる）
function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const typeable = e => e.kind === "word" && e.cat !== "総復習テスト" && toUnits(e.ko).some(u => u.keys.length);
function dailySet(date) {
  const pool = entries.filter(typeable).sort((a, b) => a.ko < b.ko ? -1 : a.ko > b.ko ? 1 : 0);
  const rnd = seeded("daily-" + date), out = [], used = new Set();
  const n = Math.min(DAILY_N, new Set(pool.map(e => e.ko)).size);
  while (out.length < n) {
    const e = pool[Math.floor(rnd() * pool.length)];
    if (!used.has(e.ko)) { used.add(e.ko); out.push(e); }
  }
  return out;
}
function taPool(lv) { return entries.filter(e => typeable(e) && (!TA_LV[lv] || e.level === TA_LV[lv])); }

/* ニックネーム */
const NG_WORDS = ["死ね", "しね", "殺す", "ころす", "fuck", "shit", "sex", "セックス", "ちんこ", "まんこ", "씨발", "시발", "좆", "병신", "admin", "運営", "管理者"];
function cleanName(s) {
  return String(s || "").normalize("NFKC").replace(/[\u0000-\u001f\u007f<>"'`&\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 12);
}
function nameProblem(s) {
  if (!s) return "ニックネームを入れてください";
  const low = s.toLowerCase().replace(/\s/g, "");
  if (NG_WORDS.some(w => low.includes(w))) return "そのニックネームは使えません";
  return "";
}
const nickInput = $("nickInput");
try { nickInput.value = cleanName(localStorage.getItem("ut-nick")); } catch (e) {}
nickInput.addEventListener("change", () => {
  nickInput.value = cleanName(nickInput.value);
  try { localStorage.setItem("ut-nick", nickInput.value); } catch (e) {}
});
if (!NET_ON) $("competeNote").insertAdjacentHTML("afterbegin", "<b>※ ランキングはまだ準備中です（遊べますが記録は送信されません）。</b><br>");

/* 匿名ログイン（Firebase Auth REST）。トークンはこのブラウザにだけ保存 */
const AUTH_KEY = "ut-auth";
function loadAuth() {
  try {
    const a = JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
    if (a && typeof a.uid === "string" && typeof a.refreshToken === "string") return a;
  } catch (e) {}
  return null;
}
function saveAuth(a) { try { localStorage.setItem(AUTH_KEY, JSON.stringify(a)); } catch (e) {} }
async function getAuth() {
  let a = loadAuth();
  if (a && a.idToken && a.exp > Date.now() + 60e3) return a;
  const key = encodeURIComponent(FIREBASE.apiKey);
  if (a) {
    const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${key}`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.refreshToken)
    });
    if (r.ok) {
      const j = await r.json();
      a = { uid: j.user_id, idToken: j.id_token, refreshToken: j.refresh_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 };
      saveAuth(a); return a;
    }
  }
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${key}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true })
  });
  if (!r.ok) throw new Error("auth " + r.status);
  const j = await r.json();
  a = { uid: j.localId, idToken: j.idToken, refreshToken: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 };
  saveAuth(a); return a;
}

/* Firestore REST：boards/{ボード}/scores/{uid} に1人1件 */
const fsBase = () => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE.projectId)}/databases/(default)/documents`;
async function submitScore(board, rec) {
  const a = await getAuth();
  const fields = {
    name: { stringValue: rec.name },
    score: { integerValue: String(rec.score) },
    acc: { doubleValue: rec.acc },
    kpm: { integerValue: String(rec.kpm) }
  };
  const r = await fetch(`${fsBase()}/boards/${board}/scores/${encodeURIComponent(a.uid)}`, {
    method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.idToken },
    body: JSON.stringify({ fields })
  });
  if (r.status === 403) return "denied"; // ルールで拒否（今日は送信済み／自己ベスト未満）
  if (!r.ok) throw new Error("http " + r.status);
  return "ok";
}
async function fetchTop(board, n = 30) {
  const body = { structuredQuery: { from: [{ collectionId: "scores" }], orderBy: [{ field: { fieldPath: "score" }, direction: "DESCENDING" }], limit: n } };
  const r = await fetch(`${fsBase()}/boards/${board}:runQuery?key=${encodeURIComponent(FIREBASE.apiKey)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error("http " + r.status);
  const rows = await r.json();
  const num = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  return (Array.isArray(rows) ? rows : []).filter(x => x && x.document).map(x => {
    const f = x.document.fields || {};
    return {
      uid: String(x.document.name || "").split("/").pop(),
      name: cleanName((f.name || {}).stringValue) || "?",
      score: num((f.score || {}).integerValue),
      acc: num((f.acc || {}).doubleValue ?? (f.acc || {}).integerValue),
      kpm: num((f.kpm || {}).integerValue)
    };
  });
}
const boardOf = () => mode === "daily" ? "daily_" + questions._date : "ta60_" + taLevel;

/* ランキング画面 */
const rankEl = $("ranking");
let rankBoard = "daily";
async function showRanking(board) {
  rankBoard = board || rankBoard;
  state = "ranking";
  show(rankEl);
  for (const b of $("rankTabs").querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.board === rankBoard));
  const body = $("rankBody"), msg = $("rankMsg");
  body.innerHTML = ""; msg.classList.remove("err");
  if (!NET_ON) { msg.textContent = "ランキングはまだ準備中です。"; return; }
  const want = rankBoard, id = want === "daily" ? "daily_" + jstDate() : want;
  msg.textContent = "読み込み中…";
  try {
    const rows = await fetchTop(id);
    if (state !== "ranking" || rankBoard !== want) return; // 別のタブに切り替わった
    const me = (loadAuth() || {}).uid;
    body.innerHTML = rows.map((r, i) => `<tr class="${r.uid === me ? "me" : ""}"><td style="text-align:right">${i + 1}</td><td>${esc(r.name)}</td><td style="text-align:right">${r.score}</td><td style="text-align:right">${r.acc}%</td><td style="text-align:right">${r.kpm}</td></tr>`).join("");
    msg.textContent = rows.length ? (rankBoard === "daily" ? `${jstDate()} の記録（毎日0時にリセット）` : "自己ベストの記録") : "まだ記録がありません。";
  } catch (e) {
    msg.textContent = "読み込めませんでした（通信エラー）"; msg.classList.add("err");
  }
}
$("rankTabs").addEventListener("click", e => { const b = e.target.closest("button[data-board]"); if (b) showRanking(b.dataset.board); });
$("rankBtn").addEventListener("click", () => showRanking("daily"));
$("rankBackBtn").addEventListener("click", () => toMenu());

function competeName() {
  const n = cleanName(nickInput.value);
  nickInput.value = n;
  const p = nameProblem(n);
  if (p) { alert(p); nickInput.focus(); return null; }
  try { localStorage.setItem("ut-nick", n); } catch (e) {}
  return n;
}
function startDaily() {
  if (!competeName()) return;
  const date = jstDate();
  mode = "daily";
  questions = dailySet(date);
  questions._date = date; questions._fromMenu = false;
  let done = "";
  try { done = localStorage.getItem("ut-daily-done") || ""; } catch (e) {}
  questions._official = NET_ON && done !== date;
  initAudio();
  toReady();
}
function startTA() {
  if (!competeName()) return;
  taLevel = $("taLevel").value in TA_LV ? $("taLevel").value : "all";
  const pool = taPool(taLevel);
  if (!pool.length) return;
  mode = "ta";
  lastPool = pool;
  questions = shuffle([...pool]);
  questions._fromMenu = false;
  initAudio();
  toReady();
}
$("dailyBtn").addEventListener("click", startDaily);
$("taBtn").addEventListener("click", startTA);

async function afterCompete(rec) {
  const msg = $("netMsg");
  msg.classList.remove("err");
  if (!NET_ON) { msg.textContent = "ランキングは準備中のため、記録は送信していません。"; return; }
  if (mode === "daily" && !questions._official) { msg.textContent = "今日の本番は済んでいるので、今回は練習です（送信しません）。"; return; }
  msg.textContent = "記録を送信中…";
  try {
    const r = await submitScore(boardOf(), rec);
    msg.textContent = r === "ok" ? "ランキングに記録しました。"
      : mode === "ta" ? "自己ベストに届かなかったので、ランキングは更新していません。" : "今日の記録はすでに登録されています。";
  } catch (e) {
    msg.textContent = "送信できませんでした（通信エラー）。"; msg.classList.add("err");
  }
}

/* ================= ゲーム状態 ================= */
let questions = [], qi = 0, cur = null, flat = [], pos = 0;
let state = "title"; // title | menu | ready | play | result
let score = 0, correct = 0, miss = 0, startTime = 0, qStart = 0, timer = null, lastPool = [];
const missBy = new Map();
let resultShownAt = 0;

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function fmt(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0"), s = String(Math.floor(sec % 60)).padStart(2, "0");
  return `${m}:${s}.${Math.floor((sec % 1) * 10)}`;
}
function show(el) { for (const s of [$("title"), menuEl, gameEl, resultEl, $("ranking")]) s.hidden = s !== el; }

function startFromMenu() {
  const pool = poolFor();
  if (!pool.length) return;
  mode = "practice";
  const n = +getVal("count");
  lastPool = pool;
  questions = shuffle([...pool]).slice(0, n || pool.length);
  questions._key = configKey(); questions._fromMenu = true;
  initAudio();
  toReady();
}
function startWith(list) {
  questions = shuffle([...list]);
  toReady();
}
function toReady() {
  clearInterval(timer);
  state = "ready";
  score = 0; correct = 0; miss = 0; qi = 0; missBy.clear();
  show(gameEl);
  $("hudTime").textContent = "00:00.0";
  updateHud();
  $("bar").style.width = "0%";
  clearHi();
  if (mode === "ta") $("hudTime").textContent = fmt(TA_SEC);
  const countLine = mode === "daily"
    ? `今日のチャレンジ（${esc(questions._date)}）全 ${questions.length} 問<br>${questions._official ? "本番：最初の1回だけ記録されます" : "練習：記録はされません"}`
    : mode === "ta" ? `60秒タイムアタック（${esc(TA_LABEL[taLevel])}）<br>60秒でできるだけ多く打とう`
    : `全 ${questions.length} 問`;
  stage.innerHTML = `
    <div class="ready">
      <div class="big">스페이스로 시작</div>
      <div>スペースキーで開始</div>
      <div class="count">${countLine}</div>
      <div class="hint">IMEが日本語入力のままでも大丈夫です。<kbd>Esc</kbd> でやり直し</div>
    </div>`;
  focusInput();
}
function begin() {
  state = "play";
  startTime = performance.now();
  if (mode === "daily" && questions._official) {
    try { localStorage.setItem("ut-daily-done", questions._date); } catch (e) {} // 始めた時点で本番を消費
  }
  timer = setInterval(() => {
    const el = (performance.now() - startTime) / 1000;
    if (mode === "ta") {
      $("hudTime").textContent = fmt(Math.max(0, TA_SEC - el));
      if (el >= TA_SEC && (state === "play" || state === "between")) finish();
    } else $("hudTime").textContent = fmt(el);
  }, 100);
  nextQuestion();
}
function nextQuestion() {
  if (mode === "ta" && qi >= questions.length) {
    const more = shuffle([...lastPool]);
    for (const e of more) questions.push(e);
  }
  if (qi >= questions.length) return finish();
  cur = questions[qi];
  const units = toUnits(cur.ko);
  flat = [];
  units.forEach((u, ui) => u.keys.forEach((j, ki) => flat.push({ j, ui, ki })));
  cur._units = units;
  pos = 0;
  qStart = performance.now();
  renderQuestion();
  updateHud();
}
function updateHud() {
  $("hudScore").textContent = score;
  const t = correct + miss;
  $("hudAcc").textContent = t ? `${Math.round(correct / t * 100)}%` : "—";
  if (mode === "ta") {
    $("hudQ").textContent = `${qi} 語`;
    $("bar").style.width = `${Math.min(100, state === "play" || state === "between" ? (performance.now() - startTime) / 10 / TA_SEC : 0)}%`;
    return;
  }
  $("hudQ").textContent = `${Math.min(qi + (state === "play" ? 1 : 0), questions.length)} / ${questions.length}`;
  $("bar").style.width = `${questions.length ? qi / questions.length * 100 : 0}%`;
}

function renderQuestion() {
  const e = cur;
  const kindLab = e.kind === "word" ? "単語" : "例文";
  stage.innerHTML = `
    <div class="meta">${e.level ? `<span class="tag lvtag lv-${({初級:1,中級:2,上級:3})[e.level]}">${esc(e.level)}</span>` : ""}<span class="tag ltag">${esc(e.lesson)}</span><span class="tag ctag">${esc(e.cat || kindLab)}</span><span class="tag">${kindLab}</span></div>
    <div class="target" id="target" aria-label="打つ言葉"></div>
    <div class="cells" id="cells"></div>
    <div class="reading">${esc(e.read)}</div>
    <div class="gloss">${esc(e.ja)}${e.hanja ? `<span class="hanja">${esc(e.hanja)}</span>` : ""}</div>
    <div class="jamo" id="jamo"></div>`;
  paint();
}
// "노동（ノドン）／…" → ハングル部分に取り消し線
function southHtml(s) {
  return esc(s).replace(/([가-힣][가-힣 ]*)/g, '<span class="ko">$1</span>');
}
function paint() {
  const units = cur._units;
  const at = pos < flat.length ? flat[pos] : null;
  const cellsEl = $("cells");
  cellsEl.innerHTML = units.map((u, ui) => {
    const blank = u.ch === " ";
    const punct = !u.hangul && !blank;
    let cls = "cell" + (blank ? " blank" : "") + (punct ? " punct" : "");
    let inner = "";
    const doneUnit = !at || ui < at.ui;
    if (doneUnit) { cls += " done"; inner = `<b>${esc(u.ch)}</b>`; }
    else if (ui === at.ui) {
      cls += " now";
      const p = partial(u, at.ki);
      inner = p ? `<b class="under">${esc(u.ch)}</b><b>${esc(p)}</b>` : `<b class="ghost">${esc(u.ch)}</b>`;
    } else inner = `<b>${esc(u.ch)}</b>`;
    return `<div class="${cls}">${blank ? "" : inner}</div>`;
  }).join("");

  $("target").innerHTML = units.map((u, ui) => {
    const c = !at || ui < at.ui ? "d" : ui === at.ui ? "n" : "u";
    return `<span class="${c}">${u.ch === " " ? "&nbsp;" : esc(u.ch)}</span>`;
  }).join("");

  $("jamo").innerHTML = flat.map((f, i) => {
    const sym = f.j === " " ? "␣" : f.j;
    const c = i < pos ? "d" : i === pos ? "c" : "u";
    return `<span class="${c}">${esc(sym)}</span>`;
  }).join("");

  clearHi();
  if (at) {
    const r = REV[at.j];
    if (r) {
      keyEls[r.code] && keyEls[r.code].classList.add("hi");
      const f = FINGER[r.code], list = [f];
      if (r.shift) { // Shiftは反対の手の小指で押す
        const sc = f[0] === "L" ? "ShiftRight" : "ShiftLeft";
        keyEls[sc].classList.add("hi");
        list.push(FINGER[sc]);
      }
      showFingers(list);
    }
  }
}
function clearHi() { for (const k of Object.values(keyEls)) k.classList.remove("hi"); showFingers([]); }
function flash(code, bad) {
  const k = keyEls[code];
  if (!k) return;
  k.classList.add("press");
  if (bad) k.classList.add("bad");
  setTimeout(() => k.classList.remove("press", "bad"), 120);
}

function onType(code, shift) {
  const expected = flat[pos].j;
  const typed = (shift && SHIFT[code]) || KEY[code];
  if (!typed) return;
  if (typed === expected) {
    play("key"); flash(code, false);
    score += 10; correct++; pos++;
    if (pos >= flat.length) {
      score += 100;
      if ((performance.now() - qStart) / 1000 <= 10) score += 50;
      qi++;
      paint(); updateHud();
      clearHi();
      state = "between";
      setTimeout(() => { if (state === "between") { state = "play"; nextQuestion(); } }, 160);
      return;
    }
    paint(); updateHud();
  } else {
    play("miss"); flash(code, true);
    score -= 1; miss++;
    missBy.set(cur.id, (missBy.get(cur.id) || 0) + 1);
    updateHud();
    gameEl.classList.remove("shake"); void gameEl.offsetWidth; gameEl.classList.add("shake");
  }
}

function finish() {
  clearInterval(timer);
  state = "result";
  resultShownAt = performance.now();
  const sec = mode === "ta" ? TA_SEC : (performance.now() - startTime) / 1000;
  $("netMsg").textContent = "";
  const total = correct + miss;
  const acc = total ? Math.round(correct / total * 1000) / 10 : 0;
  const kpm = sec > 0 ? Math.round(correct / sec * 60) : 0;
  $("rScore").textContent = score;
  $("rTime").textContent = fmt(sec);
  $("rKpm").textContent = kpm;
  $("rAcc").textContent = `${acc}%`;
  $("rKeys").textContent = `${correct} / ${total}`;
  $("rMiss").textContent = miss;

  // 自己ベスト（メニューから始めた通常プレイのみ）
  if (questions._fromMenu !== false) {
    const best = loadBest(), key = questions._key;
    if (key && (!best[key] || score > best[key].score)) {
      best[key] = { score, kpm, acc };
      saveBest(best);
      $("rScore").insertAdjacentHTML("beforeend", `<span class="newbest">自己ベスト</span>`);
    }
  }

  if (mode !== "practice") {
    const lab = mode === "daily" ? `今日のチャレンジ${questions._official ? "" : "（練習）"}` : `60秒タイムアタック・${TA_LABEL[taLevel]}（${qi}語）`;
    $("rScore").insertAdjacentHTML("beforeend", `<span class="mode-badge">${esc(lab)}</span>`);
    afterCompete({ name: cleanName(nickInput.value), score: Math.max(0, score), acc, kpm });
  }

  const played = mode === "ta" ? questions.slice(0, Math.min(qi + 1, questions.length)) : questions;
  const rows = [...new Set(played)].sort((a, b) => (missBy.get(b.id) || 0) - (missBy.get(a.id) || 0));
  $("reviewBody").innerHTML = rows.map(e => {
    const m = missBy.get(e.id) || 0;
    return `<tr class="${m ? "weak" : ""}"><td class="ko">${esc(e.ko)}</td><td>${esc(e.read)}</td><td>${esc(e.ja)}</td><td class="miss">${m}</td></tr>`;
  }).join("");
  $("weakBtn").disabled = !rows.some(e => missBy.get(e.id));
  $("weakBtn").dataset.ids = rows.filter(e => missBy.get(e.id)).map(e => e.id).join(",");
  show(resultEl);
  input.blur();
}

/* ================= 入力 ================= */
function focusInput() { if (state === "ready" || state === "play" || state === "between") input.focus({ preventScroll: true }); }

document.addEventListener("keydown", e => {
  if (e.key === "Shift") setShiftLabels(true);
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (state === "title") {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toMenu(); }
    return;
  }
  if (state === "menu") {
    const a = document.activeElement || {};
    const busy = a.tagName === "BUTTON" || a.tagName === "SELECT" || (a.tagName === "INPUT" && a.type === "text");
    if (e.key === "Enter" && !e.isComposing && !busy) {
      e.preventDefault(); startFromMenu();
    }
    return;
  }
  if (state === "ranking") {
    if (e.key === "Escape") { e.preventDefault(); toMenu(); }
    return;
  }
  if (state === "result") {
    if (performance.now() - resultShownAt < 600) return;
    if (e.key === "Enter") { e.preventDefault(); $("againBtn").click(); }
    else if (e.key === "Escape") { e.preventDefault(); toMenu(); }
    return;
  }

  // ready / play: ブラウザ・IMEの動作を止めてキー位置で判定
  e.preventDefault();
  if (e.code === "Escape") { toReady(); return; }
  if (e.code === "Tab") { toMenu(); return; }
  if (e.repeat) return;
  if (state === "ready") { if (e.code === "Space") begin(); return; }
  if (state === "play" && (KEY[e.code] !== undefined)) onType(e.code, e.shiftKey);
});
document.addEventListener("keyup", e => { if (e.key === "Shift") setShiftLabels(false); });
window.addEventListener("blur", () => setShiftLabels(false));
gameEl.addEventListener("click", focusInput);

function toMenu() {
  clearInterval(timer);
  state = "menu";
  clearHi();
  show(menuEl);
  refreshMenu();
  $("startBtn").focus({ preventScroll: true });
}
$("titleStartBtn").addEventListener("click", toMenu);
$("quitBtn").addEventListener("click", e => { e.stopPropagation(); toMenu(); });
$("menuBtn").addEventListener("click", toMenu);
$("againBtn").addEventListener("click", () => {
  if (mode === "daily") return startDaily();
  if (mode === "ta") return startTA();
  const prev = questions;
  questions = shuffle([...prev]);
  questions._key = prev._key; questions._fromMenu = prev._fromMenu;
  toReady();
});
$("weakBtn").addEventListener("click", () => {
  const ids = new Set(($("weakBtn").dataset.ids || "").split(",").filter(Boolean).map(Number));
  const list = entries.filter(e => ids.has(e.id));
  if (!list.length) return;
  mode = "practice";
  questions = shuffle(list);
  questions._fromMenu = false;
  toReady();
});
$("soundBtn").addEventListener("click", () => {
  soundOn = !soundOn;
  try { localStorage.setItem("ut-sound", soundOn ? "on" : "off"); } catch (e) {}
  syncSoundBtn();
  if (soundOn) initAudio();
});
function syncSoundBtn() {
  $("soundBtn").textContent = soundOn ? "音：オン" : "音：オフ";
  $("soundBtn").setAttribute("aria-pressed", String(soundOn));
}

syncSoundBtn();
// 例文が入っていないデータ（公開版）では「例文」「ミックス」を隠す
if (!entries.some(e => e.kind === "sentence")) {
  for (const id of ["kind-sentence", "kind-mix"]) $(id).closest("label").hidden = true;
  $("kind-word").checked = true;
}
refreshMenu();

/* ボタン類のクリック音（ラベル→ラジオの二重発火は時間で間引く） */
let lastClickSnd = 0;
document.addEventListener("click", e => {
  if (!e.target.closest("button, summary, label.opt, .opt input")) return;
  const now = performance.now();
  if (now - lastClickSnd < 80) return;
  lastClickSnd = now;
  initAudio();
  play("click");
}, true);

/* ================= 学習フォルダー更新の自動読み込み =================
   build_words.py --watch（起動.bat）が vocab の変更を検知して index.html と version.js を更新する。
   タイトル・メニュー・結果画面にいる時だけ再読み込みする（プレイ中は待つ）。 */
let pendingReload = false;
function checkVersion() {
  const sc = document.createElement("script");
  sc.src = `version.js?t=${Date.now()}`;
  sc.onload = sc.onerror = () => {
    sc.remove();
    const v = window.VOCAB_VERSION;
    if (v && DATA.version && v !== DATA.version) pendingReload = true;
    if (pendingReload && (state === "title" || state === "menu" || state === "result")) {
      try { if (sessionStorage.getItem("ut-reloaded") === v) return; sessionStorage.setItem("ut-reloaded", v); } catch (e) {}
      location.reload();
    }
  };
  document.head.appendChild(sc);
}
if (location.protocol === "file:") setInterval(checkVersion, 3000); // 公開版では監視しない
})();
