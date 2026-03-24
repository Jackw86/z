// PitchIQ — app-main.js  v5 (clean build)
"use strict";

// ─────────────────────────────────────────────────────────────
//  STRIPE PAYMENT LINKS — replace with real links before launch
//  Create at: https://dashboard.stripe.com/payment-links
//  Once:   £4.99, success URL: https://YOUR-DOMAIN/?pro=success&plan=once
//  Annual: £9.99, success URL: https://YOUR-DOMAIN/?pro=success&plan=annual
// ─────────────────────────────────────────────────────────────
var STRIPE_PRO_ONCE   = 'https://buy.stripe.com/YOUR_ONCE_LINK';
var STRIPE_PRO_ANNUAL = 'https://buy.stripe.com/YOUR_ANNUAL_LINK';

// ── Check for Stripe return (pro purchase completed) ─────────
(function checkProReturn() {
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('pro') !== 'success') return;
    var plan = params.get('plan') || 'once';
    window.history.replaceState({}, '', window.location.pathname);
    setTimeout(function() {
      if (typeof grantPro === 'function') {
        grantPro(plan === 'annual' ? 365*24*60*60*1000 : null);
        if (typeof showToast === 'function')
          showToast(plan === 'annual' ? '⭐ PitchIQ Pro Annual activated!' : '🎉 PitchIQ unlocked forever!');
        if (typeof confetti === 'function') confetti({ particleCount:120, spread:80, origin:{y:.5} });
        if (typeof renderProfile === 'function') renderProfile();
        if (typeof renderPath === 'function') renderPath();
      }
    }, 800);
  } catch(e) {}
})();

var SCREEN_MAP = {
  "name-screen":"s-name","position-screen":"s-pos","home-screen":"s-path",
  "quiz-screen":"s-quiz","daily-screen":"s-daily","prizes-screen":"s-prizes",
  "cards-screen":"s-cards","profile-screen":"s-profile",
  "settings-screen":"s-settings","pro-screen":"s-pro",
  "drills-screen":"s-drills"
};
var NAV_SCREENS = ["s-path","s-cards","s-profile","s-daily","s-hub","s-prizes","s-drills","s-league"];
var _currentScreen = "";

window.showScreen = function(id) {
  var htmlId = SCREEN_MAP[id] || id;
  document.querySelectorAll(".screen").forEach(function(el) {
    el.classList.remove("on");
    el.classList.remove("hidden");
    el.style.display = "";
  });
  var target = document.getElementById(htmlId);
  if (!target) { console.error("[FB] screen not found:", htmlId); return; }
  target.classList.add("on");
  target.classList.remove("hidden");
  target.style.display = "";
  _currentScreen = htmlId;
  var nav = document.getElementById("main-nav");
  if (nav) nav.classList.toggle("hidden", NAV_SCREENS.indexOf(htmlId) === -1);
  function safe(fn) { try { if (typeof fn === "function") fn(); } catch(e) { console.warn("[FB] render err:", e); } }
  if (htmlId === "s-path")     { safe(renderPath); safe(renderDailyBanner); _updateHeader(); safe(updateHomeScreen); }
  if (htmlId === "s-daily")    { safe(renderDailyChallenge); }
  if (htmlId === "s-prizes")   { safe(renderPrizesScreen); }
  if (htmlId === "s-cards")    { safe(renderCollection); safe(window._updateCollCount); }
  if (htmlId === "s-profile")  { safe(renderProfile); }
  if (htmlId === "s-settings") { safe(renderSettings); }
  if (htmlId === "s-drills")   { safe(renderDrillsScreen); }
  if (htmlId === "s-pro")      { setTimeout(function(){ if(typeof selectProPlan==="function") selectProPlan(_selectedProPlan||"once"); },50); }
};

window.setNav = function(id) {
  document.querySelectorAll("#main-nav .nb").forEach(function(b) { b.classList.remove("on"); });
  var el = document.getElementById(id); if (el) el.classList.add("on");
};
window.setActiveNav = window.setNav;
window.goHome = function() {
  // Close any floating overlays before going home
  var fsi = document.getElementById('lvl-intro');
  if (fsi) { fsi.classList.add('hidden'); fsi.style.display = 'none'; }
  var card = document.getElementById('lvl-card');
  if (card) { card.classList.add('hidden'); card.style.display = 'none'; }
  var chapOverlay = document.getElementById('chapterLevelsOverlay');
  if (chapOverlay) chapOverlay.remove();
  // Close any floating overlays
  ['az-overlay','fut-pack-overlay','welcome-overlay','first-session-overlay'].forEach(function(id) {
    var el = document.getElementById(id); if (el) el.remove();
  });
  showScreen("s-path"); setNav("nb-path");
  updateHomeScreen();
};

// Global helpers needed by packs.js / games.js
window.el = function(id) { return document.getElementById(id); };
window.elId = window.el; // alias for path.js compatibility
window.showModal  = function(id) { var e=document.getElementById(id); if(e) e.classList.add("on"); };
window.closeModal = function(id) { var e=document.getElementById(id); if(e) e.classList.remove("on"); };

var _toastT = null;
window.showToast = function(msg, dur) {
  var t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(_toastT);
  _toastT = setTimeout(function() { t.classList.remove("show"); }, dur || 2600);
};

window.saveName = function() {
  var inp = document.getElementById("inp-name");
  var name = inp ? inp.value.trim() : "";
  console.log("[FB] name:", JSON.stringify(name));
  if (!name) { showToast("Enter your name ⚽"); return; }
  S.name = name;
  if (typeof saveState === "function") saveState();
  _buildPositionGrid();
  showScreen("s-pos");
};

function _buildPositionGrid() {
  var grid = document.getElementById("pos-grid");
  if (!grid) { console.error("[PitchIQ] pos-grid not found!"); return; }
  grid.innerHTML = "";
  var positions = [
    { id:"Striker",    emoji:"⚡", desc:"Goals & movement" },
    { id:"Midfielder", emoji:"🎯", desc:"Vision & passing" },
    { id:"Winger",     emoji:"💨", desc:"Speed & dribbling" },
    { id:"Full-Back",  emoji:"🛡️", desc:"Attack & defend" },
    { id:"Defender",   emoji:"🧱", desc:"Reading the game" },
    { id:"Goalkeeper", emoji:"🥅", desc:"Shot-stopping" }
  ];
  positions.forEach(function(p) {
    var btn = document.createElement("button");
    btn.onclick = function() { selectPos(p.id); };
    btn.style.cssText = "background:var(--s1);border:1.5px solid var(--b2);border-radius:16px;" +
      "padding:.85rem .7rem;display:flex;flex-direction:column;align-items:center;gap:.3rem;" +
      "cursor:pointer;transition:all .15s;font-family:'DM Sans',sans-serif;-webkit-tap-highlight-color:transparent;";
    var emo = document.createElement("div");
    emo.style.fontSize = "1.85rem"; emo.textContent = p.emoji;
    var nm = document.createElement("div");
    nm.style.cssText = "font-weight:800;font-size:.88rem;color:var(--t1);"; nm.textContent = p.id;
    var dc = document.createElement("div");
    dc.style.cssText = "font-size:.65rem;color:var(--t2);"; dc.textContent = p.desc;
    btn.appendChild(emo); btn.appendChild(nm); btn.appendChild(dc);
    grid.appendChild(btn);
  });
}

window.selectPos = function(pos) {
  S.position = pos;
  if (typeof saveState   === "function") saveState();
  if (typeof checkStreak === "function") checkStreak();
  _updateHeader();
  if (typeof renderPath        === "function") renderPath(); updateHomeScreen();
  if (typeof renderDailyBanner === "function") renderDailyBanner();
  showScreen("s-path");
  setNav("nb-path");
  // First session welcome moment
  showFirstSessionWelcome(pos);
  showToast("Welcome, " + S.name + "! Let’s build your football brain 🧠");
};

function _setText(id, val) { var e = document.getElementById(id); if (e) e.textContent = val; }

function _updateHeader() {
  // hdr-name-hero is the main name display in the stadium hero
  var _hn = document.getElementById("hdr-name-hero"); if(_hn) _hn.textContent = (S.name||"PLAYER").toUpperCase();
  // Streak displays
  var _sf = document.getElementById("streak-fire-num"); if(_sf) _sf.textContent = S.streak || 0;
  var _nbs = document.getElementById("nb-streak-num"); if(_nbs){ _nbs.textContent = S.streak||0; _nbs.style.display=(S.streak>0?"block":"none"); }
  // Position badge
  var _pb = document.getElementById("pos-badge"); if(_pb) _pb.textContent = S.position || "All-Rounder";
  _updateXPDisplay();
  _updateHeartsDisplay();
  updateHomeScreen();
}

function _updateXPDisplay() {
  if (typeof getLevelFromXP !== "function") return;
  var xp  = S.xp || 0;
  var lv  = getLevelFromXP(xp);
  var pct = typeof getLevelProgress === "function" ? getLevelProgress(xp) : 0;
  var nxt = typeof getXPToNext      === "function" ? getXPToNext(xp)      : 0;
  var ttl = typeof getLevelTitle    === "function" ? getLevelTitle(xp)    : "";
  _setText("ring-lv", lv); _setText("lv-title", ttl); _setText("lv-title2", "Level " + lv);
  _setText("xp-disp", xp.toLocaleString()); _setText("xp-next", nxt.toLocaleString());
  var fill = document.getElementById("xp-fill");
  if (fill) fill.style.width = pct + "%";
}

function _updateHeartsDisplay() {
  if (typeof getHearts !== "function") return;
  var h = getHearts(); var html = "";
  for (var i = 1; i <= 5; i++) {
    html += "<span style=\"" + (i > h ? "opacity:.2;filter:grayscale(1);" : "") + "\">❤️</span>";
  }
  ["hearts-hdr","quizHearts"].forEach(function(id) {
    var el = document.getElementById(id); if (el) el.innerHTML = html;
  });
}

// Level intro state
var _introState = { chapterId: null, levelNum: null };

window.openLevelIntro = function(chapterId, levelNum) {
  if (typeof getHearts === "function" && getHearts() <= 0) { _showHeartsModal(); return; }
  var ch = typeof getChapterById === "function" ? getChapterById(chapterId) : null;
  if (!ch) return;
  var lvDef = typeof CHAPTER_LEVELS !== "undefined" ? CHAPTER_LEVELS[levelNum - 1] : null;
  if (!lvDef) return;
  _introState = { chapterId: chapterId, levelNum: levelNum };
  var first = typeof hasSeenIntro === "function" ? !hasSeenIntro(chapterId, levelNum) : true;
  if (first) {
    // First time — show full intro screen
    _showFSI(ch, levelNum, lvDef);
  } else {
    // Repeat visit — straight into quiz, no friction
    if (typeof markIntroSeen === "function") markIntroSeen(chapterId, levelNum);
    if (typeof startLevelWithTips === "function") startLevelWithTips(chapterId, levelNum, false);
    else startChapterLevel(chapterId, levelNum);
  }
};

function _defaultQuote(n) {
  var q = ["Every great player started with the basics.",
           "Technique sharpens with practice. These questions will challenge you.",
           "This is where good players separate from average ones.",
           "Pro level knowledge. What coaches teach at academies.",
           "Only the best reach Level 5. A perfect score is required."];
  return q[(n-1)%q.length] || q[0];
}
function _defaultLearns(ch, levelNum, lvDef) {
  return [
    "Core concepts at " + lvDef.name + " level",
    ch.cat + " fundamentals for " + (S.position || "your position"),
    lvDef.desc,
    "Building toward Level " + Math.min(levelNum+1,5)
  ];
}

function _showFSI(ch, levelNum, lvDef) {
  var el = document.getElementById("lvl-intro");
  if (!el) { startChapterLevel(ch.id, levelNum); return; }

  var quote = (ch.levelQuotes && ch.levelQuotes[levelNum]) || _defaultQuote(levelNum);
  var qpp   = typeof QUESTIONS_PER_LEVEL !== "undefined" ? QUESTIONS_PER_LEVEL : 10;
  var xp    = S.xp || 0;
  var lv    = typeof getLevelFromXP === "function" ? getLevelFromXP(xp) : 1;
  var prog  = typeof getLevelProgress === "function" ? getLevelProgress(xp) : 0;
  var next  = typeof getXPToNext === "function" ? getXPToNext(xp) : 150;
  var title = typeof getLevelTitle === "function" ? getLevelTitle(xp) : "Grassroots Hero";

  _setText("fsi-emoji",   ch.emoji);
  _setText("fsi-chapter", ch.title);
  _setText("fsi-quote",   quote);

  var lvBadge = document.getElementById("fsi-level-name");
  if (lvBadge) {
    lvBadge.textContent = lvDef.icon + " Level " + lvDef.n + " — " + lvDef.name;
    lvBadge.style.background = lvDef.bg;
    lvBadge.style.borderColor = lvDef.border;
    lvBadge.style.color = lvDef.color;
  }

  var glow = document.getElementById("fsi-glow");
  if (glow) glow.style.background = "radial-gradient(circle at 50% 0," + lvDef.color + "22,transparent 60%)";

  _setText("fsi-ring-lv",  lv);
  _setText("fsi-lv-title", title);
  _setText("fsi-pos",      S.position || "Player");
  _setText("fsi-xp",       xp.toLocaleString());
  _setText("fsi-streak",   S.streak || 0);
  _setText("fsi-xp-next",  next.toLocaleString() + " XP to level " + (lv + 1));

  var ring = document.getElementById("fsi-ring");
  if (ring) ring.setAttribute("stroke-dashoffset", (125.7 - (125.7 * prog / 100)).toFixed(1));

  var bar = document.getElementById("fsi-xp-bar");
  if (bar) setTimeout(function(){ bar.style.width = prog + "%"; }, 80);

  var metaEl = document.getElementById("fsi-meta");
  if (metaEl) {
    metaEl.innerHTML =
      "<span class='pill' style='background:var(--s2);border:1px solid var(--b2);'>📝 " + qpp + " questions</span>" +
      "<span class='pill' style='background:" + lvDef.bg + ";border:1px solid " + lvDef.border + ";color:" + lvDef.color + ";'>✓ Pass: " + lvDef.pass + "/" + qpp + "</span>" +
      "<span class='pill' style='background:" + lvDef.bg + ";border:1px solid " + lvDef.border + ";color:" + lvDef.color + ";'>+" + lvDef.xp + " XP</span>";
  }

  var ctaBtn = document.getElementById("fsi-cta");
  if (ctaBtn) {
    ctaBtn.style.background = "linear-gradient(135deg," + lvDef.color + "," + lvDef.color + "bb)";
    var ctaTxt = document.getElementById("fsi-cta-txt");
    if (ctaTxt) ctaTxt.textContent = lvDef.cta || "Let's Go →";
  }

  el.classList.remove("hidden"); el.style.display = "flex";
}

window.closeFSI = function() { var e=document.getElementById("lvl-intro"); if(e){e.classList.add("hidden");e.style.display="none";} };
window.startFromFSI = function() {
  closeFSI();
  if (typeof markIntroSeen === "function") markIntroSeen(_introState.chapterId, _introState.levelNum);
  if (typeof startLevelWithTips === 'function') startLevelWithTips(_introState.chapterId, _introState.levelNum, false);
  else startChapterLevel(_introState.chapterId, _introState.levelNum);
};

function _showCard(ch, levelNum, lvDef) {
  var el = document.getElementById("lvl-card");
  if (!el) { startChapterLevel(ch.id, levelNum); return; }
  var quote  = (ch.levelQuotes && ch.levelQuotes[levelNum]) || _defaultQuote(levelNum);
  var learns = (ch.levelIntros && ch.levelIntros[levelNum]) || _defaultLearns(ch, levelNum, lvDef);
  var lvData = typeof getLevelData === "function" ? getLevelData(ch.id,levelNum) : {bestScore:0,attempts:0};
  var qpp    = typeof QUESTIONS_PER_LEVEL !== "undefined" ? QUESTIONS_PER_LEVEL : 6;
  var topEl  = document.getElementById("lc-top");
  if (topEl) {
    topEl.innerHTML = "";
    var iconD = document.createElement("div");
    iconD.style.cssText = "width:58px;height:58px;border-radius:18px;flex-shrink:0;" +
      "background:"+lvDef.bg+";border:1.5px solid "+lvDef.border+";"+
      "display:flex;align-items:center;justify-content:center;font-size:2.1rem;";
    iconD.textContent = ch.emoji;
    var infoD = document.createElement("div");
    var tD = document.createElement("div");
    tD.style.cssText = "font-family:'Bebas Neue',sans-serif;font-size:1.5rem;line-height:1;";
    tD.textContent = ch.title;
    var bD = document.createElement("div");
    bD.style.cssText = "display:inline-flex;align-items:center;gap:.26rem;margin-top:.25rem;padding:.17rem .6rem;"+
      "border-radius:99px;background:"+lvDef.bg+";border:1px solid "+lvDef.border+";color:"+lvDef.color+";font-size:.65rem;font-weight:800;";
    bD.textContent = lvDef.icon+" Level "+lvDef.n+" — "+lvDef.name;
    infoD.appendChild(tD); infoD.appendChild(bD);
    if (lvData.attempts > 0) {
      var aD = document.createElement("div");
      aD.style.cssText = "font-size:.72rem;color:var(--t2);margin-top:.22rem;";
      aD.textContent = "✅ Best: "+lvData.bestScore+"/"+qpp+" · "+lvData.attempts+" attempt"+(lvData.attempts!==1?"s":"");
      infoD.appendChild(aD);
    }
    topEl.appendChild(iconD); topEl.appendChild(infoD);
  }
  var quoteEl = document.getElementById("lc-quote");
  if (quoteEl) quoteEl.textContent = quote;
  var learnsEl = document.getElementById("lc-learns");
  if (learnsEl) {
    learnsEl.innerHTML = "";
    learns.slice(0,3).forEach(function(l) {
      var d = document.createElement("div");
      d.style.cssText = "display:flex;align-items:flex-start;gap:.5rem;font-size:.82rem;color:var(--t2);"+
        "padding:.28rem 0;border-bottom:1px solid var(--b1);";
      d.innerHTML = "<span style=\"color:"+lvDef.color+";flex-shrink:0;\">✓</span><span>"+l+"</span>";
      learnsEl.appendChild(d);
    });
  }
  var metaEl = document.getElementById("lc-meta");
  if (metaEl) {
    metaEl.innerHTML =
      "<span class=\"pill\" style=\"background:var(--s2);border:1px solid var(--b2);\">📝 "+qpp+" questions</span> "+
      "<span class=\"pill\" style=\"background:"+lvDef.bg+";border:1px solid "+lvDef.border+";color:"+lvDef.color+";\">✓ "+lvDef.pass+"/"+qpp+"</span> "+
      "<span class=\"pill\" style=\"background:"+lvDef.bg+";border:1px solid "+lvDef.border+";color:"+lvDef.color+";\">+"+lvDef.xp+" XP</span>";
  }
  var sBtn = document.getElementById("lc-start");
  if (sBtn) {
    sBtn.textContent = lvDef.cta;
    sBtn.style.cssText = "width:100%;padding:.88rem;border:none;border-radius:13px;color:#000;"+
      "font-family:'DM Sans',sans-serif;font-weight:900;font-size:.95rem;cursor:pointer;"+
      "background:linear-gradient(135deg,"+lvDef.color+","+lvDef.color+"bb);";
  }
  el.classList.remove("hidden"); el.style.display = "flex";
}

window.closeCard = function() { var e=document.getElementById("lvl-card"); if(e){e.classList.add("hidden");e.style.display="none";} };
window.startFromCard = function() {
  closeCard();
  if (typeof markIntroSeen === "function") markIntroSeen(_introState.chapterId, _introState.levelNum);
  if (typeof startLevelWithTips === 'function') startLevelWithTips(_introState.chapterId, _introState.levelNum, false);
  else startChapterLevel(_introState.chapterId, _introState.levelNum);
};
window.handleCardBackdrop = function(e) { if(e.target===document.getElementById("lvl-card")) closeCard(); };
window.showAllLevels = function() { closeCard(); if(_introState.chapterId&&typeof openChapterLevels==="function") openChapterLevels(_introState.chapterId); };

window.openChapterLevels = function(chapterId) {
  var ch = typeof getChapterById === "function" ? getChapterById(chapterId) : null;
  if (!ch) return;
  var ex = document.getElementById("chapterLevelsOverlay"); if(ex) ex.remove();
  var qpp = typeof QUESTIONS_PER_LEVEL !== "undefined" ? QUESTIONS_PER_LEVEL : 6;
  var lvs = typeof CHAPTER_LEVELS !== "undefined" ? CHAPTER_LEVELS : [];
  var overlay = document.createElement("div");
  overlay.id = "chapterLevelsOverlay";
  overlay.style.cssText = "position:fixed;inset:0;z-index:300;display:flex;align-items:flex-end;"+
    "justify-content:center;padding:1rem;background:rgba(0,0,0,.75);backdrop-filter:blur(8px);";
  overlay.addEventListener("click", function(e){ if(e.target===overlay) overlay.remove(); });
  var sheet = document.createElement("div");
  sheet.style.cssText = "width:100%;max-width:420px;background:#0a1425;border:1px solid rgba(255,255,255,.13);"+
    "border-radius:24px 24px 20px 20px;overflow:hidden;max-height:84vh;overflow-y:auto;scrollbar-width:none;";
  var drag = document.createElement("div");
  drag.style.cssText = "width:40px;height:4px;border-radius:99px;background:rgba(255,255,255,.13);margin:1rem auto .85rem;";
  var body = document.createElement("div");
  body.style.cssText = "padding:0 1.25rem .5rem;";
  var emoD = document.createElement("div");
  emoD.style.cssText = "font-size:2.2rem;text-align:center;margin-bottom:.3rem;"; emoD.textContent = ch.emoji;
  var titD = document.createElement("div");
  titD.style.cssText = "font-family:'Bebas Neue',sans-serif;font-size:1.6rem;text-align:center;"+
    "background:linear-gradient(135deg,#b8ff57,#5edfff);-webkit-background-clip:text;"+
    "-webkit-text-fill-color:transparent;background-clip:text;margin-bottom:1rem;";
  titD.textContent = ch.title;
  body.appendChild(emoD); body.appendChild(titD);
  lvs.forEach(function(lv, i) {
    var lvNum    = i+1;
    var lvData   = typeof getLevelData    === "function" ? getLevelData(chapterId,lvNum)    : {};
    var unlocked = typeof isLevelUnlocked === "function" ? isLevelUnlocked(chapterId,lvNum) : lvNum===1;
    var isCur    = !lvData.done && unlocked;
    var row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:center;gap:.75rem;padding:.72rem .9rem;border-radius:12px;"+
      "cursor:"+(unlocked?"pointer":"not-allowed")+";margin-bottom:.42rem;transition:all .14s;"+
      "border:1.5px solid "+(lvData.done?"rgba(184,255,87,.25)":isCur?lv.color:"rgba(255,255,255,.08)")+";"+
      "background:"+(lvData.done?"rgba(184,255,87,.05)":isCur?lv.bg:"rgba(255,255,255,.03)")+";"+
      "opacity:"+(unlocked?1:0.35)+";";
    if (unlocked) { (function(n){ row.addEventListener("click",function(){ overlay.remove(); openLevelIntro(chapterId,n); }); })(lvNum); }
    else { row.addEventListener("click",function(){ showToast("Complete Level "+(lvNum-1)+" first!"); }); }
    var iD = document.createElement("div");
    iD.style.cssText = "width:38px;height:38px;border-radius:50%;flex-shrink:0;background:"+lv.bg+";"+
      "display:flex;align-items:center;justify-content:center;font-size:1.1rem;";
    iD.textContent = lv.icon;
    var inD = document.createElement("div"); inD.style.flex="1";
    var nD  = document.createElement("div"); nD.style.cssText="font-weight:700;font-size:.88rem;"; nD.textContent="Level "+lvNum+" — "+lv.name;
    var dD  = document.createElement("div"); dD.style.cssText="font-size:.7rem;color:rgba(240,244,255,.4);"; dD.textContent=lv.desc;
    inD.appendChild(nD); inD.appendChild(dD);
    var xD  = document.createElement("div"); xD.style.cssText="text-align:right;flex-shrink:0;";
    var xN  = document.createElement("div"); xN.style.cssText="font-size:.72rem;font-weight:800;color:"+lv.color+";"; xN.textContent="+"+lv.xp+" XP";
    var stD = document.createElement("div"); stD.style.cssText="font-size:.72rem;margin-top:.1rem;";
    if (lvData.done) { stD.style.color="#b8ff57"; stD.textContent="✅ "+lvData.bestScore+"/"+qpp; }
    else if (isCur)  { stD.style.cssText+="color:"+lv.color+";font-weight:700;"; stD.textContent="▶ START"; }
    else             { stD.textContent = unlocked ? "" : "🔒"; }
    xD.appendChild(xN); xD.appendChild(stD);
    row.appendChild(iD); row.appendChild(inD); row.appendChild(xD);
    body.appendChild(row);
  });
  var cBtn = document.createElement("button");
  cBtn.style.cssText = "width:100%;padding:.72rem;background:rgba(255,255,255,.05);"+
    "border:1px solid rgba(255,255,255,.1);color:rgba(240,244,255,.4);"+
    "font-family:'DM Sans',sans-serif;font-size:.82rem;font-weight:600;border-radius:11px;cursor:pointer;";
  cBtn.textContent = "Close";
  cBtn.addEventListener("click", function(){ overlay.remove(); });
  var cW = document.createElement("div"); cW.style.cssText="padding:.25rem 1.25rem 1.5rem;"; cW.appendChild(cBtn);
  sheet.appendChild(drag); sheet.appendChild(body); sheet.appendChild(cW);
  overlay.appendChild(sheet); document.body.appendChild(overlay);
};

function _showHeartsModal() {
  var t = document.getElementById("hearts-timer");
  if (t && typeof getHeartRegenText==="function") t.textContent = getHeartRegenText() || "30:00";
  showModal("m-hearts");
}
window.showNoHeartsModal = _showHeartsModal;
window.showLevelUpModal = function(level) {
  _setText("lu-num",   "Level " + level);
  _setText("lu-title", typeof getLevelTitle==="function" ? getLevelTitle(S.xp) : "");
  showModal("m-levelup");
  if (typeof confetti==="function") confetti({particleCount:130,spread:75,origin:{y:.5}});
};

setInterval(function() {
  var t=document.getElementById("hearts-timer");
  if(t&&typeof getHeartRegenText==="function"){var tx=getHeartRegenText();if(tx)t.textContent=tx;}
  _updateHeartsDisplay();
}, 1000);

window.renderDailyChallenge = function() {
  var el = document.getElementById("daily-content"); if (!el) return;
  var done = S.lastDailyDate === new Date().toDateString();
  el.innerHTML = "";
  var outer = document.createElement("div"); outer.style.cssText="padding:1rem 0;";
  if (done) {
    var lastScore = S.lastDailyScore != null ? S.lastDailyScore : null;
    var lastTotal = S.lastDailyTotal || 10;
    var scorePct  = lastScore != null ? Math.round(lastScore/lastTotal*100) : null;
    var scoreEmoji = scorePct === 100 ? '🏆' : scorePct >= 70 ? '⭐' : '👍';

    var doneWrap = document.createElement('div'); doneWrap.style.cssText='text-align:center;';
    doneWrap.innerHTML =
      '<div style="font-size:3.5rem;margin-bottom:.75rem;filter:drop-shadow(0 0 20px rgba(184,255,87,.3));">✅</div>' +
      '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:2rem;color:var(--lime);line-height:1;margin-bottom:.35rem;">Done Today!</div>' +
      '<div style="font-size:.84rem;color:rgba(240,244,255,.4);margin-bottom:1.25rem;">Come back tomorrow to keep your streak going.</div>';

    // Score summary if available
    if (lastScore != null) {
      var sc = document.createElement('div'); sc.className='glass';
      sc.style.cssText='padding:1rem;margin-bottom:1rem;display:grid;grid-template-columns:1fr 1fr;gap:.75rem;';
      sc.innerHTML =
        '<div style="text-align:center;">' +
          '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:2.8rem;color:var(--lime);line-height:1;">' + lastScore + '/' + lastTotal + '</div>' +
          '<div style="font-size:.62rem;color:rgba(240,244,255,.35);text-transform:uppercase;letter-spacing:.08em;">Today\'s Score</div>' +
        '</div>' +
        '<div style="text-align:center;">' +
          '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:2.8rem;color:var(--amber);line-height:1;">' + (S.streak||0) + ' 🔥</div>' +
          '<div style="font-size:.62rem;color:rgba(240,244,255,.35);text-transform:uppercase;letter-spacing:.08em;">Day Streak</div>' +
        '</div>';
      outer.appendChild(doneWrap); outer.appendChild(sc);
    } else {
      var sc2 = document.createElement('div'); sc2.className='glass';
      sc2.style.cssText='padding:1rem;text-align:center;margin-bottom:1rem;';
      sc2.innerHTML = '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:3rem;color:var(--amber);">' + (S.streak||0) + ' 🔥</div><div style="font-size:.62rem;color:rgba(240,244,255,.35);text-transform:uppercase;letter-spacing:.08em;">Day Streak</div>';
      outer.appendChild(doneWrap); outer.appendChild(sc2);
    }

    // Midnight countdown
    var countdown = document.createElement('div');
    countdown.style.cssText='text-align:center;padding:.85rem;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:12px;margin-bottom:1rem;';
    countdown.innerHTML =
      '<div style="font-size:.62rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,244,255,.3);margin-bottom:.25rem;">Next challenge in</div>' +
      '<div id="daily-countdown" style="font-family:\'Bebas Neue\',sans-serif;font-size:1.6rem;color:var(--sky);">--:--:--</div>';
    outer.appendChild(countdown);

    // Start countdown ticker
    function updateCountdown() {
      var el = document.getElementById('daily-countdown'); if (!el) return;
      var now = new Date();
      var midnight = new Date(now); midnight.setHours(24,0,0,0);
      var diff = midnight - now;
      var h = Math.floor(diff/3600000);
      var min = Math.floor((diff%3600000)/60000);
      var sec = Math.floor((diff%60000)/1000);
      el.textContent = String(h).padStart(2,'0') + ':' + String(min).padStart(2,'0') + ':' + String(sec).padStart(2,'0');
    }
    updateCountdown();
    var _cdTick = setInterval(updateCountdown, 1000);
    // Clear when leaving screen
    var bb = document.createElement('button'); bb.className='btn btg'; bb.style.width='100%'; bb.textContent='← Back to Path';
    bb.addEventListener('click', function(){ clearInterval(_cdTick); goHome(); });
    outer.appendChild(bb);
  } else {
    var streak = document.createElement("div"); streak.className="glass";
    streak.style.cssText="padding:1.25rem;margin-bottom:1rem;text-align:center;";
    streak.innerHTML="<div style=\"font-size:.75rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--t2);margin-bottom:.4rem;\">STREAK</div>"+
      "<div style=\"font-family:'Bebas Neue',sans-serif;font-size:3.2rem;color:var(--amber);line-height:1;\">"+(S.streak||0)+" 🔥</div>"+
      "<div style=\"font-size:.75rem;color:var(--t2);margin-top:.3rem;\">days in a row</div>";
    var card = document.createElement("div"); card.className="glass";
    card.style.cssText="padding:1.25rem;margin-bottom:1.2rem;";
    var hdr = document.createElement("div");
    hdr.style.cssText="display:flex;align-items:center;gap:.75rem;margin-bottom:.75rem;";
    hdr.innerHTML="<div style=\"font-size:2rem;\">📅</div><div><div style=\"font-weight:800;font-size:.95rem;\">Today’s Challenge</div><div style=\"font-size:.75rem;color:var(--t2);\" id=\"dc-pos-label\">10 questions · position focus · Earn XP</div></div>";
    var sb = document.createElement("button");
    sb.style.cssText="width:100%;padding:.95rem;border:none;border-radius:13px;"+
      "background:linear-gradient(135deg,var(--amber),#d97706);color:#000;"+
      "font-family:'DM Sans',sans-serif;font-weight:900;font-size:1rem;cursor:pointer;";
    sb.textContent="Start Daily Challenge 🔥";
    sb.addEventListener("click",function(){if(typeof startDailyQuiz==="function")startDailyQuiz();});
    // Update position label
    var dcLabel = document.getElementById("dc-pos-label");
    if (dcLabel) {
      var pos2 = (S && S.position) || "All-Rounder";
      var posE = {Striker:"⚡",Midfielder:"🎯",Defender:"🛡️",Goalkeeper:"🧤",Winger:"💨","Full-Back":"🏃","All-Rounder":"⚽"}[pos2] || "⚽";
      dcLabel.textContent = "10 questions · " + posE + " " + pos2 + " focus · Earn XP";
    }
    card.appendChild(hdr); card.appendChild(sb);
    outer.appendChild(streak); outer.appendChild(card);
  }
  el.appendChild(outer);
};

// Prizes screen → redirect to the full FIFA-style collection (packs.js)
window.renderPrizesScreen = function() {
  showScreen("s-cards"); setNav("nb-cards");
  if (typeof window.renderCollection === "function") window.renderCollection();
};


// renderCollection is defined in packs.js - this updates the count pill only
window._updateCollCount = function() {
  var cnt=document.getElementById("coll-count");
  if(cnt) cnt.textContent=(S.collection||[]).length+" card"+(S.collection&&S.collection.length!==1?"s":"");
};

window.renderProfile = function() {
  var el=document.getElementById("profile-content"); if(!el) return;
  var xp  = S.xp||0;
  var lv  = typeof getLevelFromXP==="function"?getLevelFromXP(xp):1;
  var ttl = typeof getLevelTitle ==="function"?getLevelTitle(xp):"";
  var done= (S.completedChapters||[]).length;
  var mast= (S.masteredChapters||[]).length;
  var pro = typeof hasPro==="function"&&hasPro();
  var pp  = document.getElementById("pro-pill"); if(pp) pp.style.display=pro?"inline-flex":"none";
  el.innerHTML="";
  var outer=document.createElement("div"); outer.style.cssText="padding:1rem 1.2rem 2rem;";
  var av=document.createElement("div"); av.style.cssText="text-align:center;padding:1.5rem 0 1rem;";
  var avImg=document.createElement("div");
  avImg.style.cssText="width:80px;height:80px;border-radius:50%;margin:0 auto .75rem;"+
    "background:linear-gradient(135deg,var(--lime),var(--sky));"+
    "display:flex;align-items:center;justify-content:center;font-size:2.8rem;";
  avImg.textContent="⚽";
  var avName=document.createElement("div");
  avName.style.cssText="font-family:'Bebas Neue',sans-serif;font-size:2rem;line-height:1;";
  avName.textContent=S.name||"Player";
  var avPos=document.createElement("div"); avPos.style.cssText="font-size:.82rem;color:var(--t2);margin-top:.25rem;"; avPos.textContent=S.position||"All-Rounder";
  av.appendChild(avImg); av.appendChild(avName); av.appendChild(avPos);
  if(pro){
    var pb=document.createElement("div");pb.className="pill pa";pb.style.cssText="margin:.4rem auto 0;display:inline-block;";
    var proLabel = S.proExpires ? "⭐ Pro — Active" : "⭐ Pro — Full Unlock";
    pb.textContent=proLabel;av.appendChild(pb);
  }
  var sg=document.createElement("div"); sg.style.cssText="display:grid;grid-template-columns:1fr 1fr;gap:.7rem;margin-bottom:1rem;";
  [{l:"Level",v:String(lv),e:"🏆"},{l:"XP",v:xp.toLocaleString(),e:"⭐"},
   {l:"Streak",v:(S.streak||0)+" 🔥",e:"🔥"},{l:"Freezes",v:String(S.streakFreezes||0)+" 🛡️",e:"🛡️"},
   {l:"Chapters",v:String(done),e:"📖"},{l:"Mastered",v:String(mast),e:"💎"},
   {l:"Cards",v:String((S.collection||[]).length),e:"🎴"}
  ].forEach(function(s){
    var c=document.createElement("div"); c.className="glass"; c.style.cssText="padding:.85rem;text-align:center;";
    var eD=document.createElement("div"); eD.style.cssText="font-size:1.4rem;margin-bottom:.25rem;"; eD.textContent=s.e;
    var vD=document.createElement("div");
    vD.style.cssText="font-family:'Bebas Neue',sans-serif;font-size:1.5rem;color:var(--lime);line-height:1;";
    vD.textContent=s.v;
    var lD=document.createElement("div"); lD.style.cssText="font-size:.68rem;color:var(--t2);text-transform:uppercase;letter-spacing:.07em;"; lD.textContent=s.l;
    c.appendChild(eD); c.appendChild(vD); c.appendChild(lD); sg.appendChild(c);
  });
  var rk=document.createElement("div"); rk.className="glass"; rk.style.cssText="padding:1rem;text-align:center;margin-bottom:1rem;";
  var rkL=document.createElement("div"); rkL.style.cssText="font-size:.72rem;color:var(--t2);margin-bottom:.3rem;text-transform:uppercase;letter-spacing:.1em;"; rkL.textContent="Rank";
  var rkV=document.createElement("div");
  rkV.style.cssText="font-family:'Bebas Neue',sans-serif;font-size:1.6rem;background:linear-gradient(135deg,var(--lime),var(--sky));"+
    "-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;";
  rkV.textContent=ttl;
  rk.appendChild(rkL); rk.appendChild(rkV);
  outer.appendChild(av); outer.appendChild(sg); outer.appendChild(rk);
  if(!pro){
    var pb2=document.createElement("button");
    pb2.style.cssText="width:100%;padding:1rem;border:none;border-radius:14px;"+
      "background:linear-gradient(135deg,var(--gold),#d97706);color:#000;"+
      "font-family:'DM Sans',sans-serif;font-weight:900;font-size:.95rem;cursor:pointer;margin-bottom:.75rem;";
    pb2.textContent="⭐ Upgrade to Pro — 2× XP, Unlimited Hearts";
    pb2.addEventListener("click",function(){showScreen("s-pro");});
    outer.appendChild(pb2);
  }
  // Analysis upsell button
  var ab=document.createElement("button");
  ab.style.cssText="width:100%;padding:1rem;border-radius:14px;margin-bottom:.75rem;cursor:pointer;"+
    "display:flex;align-items:center;gap:12px;text-align:left;font-family:'DM Sans',sans-serif;"+
    "background:linear-gradient(135deg,rgba(251,191,36,.1),rgba(255,94,138,.06));"+
    "border:1.5px solid rgba(251,191,36,.25);color:#f0f4ff;";
  ab.innerHTML='<div style="font-size:1.8rem;flex-shrink:0;">🎬</div>'+
    '<div>'+
      '<div style="font-weight:900;font-size:.92rem;">Get Professionally Analysed</div>'+
      '<div style="font-size:.72rem;margin-top:2px;color:rgba(240,244,255,.45);">Upload footage · UEFA coach · Report in 48hrs · £149</div>'+
    '</div>';
  ab.addEventListener("click",function(){ if(typeof openAnalysisScreen==="function") openAnalysisScreen(); });
  outer.appendChild(ab);

  // Learning Hub button
  var hubBtn=document.createElement("button");
  hubBtn.style.cssText="width:100%;padding:1rem;border-radius:14px;margin-bottom:.75rem;cursor:pointer;"+
    "display:flex;align-items:center;gap:12px;text-align:left;font-family:'DM Sans',sans-serif;"+
    (pro
      ? "background:linear-gradient(135deg,#0c0c10,#18181f);border:1.5px solid rgba(200,255,0,.35);color:#f5f5f7;"
      : "background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:rgba(240,244,255,.5);");
  hubBtn.innerHTML='<div style="font-size:1.8rem;flex-shrink:0;filter:drop-shadow(0 0 8px '+(pro?'rgba(200,255,0,.5)':'rgba(255,255,255,.1)')+')">'+(pro?'🏟️':'🔒')+'</div>'+
    '<div>'+
      '<div style="font-weight:900;font-size:.92rem;color:'+(pro?'#c8ff00':'rgba(240,244,255,.35)')+'">Training Academy</div>'+
      '<div style="font-size:.72rem;margin-top:2px;color:'+(pro?'rgba(245,245,247,.45)':'rgba(240,244,255,.25)')+'">'+
        (pro?'Masterclasses · Skill Labs · Tactical Board':'Pro exclusive — upgrade to unlock')+
      '</div>'+
    '</div>';
  hubBtn.addEventListener("click", function(){
    showScreen("s-hub"); setNav("nb-me"); renderHub();
  });
  outer.appendChild(hubBtn);
  var rb=document.createElement("button");
  rb.style.cssText="width:100%;padding:.7rem;border:1px solid rgba(255,94,138,.2);border-radius:11px;"+
    "background:transparent;color:var(--rose);font-family:'DM Sans',sans-serif;font-size:.8rem;font-weight:600;cursor:pointer;";
  rb.textContent="Reset Progress";
  rb.addEventListener("click",window._confirmReset);
  outer.appendChild(rb);

  // Install app button
  var ib = document.createElement("button");
  ib.style.cssText = "width:100%;padding:.85rem;margin-top:.5rem;border:1px solid rgba(94,223,255,.2);"+
    "border-radius:12px;background:rgba(94,223,255,.06);color:#5edfff;"+
    "font-family:'DM Sans',sans-serif;font-size:.82rem;font-weight:700;cursor:pointer;"+
    "display:flex;align-items:center;justify-content:center;gap:8px;";
  ib.innerHTML = "📲 Install App";
  ib.addEventListener("click", function(){ if(typeof window._triggerInstall==="function") window._triggerInstall(); });
  outer.appendChild(ib);

  el.appendChild(outer);
};

window._confirmReset = function() {
  var overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;z-index:600;background:rgba(0,0,0,.88);"+
    "display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(8px);";
  overlay.innerHTML =
    "<div style=\"background:#080d18;border:1px solid rgba(255,94,138,.3);border-radius:22px;padding:28px 22px;"+
    "text-align:center;max-width:320px;width:100%;animation:popIn .35s cubic-bezier(.34,1.4,.64,1) both;\">" +
    "<div style=\"font-size:3rem;margin-bottom:8px;\">⚠️</div>" +
    "<div style=\"font-family:\'Bebas Neue\',sans-serif;font-size:1.9rem;color:#ff5e8a;margin-bottom:8px;\">Reset Progress?</div>" +
    "<div style=\"font-size:.84rem;color:rgba(240,244,255,.55);line-height:1.6;margin-bottom:20px;\">This will delete all your XP, chapters, cards and streak. This cannot be undone.</div>" +
    "<div style=\"display:flex;flex-direction:column;gap:.5rem;\">" +
    "<button id=\"reset-confirm-btn\" style=\"width:100%;padding:.88rem;border:none;border-radius:12px;"+
    "background:#ff5e8a;color:#fff;font-family:\'DM Sans\',sans-serif;font-weight:900;font-size:.95rem;cursor:pointer;\">Yes, Reset Everything</button>" +
    "<button id=\"reset-cancel-btn\" style=\"width:100%;padding:.88rem;border:1px solid rgba(255,255,255,.12);border-radius:12px;"+
    "background:rgba(255,255,255,.05);color:rgba(240,244,255,.6);font-family:\'DM Sans\',sans-serif;font-weight:700;font-size:.9rem;cursor:pointer;\">Cancel</button>" +
    "</div></div>";
  document.body.appendChild(overlay);
  overlay.querySelector("#reset-confirm-btn").onclick = function(){ overlay.remove(); window._doReset(); };
  overlay.querySelector("#reset-cancel-btn").onclick  = function(){ overlay.remove(); };
};

window._doReset = function() {
  if(typeof resetState==="function") resetState();
  showScreen("s-name");
  showToast("Progress reset. Starting fresh! ⚽");
};

window.renderSettings = function() {
  var el=document.getElementById("settings-content"); if(!el) return;
  var st=S.settings||{};
  el.innerHTML="";
  var outer=document.createElement("div"); outer.style.cssText="padding:1rem 1.2rem 2rem;";
  [{label:"Sound effects",emoji:"🔊",key:"sound",on:st.sound!==false},
   {label:"Dark mode",emoji:"🌑",key:"darkMode",on:st.darkMode!==false},
   {label:"Reduced motion",emoji:"♿",key:"reducedMotion",on:!!st.reducedMotion}
  ].forEach(function(s){
    var row=document.createElement("div");
    row.style.cssText="display:flex;align-items:center;justify-content:space-between;padding:.9rem 0;border-bottom:1px solid var(--b1);";
    var left=document.createElement("div"); left.style.cssText="display:flex;align-items:center;gap:.65rem;";
    var eS=document.createElement("span"); eS.style.fontSize="1.2rem"; eS.textContent=s.emoji;
    var lS=document.createElement("span"); lS.style.fontWeight="600"; lS.textContent=s.label;
    left.appendChild(eS); left.appendChild(lS);
    var tog=document.createElement("div");
    tog.style.cssText="width:46px;height:26px;border-radius:13px;cursor:pointer;"+
      "background:"+(s.on?"var(--lime)":"rgba(255,255,255,.12)")+";position:relative;transition:background .2s;";
    var knob=document.createElement("div");
    knob.style.cssText="position:absolute;top:3px;"+(s.on?"right:3px":"left:3px")+";width:20px;height:20px;border-radius:50%;"+
      "background:"+(s.on?"#000":"rgba(255,255,255,.6)")+";transition:all .2s;";
    tog.appendChild(knob);
    (function(k){tog.addEventListener("click",function(){toggleSetting(k);});})(s.key);
    row.appendChild(left); row.appendChild(tog); outer.appendChild(row);
  });
  var sep=document.createElement("div"); sep.style.cssText="height:1px;background:var(--b1);margin:1.2rem 0;"; outer.appendChild(sep);
  var pc=document.createElement("div"); pc.className="glass"; pc.style.cssText="padding:1rem;margin-bottom:1rem;";
  var pT=document.createElement("div"); pT.style.cssText="font-weight:700;margin-bottom:.5rem;"; pT.textContent="Change Position";
  var pC=document.createElement("div"); pC.style.cssText="font-size:.82rem;color:var(--t2);margin-bottom:.75rem;";
  pC.innerHTML="Current: <strong style=\"color:var(--lime);\">"+(S.position||"None")+"</strong>";
  var pB=document.createElement("div"); pB.style.cssText="display:flex;flex-wrap:wrap;gap:.42rem;";
  ["Striker","Midfielder","Winger","Full-Back","Defender","Goalkeeper","All-Rounder"].forEach(function(p){
    var b=document.createElement("button"); var sel=S.position===p;
    b.style.cssText="padding:.35rem .75rem;border-radius:99px;font-size:.75rem;font-weight:700;cursor:pointer;"+
      "border:1px solid "+(sel?"var(--lime)":"var(--b2)")+";"+
      "background:"+(sel?"rgba(184,255,87,.1)":"var(--s1)")+";"+
      "color:"+(sel?"var(--lime)":"var(--t1)")+";";
    b.textContent=p;
    b.addEventListener("click",function(){S.position=p;if(typeof saveState==="function")saveState();renderSettings();showToast("Position: "+p);_updateHeader();});
    pB.appendChild(b);
  });
  pc.appendChild(pT); pc.appendChild(pC); pc.appendChild(pB); outer.appendChild(pc);
  var ft=document.createElement("div"); ft.style.cssText="font-size:.72rem;color:var(--t3);text-align:center;line-height:1.5;padding-top:.5rem;"; ft.innerHTML='PitchIQ v1 · pitchiq.app<br>' +
    '<a href="privacy.html" style="color:rgba(184,255,87,.4);font-size:.65rem;">Privacy Policy</a>' +
    ' &nbsp;·&nbsp; ' +
    '<a href="terms.html" style="color:rgba(184,255,87,.4);font-size:.65rem;">Terms of Service</a>';
  outer.appendChild(ft); el.appendChild(outer);
};

window.toggleSetting = function(key) {
  if(!S.settings) S.settings={};
  S.settings[key]=!S.settings[key];
  if(typeof saveState==="function") saveState();
  if(key==="darkMode") document.documentElement.setAttribute("data-theme",S.settings.darkMode?"dark":"light");
  renderSettings();
};

window.showProModal = function() { showScreen('s-pro'); };

window._startProTrial=function(){if(typeof grantPro==="function")grantPro(7*24*60*60*1000);showToast("🎉 7-day Pro trial started!");renderProfile();showScreen("s-profile");};
window._buyPro=function(){if(typeof grantPro==="function")grantPro(365*24*60*60*1000);showToast("⭐ PitchIQ Pro activated!");renderProfile();showScreen("s-profile");};

// Games removed

window.renderGamesScreen=function(){}

window.startGame=function(){}

window.closeGame=function(){}

window.renderDrillsScreen=function(){
  var el=document.getElementById("drills-content"); if(!el) return;
  var drill=typeof getTodaysDrill==="function"?getTodaysDrill():null;
  var pd=typeof getDrillsForPosition==="function"?getDrillsForPosition(S.position||"All-Rounder").slice(0,12):[];
  if(!drill){el.innerHTML="<div style='padding:2rem;text-align:center;color:var(--t2);'>Drills loading...</div>";return;}
  var dL=["","Beginner","Intermediate","Advanced","Elite"];
  var dC=["","var(--lime)","var(--sky)","var(--amber)","var(--rose)"];
  el.innerHTML="";
  var outer=document.createElement("div"); outer.style.cssText="padding:1rem 0;";
  var card=document.createElement("div"); card.className="glass"; card.style.cssText="padding:1.25rem;margin-bottom:1rem;";
  var ch2=document.createElement("div");
  ch2.style.cssText="display:flex;align-items:center;justify-content:space-between;margin-bottom:.75rem;";
  var lbl=document.createElement("div");
  lbl.style.cssText="font-size:.68rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--amber);";
  lbl.textContent="📅 TODAY'S DRILL";
  var db=document.createElement("span");
  db.style.cssText="background:rgba(255,182,39,.1);border:1px solid rgba(255,182,39,.2);color:var(--amber);font-size:.65rem;font-weight:700;padding:.18rem .55rem;border-radius:99px;";
  db.textContent=dL[drill.difficulty]||"Intermediate";
  ch2.appendChild(lbl); ch2.appendChild(db);
  var dtitle=document.createElement("div");
  dtitle.style.cssText="font-family:'Bebas Neue',sans-serif;font-size:1.6rem;line-height:1;margin-bottom:.25rem;";
  dtitle.textContent=drill.title||"";
  var dtag=document.createElement("div"); dtag.style.cssText="font-size:.75rem;color:var(--t2);margin-bottom:.85rem;font-style:italic;"; dtag.textContent="“"+(drill.tagline||"")+"”";
  var ddesc=document.createElement("div"); ddesc.style.cssText="font-size:.85rem;line-height:1.65;color:rgba(240,244,255,.7);margin-bottom:.85rem;"; ddesc.textContent=drill.description||drill.desc||"";
  card.appendChild(ch2); card.appendChild(dtitle); card.appendChild(dtag); card.appendChild(ddesc);
  if(drill.steps&&drill.steps.length){
    var sH=document.createElement("div"); sH.style.cssText="font-size:.68rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--t2);margin-bottom:.5rem;"; sH.textContent="Steps";
    var sL=document.createElement("div"); sL.style.cssText="display:flex;flex-direction:column;gap:.38rem;margin-bottom:.85rem;";
    drill.steps.forEach(function(step,i){
      var r=document.createElement("div"); r.style.cssText="display:flex;align-items:flex-start;gap:.65rem;padding:.6rem .8rem;background:var(--s1);border:1px solid var(--b1);border-radius:10px;";
      var n=document.createElement("span"); n.style.cssText="min-width:20px;height:20px;border-radius:50%;background:var(--lime);color:#000;font-size:.65rem;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0;"; n.textContent=String(i+1);
      var t=document.createElement("span"); t.style.cssText="font-size:.82rem;line-height:1.45;"; t.textContent=step;
      r.appendChild(n); r.appendChild(t); sL.appendChild(r);
    });
    card.appendChild(sH); card.appendChild(sL);
  }
  if(drill.coaching_tip){
    var tip=document.createElement("div");
    tip.style.cssText="background:rgba(94,223,255,.07);border:1px solid rgba(94,223,255,.15);border-radius:10px;padding:.75rem .9rem;";
    var tipH=document.createElement("div"); tipH.style.cssText="font-size:.65rem;font-weight:700;color:var(--sky);margin-bottom:.25rem;"; tipH.textContent="💡 COACHING TIP";
    var tipT=document.createElement("div"); tipT.style.cssText="font-size:.8rem;line-height:1.5;color:rgba(240,244,255,.7);"; tipT.textContent=drill.coaching_tip;
    tip.appendChild(tipH); tip.appendChild(tipT); card.appendChild(tip);
  }
  outer.appendChild(card);
  if(pd.length){
    var mH=document.createElement("div"); mH.style.cssText="font-size:.68rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--t2);margin-bottom:.6rem;"; mH.textContent="More for "+(S.position||"All Positions");
    outer.appendChild(mH);
    var mL=document.createElement("div"); mL.style.cssText="display:flex;flex-direction:column;gap:.5rem;padding-bottom:1.5rem;";
    pd.forEach(function(d){
      var row=document.createElement("div");
      row.style.cssText="background:var(--s1);border:1px solid var(--b1);border-radius:12px;padding:.85rem;cursor:pointer;transition:all .14s;-webkit-tap-highlight-color:transparent;";
      var top=document.createElement("div"); top.style.cssText="display:flex;align-items:center;justify-content:space-between;margin-bottom:.3rem;";
      var tleft=document.createElement("div"); tleft.style.cssText="display:flex;align-items:center;gap:.5rem;";
      var emoji=document.createElement("span"); emoji.style.cssText="font-size:1.2rem;"; emoji.textContent=d.emoji||"⚽";
      var tn=document.createElement("div"); tn.style.cssText="font-weight:700;font-size:.88rem;"; tn.textContent=d.title||"";
      tleft.appendChild(emoji); tleft.appendChild(tn);
      var tright=document.createElement("div"); tright.style.cssText="display:flex;align-items:center;gap:.4rem;";
      var td=document.createElement("span"); td.style.cssText="color:"+(dC[d.difficulty]||"var(--t2)")+";font-size:.65rem;font-weight:700;background:rgba(255,255,255,.05);padding:.15rem .45rem;border-radius:99px;"; td.textContent=dL[d.difficulty]||"";
      var arr=document.createElement("span"); arr.className="drill-arr"; arr.style.cssText="font-size:.7rem;color:var(--t2);"; arr.textContent="▼";
      tright.appendChild(td); tright.appendChild(arr);
      top.appendChild(tleft); top.appendChild(tright);
      var meta=document.createElement("div"); meta.style.cssText="display:flex;gap:.5rem;align-items:center;margin-bottom:.35rem;";
      if(d.duration){var dur=document.createElement("span"); dur.style.cssText="font-size:.65rem;color:var(--t2);background:var(--s2);padding:.1rem .4rem;border-radius:99px;"; dur.textContent="⏱ "+d.duration; meta.appendChild(dur);}
      if(d.equipment&&d.equipment.length){var eq=document.createElement("span"); eq.style.cssText="font-size:.65rem;color:var(--t2);background:var(--s2);padding:.1rem .4rem;border-radius:99px;"; eq.textContent=d.equipment.join(", "); meta.appendChild(eq);}
      var ts=document.createElement("div"); ts.style.cssText="font-size:.74rem;color:var(--t2);font-style:italic;"; ts.textContent=d.tagline||"";
      var exp=document.createElement("div"); exp.className="drill-expand"; exp.style.cssText="display:none;margin-top:.75rem;";
      var desc=document.createElement("div"); desc.style.cssText="font-size:.82rem;line-height:1.6;color:rgba(240,244,255,.75);margin-bottom:.65rem;"; desc.textContent=d.description||d.desc||"";
      exp.appendChild(desc);
      if(d.steps&&d.steps.length){
        var sL2=document.createElement("div"); sL2.style.cssText="display:flex;flex-direction:column;gap:.3rem;margin-bottom:.65rem;";
        d.steps.forEach(function(step,i){
          var sr=document.createElement("div"); sr.style.cssText="display:flex;align-items:flex-start;gap:.5rem;padding:.5rem .65rem;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:8px;";
          var sn=document.createElement("span"); sn.style.cssText="min-width:18px;height:18px;border-radius:50%;background:var(--lime);color:#000;font-size:.6rem;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;"; sn.textContent=String(i+1);
          var st=document.createElement("span"); st.style.cssText="font-size:.79rem;line-height:1.4;"; st.textContent=step;
          sr.appendChild(sn); sr.appendChild(st); sL2.appendChild(sr);
        });
        exp.appendChild(sL2);
      }
      if(d.coaching_tip){
        var ctip=document.createElement("div"); ctip.style.cssText="background:rgba(94,223,255,.06);border:1px solid rgba(94,223,255,.13);border-radius:8px;padding:.6rem .75rem;";
        var ctipH=document.createElement("div"); ctipH.style.cssText="font-size:.62rem;font-weight:700;color:var(--sky);margin-bottom:.2rem;"; ctipH.textContent="💡 COACHING TIP";
        var ctipT=document.createElement("div"); ctipT.style.cssText="font-size:.78rem;line-height:1.45;color:rgba(240,244,255,.65);"; ctipT.textContent=d.coaching_tip;
        ctip.appendChild(ctipH); ctip.appendChild(ctipT); exp.appendChild(ctip);
      }
      row.appendChild(top); row.appendChild(meta); row.appendChild(ts); row.appendChild(exp);
      row.addEventListener("click",function(){window.expandDrill(row);});
      mL.appendChild(row);
    });
    outer.appendChild(mL);
  }
  el.appendChild(outer);
};

window.expandDrill=function(row){
  var exp=row.querySelector(".drill-expand");
  if(!exp)return;
  var open=exp.style.display!=="none";
  exp.style.display=open?"none":"block";
  row.style.borderColor=open?"var(--b1)":"var(--lime)";
  var arr=row.querySelector(".drill-arr");
  if(arr)arr.textContent=open?"▼":"▲";
};


// ══════════════════════════════════════════════════════════════
//  RETURN USER WELCOME MOMENT
// ══════════════════════════════════════════════════════════════

function showFirstSessionWelcome(position) {
  // Only show on first ever session (streak === 1 means just started)
  if ((S.streak || 0) > 1) return;

  var posEmoji = {Striker:'⚡',Midfielder:'🎯',Defender:'🛡️',Goalkeeper:'🧤',Winger:'💨','Full-Back':'🏃','All-Rounder':'⚽'}[position] || '⚽';
  var overlay = document.createElement('div');
  overlay.id = 'first-session-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:500;max-width:430px;left:50%;right:auto;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(5,8,15,.97);animation:wbFadeIn .3s ease both;pointer-events:all;cursor:pointer;-webkit-tap-highlight-color:transparent;';

  overlay.innerHTML =
    '<div style="font-size:4.5rem;margin-bottom:.85rem;animation:wbPop .5s cubic-bezier(.34,1.56,.64,1) .1s both;">' + posEmoji + '</div>' +
    '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:2.2rem;line-height:1;margin-bottom:.4rem;background:linear-gradient(135deg,#b8ff57,#5edfff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:wbSlide .4s ease .2s both;">You\'re In!</div>' +
    '<div style="font-size:.88rem;color:rgba(240,244,255,.45);animation:wbSlide .4s ease .3s both;">' + position + ' · PitchIQ</div>' +
    '<div style="margin-top:1.5rem;display:flex;flex-direction:column;gap:.55rem;width:80%;max-width:280px;animation:wbSlide .4s ease .4s both;">' +
      '<div style="display:flex;align-items:center;gap:.75rem;font-size:.82rem;color:rgba(240,244,255,.6);">' +
        '<div style="width:28px;height:28px;border-radius:50%;background:rgba(184,255,87,.1);border:1px solid rgba(184,255,87,.2);display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0;">📚</div>' +
        'Complete chapters to level up' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:.75rem;font-size:.82rem;color:rgba(240,244,255,.6);">' +
        '<div style="width:28px;height:28px;border-radius:50%;background:rgba(255,150,0,.1);border:1px solid rgba(255,150,0,.2);display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0;">🔥</div>' +
        'Do the daily challenge every day' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:.75rem;font-size:.82rem;color:rgba(240,244,255,.6);">' +
        '<div style="width:28px;height:28px;border-radius:50%;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.2);display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0;">🎴</div>' +
        'Win cards by completing levels' +
      '</div>' +
    '</div>' +
    '<div style="margin-top:1.5rem;background:var(--lime);color:#000;border:none;border-radius:12px;padding:.75rem 2rem;font-weight:900;font-size:.95rem;animation:wbSlide .4s ease .5s both;">Let\'s Go ⚽</div>';

  document.body.appendChild(overlay);

  function dismiss() {
    overlay.style.animation = 'wbFadeOut .25s ease forwards';
    setTimeout(function() { if (overlay.parentNode) overlay.remove(); }, 260);
  }
  var t = setTimeout(dismiss, 3000);
  overlay.addEventListener('click', function() { clearTimeout(t); dismiss(); });
  overlay.addEventListener('touchend', function(e) { e.preventDefault(); clearTimeout(t); dismiss(); });
}

function showWelcomeBack(streak) {
  var overlay = document.createElement('div');
  overlay.id = 'welcome-overlay';
  overlay.style.cssText = [
    'position:fixed;inset:0;z-index:500;max-width:430px;left:50%;right:auto;transform:translateX(-50%);',
    'display:flex;flex-direction:column;align-items:center;justify-content:center;',
    'background:rgba(5,8,15,.97);',
    'animation:wbFadeIn .3s ease both;',
    'pointer-events:all;cursor:pointer;',
    '-webkit-tap-highlight-color:transparent;'
  ].join('');

  var name = S.name || 'Player';
  var streakN = streak || S.streak || 1;

  // Pick message based on streak
  var icon, headline, sub;
  if (streakN === 1) {
    icon = '⚽'; headline = 'Welcome back, ' + name + '!'; sub = 'Your journey continues.';
  } else if (streakN < 3) {
    icon = '🔥'; headline = 'Day ' + streakN + ', ' + name + '!'; sub = streakN + '-day streak. Keep it going!';
  } else if (streakN < 7) {
    icon = '🔥'; headline = streakN + '-Day Streak!'; sub = 'You\'re building something, ' + name + '. Don\'t stop now.';
  } else if (streakN === 7) {
    icon = '🛡️'; headline = '7-Day Streak!'; sub = 'You\'ve earned a Streak Freeze, ' + name + '. Miss a day — your streak stays safe.';
  } else if (streakN < 14) {
    icon = '🏆'; headline = streakN + ' Days Straight!'; sub = 'You\'ve earned a rare card today, ' + name + '.';
  } else {
    icon = '👑'; headline = streakN + '-Day Streak!'; sub = name + ' is on a legendary run. 👑';
  }

  overlay.innerHTML =
    '<style>' +
    '@keyframes wbFadeIn{from{opacity:0}to{opacity:1}}' +
    '@keyframes wbFadeOut{from{opacity:1}to{opacity:0}}' +
    '@keyframes wbPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}' +
    '@keyframes wbSlide{from{transform:translateY(18px);opacity:0}to{transform:translateY(0);opacity:1}}' +
    '.wb-icon{font-size:5rem;animation:wbPop .5s cubic-bezier(.34,1.56,.64,1) .1s both;filter:drop-shadow(0 0 28px rgba(255,150,0,.5));}' +
    '.wb-head{font-family:"Bebas Neue",sans-serif;font-size:2.4rem;line-height:1;margin:.7rem 0 .3rem;background:linear-gradient(135deg,#b8ff57,#5edfff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:wbSlide .4s ease .25s both;}' +
    '.wb-sub{font-size:.88rem;color:rgba(240,244,255,.5);animation:wbSlide .4s ease .35s both;text-align:center;padding:0 2rem;}' +
    '.wb-bar{width:80px;height:3px;border-radius:99px;background:rgba(255,255,255,.1);margin:1.5rem auto 0;overflow:hidden;animation:wbSlide .4s ease .45s both;}' +
    '.wb-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#b8ff57,#5edfff);animation:wbProgress 2s linear .5s both;}' +
    '@keyframes wbProgress{from{width:0%}to{width:100%}}' +
    '.wb-tap{font-size:.62rem;color:rgba(240,244,255,.2);margin-top:1rem;letter-spacing:.1em;text-transform:uppercase;animation:wbSlide .4s ease .5s both;}' +
    '</style>' +
    '<div class="wb-icon">' + icon + '</div>' +
    '<div class="wb-head">' + headline + '</div>' +
    '<div class="wb-sub">' + sub + '</div>' +
    '<div class="wb-bar"><div class="wb-fill"></div></div>' +
    '<div class="wb-tap">Tap to continue</div>';

  document.body.appendChild(overlay);

  function dismiss() {
    overlay.style.animation = 'wbFadeOut .25s ease forwards';
    setTimeout(function() { if (overlay.parentNode) overlay.remove(); }, 260);
    if (typeof updateHomeScreen === 'function') updateHomeScreen();
  }

  // Auto-dismiss after 2.2s, or on tap
  var timer = setTimeout(dismiss, 2200);
  overlay.addEventListener('click', function() { clearTimeout(timer); dismiss(); });
  overlay.addEventListener('touchend', function(e) { e.preventDefault(); clearTimeout(timer); dismiss(); });
}

document.addEventListener("DOMContentLoaded", function() {
  if(typeof loadState==="function") loadState();

  // Show privacy consent banner on first ever open
  if (!localStorage.getItem('pitchiq_consent')) {
    var banner = document.createElement('div');
    banner.style.cssText = 'position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;z-index:999;' +
      'background:#0a1425;border-top:1px solid rgba(184,255,87,.25);padding:14px 16px;display:flex;align-items:flex-start;gap:12px;';
    banner.innerHTML =
      '<div style="flex:1;font-size:.72rem;color:rgba(240,244,255,.5);line-height:1.55;">' +
        '<strong style="color:#f0f4ff;">Before you play:</strong> PitchIQ stores your progress on this device. ' +
        'No ads, no tracking, no data sold. ' +
        'If you\'re under 13, please check with a parent first. ' +
        '<a href="privacy.html" style="color:#b8ff57;">Privacy Policy</a> · ' +
        '<a href="terms.html" style="color:#b8ff57;">Terms</a>' +
      '</div>' +
      '<button id="consent-btn" style="flex-shrink:0;padding:8px 16px;background:#b8ff57;color:#000;border:none;border-radius:8px;' +
        'font-weight:900;font-size:.8rem;cursor:pointer;-webkit-tap-highlight-color:transparent;">Got it</button>';
    document.body.appendChild(banner);
    document.getElementById('consent-btn').addEventListener('click', function() {
      localStorage.setItem('pitchiq_consent', '1');
      banner.style.transition = 'opacity .3s';
      banner.style.opacity = '0';
      setTimeout(function(){ banner.remove(); }, 300);
    });
  }

  document.documentElement.setAttribute("data-theme",(!S.settings||S.settings.darkMode!==false)?"dark":"light");
  if(S.name&&S.position){
    var _wasNewDay = S.lastLogin !== new Date().toDateString() && S.lastLogin !== '';
    var _prevStreak = S.streak || 0;
    if(typeof checkStreak==="function") checkStreak();
    _updateHeader();
    if(typeof renderPath==="function") renderPath();
    if(typeof renderDailyBanner==="function") renderDailyBanner();
    showScreen("s-path"); setNav("nb-path");
    if (_wasNewDay) showWelcomeBack(_prevStreak + 1);
    // Check if league week has ended (Monday reset)
    setTimeout(function(){
      if(typeof checkLeagueWeekEnd==="function") checkLeagueWeekEnd();
      // Pro weekly pack - guaranteed rare+ every Monday
      checkWeeklyProPack();
    }, 1500);
  } else if(S.name){
    _buildPositionGrid(); showScreen("s-pos");
  } else {
    showScreen("s-name");
  }
  var inp=document.getElementById("inp-name");
  if(inp){
    inp.addEventListener("focus",function(){inp.style.borderColor="var(--lime)";});
    inp.addEventListener("blur", function(){inp.style.borderColor="var(--b2)";});
    inp.addEventListener("keydown",function(e){if(e.key==="Enter") saveName();});
  } else {
    console.error("[FB] inp-name NOT FOUND - check HTML");
  }
  // PWA install prompt
  var _deferredInstall = null;
  window.addEventListener("beforeinstallprompt", function(e) {
    e.preventDefault();
    _deferredInstall = e;
    // Show install button in profile screen (rendered by renderProfile)
    // Also show a subtle toast after 10 seconds
    setTimeout(function() {
      if (_deferredInstall) {
        showToast("📲 Install PitchIQ as an app for the best experience!", "info");
      }
    }, 10000);
  });
  window._triggerInstall = function() {
    if (!_deferredInstall) {
      // Show instructions for iOS/desktop
      showToast("On iPhone: tap Share then 'Add to Home Screen'. On Android: tap ⋮ menu then 'Install app'.");
      return;
    }
    _deferredInstall.prompt();
    _deferredInstall.userChoice.then(function(choice) {
      if (choice.outcome === "accepted") {
        showToast("⚽ PitchIQ installed! Find it on your home screen.");
      }
      _deferredInstall = null;
    });
  };
  if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(function(){});
});

// ══════════════════════════════════════════════════════════════
//  LEAGUE SYSTEM
//  Mock data until Supabase is wired up.
//  addXP() in core.js calls updateLeagueXP(amount) after each earn.
// ══════════════════════════════════════════════════════════════

var LEAGUE_TIERS = {
  bronze:  { icon:'🥉', name:'Bronze',  col:'#cd7f32', next:'Silver',  prize:'Silver Pack 🎴',  promoteN:5, relegateN:5 },
  silver:  { icon:'🥈', name:'Silver',  col:'#c0c0c0', next:'Gold',    prize:'Gold Pack ⭐',    promoteN:5, relegateN:5 },
  gold:    { icon:'🥇', name:'Gold',    col:'#fbbf24', next:'Diamond', prize:'Diamond Pack 💎', promoteN:5, relegateN:5 },
  diamond: { icon:'💎', name:'Diamond', col:'#5edfff', next:'Elite',   prize:'Elite Pack 👑',   promoteN:5, relegateN:5 },
  elite:   { icon:'👑', name:'Elite',   col:'#ff5e8a', next:'—',       prize:'Legend Trophy 🏆',promoteN:0, relegateN:5 },
};

// Seed mock league players (replaced by Supabase data later)
function getMockLeaguePlayers() {
  var names = ['Marcus','Theo','Callum','Jamie','Ethan','Liam','Noah',
               'Harry','Oliver','George','Alfie','Freddie','Charlie',
               'Tommy','Archie','Finn','Rory','Kai','Leo'];
  var positions = ['STR','MID','WIN','FB','CB','GK'];
  var emojis    = ['⚡','💨','🔥','🎯','🛡️','🧤','💪','⭐','🏹','🌟'];
  var players   = [];

  // YOU always first in the list
  players.push({
    id: 'you', name: S.name || 'YOU', pos: S.position || 'STR',
    emoji: '🧠', weeklyXP: S.leagueWeeklyXP || 0, isYou: true,
  });

  // Generate 19 opponents with spread XP around yours
  var baseXP = Math.max(50, (S.leagueWeeklyXP || 100));
  names.forEach(function(name, i) {
    var spread = (Math.random() - 0.5) * baseXP * 2.5;
    var xp     = Math.max(0, Math.round(baseXP + spread));
    players.push({
      id: 'p' + i, name: name, pos: positions[i % positions.length],
      emoji: emojis[i % emojis.length], weeklyXP: xp, isYou: false,
    });
  });

  return players;
}

// League state
var LS = {
  tier:    S.leagueTier    || 'bronze',
  players: null,
  prevRanks: {},
};

function leagueRanked() {
  return LS.players.slice().sort(function(a, b) { return b.weeklyXP - a.weeklyXP; });
}

function leagueYouRank() {
  return leagueRanked().findIndex(function(p) { return p.isYou; }) + 1;
}

// Called by addXP in core.js after every XP earn
window.updateLeagueXP = function(amount) {
  if (!S.leagueWeeklyXP) S.leagueWeeklyXP = 0;
  S.leagueWeeklyXP += amount;
  saveState();

  // Update our player in the live list
  if (LS.players) {
    var you = LS.players.find(function(p) { return p.isYou; });
    if (you) {
      var rankBefore = leagueYouRank();
      you.weeklyXP   = S.leagueWeeklyXP;
      var rankAfter  = leagueYouRank();

      // Re-render if league screen is open
      if (document.getElementById('s-league') &&
          document.getElementById('s-league').classList.contains('on')) {
        renderLeagueBoard();
      }

      // Toast if moved up
      if (rankAfter < rankBefore) {
        var jumped = rankBefore - rankAfter;
        showToast('⚽ Moved up ' + jumped + ' place' + (jumped > 1 ? 's' : '') + '!',
                  'You\'re now rank ' + rankAfter + ' in ' + LEAGUE_TIERS[LS.tier].name + ' League.');
      }
    }
  }
};

// ── RENDER LEAGUE ────────────────────────────────────────────

function renderLeague() {
  // Init players if first visit
  if (!LS.players) {
    LS.players = getMockLeaguePlayers();
    // Set initial prev ranks
    leagueRanked().forEach(function(p, i) { LS.prevRanks[p.id] = i + 1; });
    // Start mock live simulation
    startLeagueSim();
  }

  var tier = LEAGUE_TIERS[LS.tier];
  var container = document.getElementById('league-content');
  if (!container) return;

  container.innerHTML =
    // Back button
    '<div style="display:flex;align-items:center;gap:12px;padding:14px 16px 0;">' +
      '<button onclick="goHome()" style="background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);' +
      'color:rgba(240,244,255,.7);font-family:\'DM Sans\',sans-serif;font-size:.8rem;font-weight:700;' +
      'padding:.42rem .9rem;border-radius:99px;cursor:pointer;">← Back</button>' +
      '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.3rem;color:rgba(240,244,255,.9);">🏆 LEAGUE</div>' +
    '</div>' +
    // Header
    '<div style="position:relative;overflow:hidden;padding:20px 16px 16px;border-bottom:1px solid rgba(255,255,255,.08);">' +
      '<div style="position:absolute;inset:0;pointer-events:none;opacity:.12;background:radial-gradient(ellipse at 50% 0%,' + tier.col + ',transparent 70%);"></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;position:relative;">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<div style="font-size:2.2rem;filter:drop-shadow(0 0 10px ' + tier.col + ');animation:gafferBob 2.5s ease-in-out infinite;">' + tier.icon + '</div>' +
          '<div>' +
            '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.8rem;line-height:1;color:' + tier.col + ';text-shadow:0 0 16px ' + tier.col + '55;">' + tier.name + ' League</div>' +
            '<div style="font-size:.68rem;color:rgba(240,244,255,.35);font-weight:600;letter-spacing:.06em;">Week ' + (S.leagueWeek || 1) + ' · 20 Players</div>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:right;">' +
          '<div style="font-size:.58rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,244,255,.3);">Ends in</div>' +
          '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.4rem;color:' + getLeagueTimerColor() + ';text-shadow:0 0 8px rgba(255,182,39,.4);" id="league-timer">' + getLeagueTimer() + '</div>' +
        '</div>' +
      '</div>' +
      // Promo/relegate strip
      '<div style="display:flex;gap:8px;position:relative;">' +
        '<div style="flex:1;border-radius:10px;padding:7px 10px;background:rgba(184,255,87,.08);border:1px solid rgba(184,255,87,.2);color:#b8ff57;font-size:.7rem;font-weight:700;display:flex;align-items:center;gap:6px;">' +
          '<span>🚀</span><span>Top 5 → ' + tier.next + ' League</span>' +
        '</div>' +
        '<div style="flex:1;border-radius:10px;padding:7px 10px;background:rgba(255,94,138,.08);border:1px solid rgba(255,94,138,.18);color:#ff5e8a;font-size:.7rem;font-weight:700;display:flex;align-items:center;gap:6px;">' +
          '<span>⬇️</span><span>Bottom 5 relegate</span>' +
        '</div>' +
      '</div>' +
    '</div>' +

    // Live bar
    '<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 16px;border-bottom:1px solid rgba(255,255,255,.06);background:rgba(0,0,0,.2);">' +
      '<div style="display:flex;align-items:center;gap:7px;">' +
        '<div style="width:7px;height:7px;border-radius:50%;background:#b8ff57;box-shadow:0 0 6px #b8ff57;animation:liveDot 1.4s ease-in-out infinite;"></div>' +
        '<span style="font-size:.68rem;font-weight:700;letter-spacing:.08em;color:#b8ff57;text-transform:uppercase;">Live</span>' +
      '</div>' +
      '<span style="font-size:.68rem;color:rgba(240,244,255,.3);font-weight:600;" id="league-online">Loading...</span>' +
    '</div>' +

    // Board
    '<div style="padding:0 10px 20px;" id="league-board"></div>';

  renderLeagueBoard();
  updateLeagueOnlineCount();

  // Timer tick
  if (window._leagueTimerTick) clearInterval(window._leagueTimerTick);
  window._leagueTimerTick = setInterval(function() {
    var el = document.getElementById('league-timer');
    if (el) el.textContent = getLeagueTimer();
  }, 60000);
}

function renderLeagueBoard(flashId) {
  var board = document.getElementById('league-board');
  if (!board) return;

  var ranked = leagueRanked();
  var tier   = LEAGUE_TIERS[LS.tier];
  var maxXP  = Math.max(1, ranked[0] ? ranked[0].weeklyXP : 1);
  var html   = '';
  var lastZone = null;

  ranked.forEach(function(p, i) {
    var rank = i + 1;
    var zone = rank <= 5 ? 'promote' : rank <= 15 ? 'safe' : 'relegate';

    // Zone divider
    if (zone !== lastZone) {
      var zoneCfg = {
        promote:  { col:'rgba(184,255,87,.25)',  tc:'#b8ff57', label:'🚀 Promotion Zone'  },
        safe:     { col:'rgba(255,255,255,.07)', tc:'rgba(240,244,255,.3)', label:'✅ Safe Zone' },
        relegate: { col:'rgba(255,94,138,.2)',   tc:'#ff5e8a', label:'⬇️ Relegation Zone' },
      }[zone];
      html += '<div style="display:flex;align-items:center;gap:8px;padding:10px 6px 5px;font-size:.58rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:' + zoneCfg.tc + ';">' +
        '<div style="flex:1;height:1px;background:' + zoneCfg.col + ';"></div>' + zoneCfg.label +
        '<div style="flex:1;height:1px;background:' + zoneCfg.col + ';"></div>' +
      '</div>';
      lastZone = zone;
    }

    var prevRank = LS.prevRanks[p.id] || rank;
    var moved    = rank - prevRank;
    var moveHtml = '<span style="font-size:.6rem;font-weight:800;min-width:16px;text-align:center;color:rgba(240,244,255,.25);">—</span>';
    if (moved < 0) moveHtml = '<span style="font-size:.6rem;font-weight:800;min-width:16px;text-align:center;color:#b8ff57;">▲' + Math.abs(moved) + '</span>';
    if (moved > 0) moveHtml = '<span style="font-size:.6rem;font-weight:800;min-width:16px;text-align:center;color:#ff5e8a;">▼' + Math.abs(moved) + '</span>';

    var rankCol  = p.isYou ? '#b8ff57' : rank <= 3 ? '#fbbf24' : 'rgba(240,244,255,.3)';
    var medal    = rank === 1 ? '👑' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
    var barCol   = zone === 'promote' ? '#b8ff57' : zone === 'relegate' ? '#ff5e8a' : '#5edfff';
    var barPct   = Math.round((p.weeklyXP / Math.max(maxXP, 1)) * 100);
    var rowBg    = p.isYou ? 'rgba(184,255,87,.06)' : zone === 'promote' ? 'rgba(184,255,87,.02)' : zone === 'relegate' ? 'rgba(255,94,138,.02)' : 'transparent';
    var rowBdr   = p.isYou ? 'rgba(184,255,87,.2)' : zone === 'promote' ? 'rgba(184,255,87,.08)' : zone === 'relegate' ? 'rgba(255,94,138,.07)' : 'rgba(255,255,255,.05)';
    var flash    = p.id === flashId ? 'animation:rowFlash .6s ease forwards;' : '';

    html +=
      '<div id="lrow-' + p.id + '" style="display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:12px;margin-bottom:4px;border:1px solid ' + rowBdr + ';background:' + rowBg + ';' + flash + '">' +
        // Rank
        '<div style="min-width:24px;text-align:center;font-family:\'Bebas Neue\',sans-serif;font-size:1.05rem;line-height:1;color:' + rankCol + ';">' + rank + '</div>' +
        // Move
        moveHtml +
        // Avatar circle
        '<div style="width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1rem;flex-shrink:0;border:1.5px solid ' + (p.isYou ? 'rgba(184,255,87,.4)' : 'rgba(255,255,255,.1)') + ';background:' + (p.isYou ? 'rgba(184,255,87,.1)' : 'rgba(255,255,255,.05)') + (p.isYou ? ';box-shadow:0 0 8px rgba(184,255,87,.25)' : '') + ';">' +
          (medal || p.emoji) +
        '</div>' +
        // Info
        '<div style="flex:1;min-width:0;">' +
          '<div style="display:flex;align-items:center;gap:6px;">' +
            '<div style="font-weight:800;font-size:.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + p.name + '</div>' +
            (p.isYou ? '<span style="font-size:.56rem;font-weight:800;letter-spacing:.08em;background:rgba(184,255,87,.15);color:#b8ff57;padding:1px 6px;border-radius:99px;border:1px solid rgba(184,255,87,.3);flex-shrink:0;">YOU</span>' : '') +
          '</div>' +
          '<div style="font-size:.65rem;color:rgba(240,244,255,.35);font-weight:600;margin-top:1px;">' + p.pos + '</div>' +
        '</div>' +
        // XP
        '<div style="min-width:85px;text-align:right;">' +
          '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.1rem;line-height:1;color:' + (p.isYou ? '#b8ff57' : 'var(--t1)') + (p.isYou ? ';text-shadow:0 0 8px rgba(184,255,87,.4)' : '') + ';">' +
            p.weeklyXP + ' <span style="font-size:.58rem;opacity:.4;font-family:\'DM Sans\',sans-serif;font-weight:700;">XP</span>' +
          '</div>' +
          '<div style="margin-top:4px;height:3px;border-radius:99px;background:rgba(255,255,255,.07);">' +
            '<div style="height:100%;border-radius:99px;background:' + barCol + ';width:' + barPct + '%;transition:width .7s cubic-bezier(.34,1.2,.64,1);"></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  });

  board.innerHTML = html;

  // Update prev ranks
  ranked.forEach(function(p, i) { LS.prevRanks[p.id] = i + 1; });
}

// ── LEAGUE TIMER ─────────────────────────────────────────────

function getLeagueTimer() {
  var now    = new Date();
  var monday = new Date(now);
  var day    = monday.getDay();
  var daysUntilMonday = day === 0 ? 1 : (8 - day) % 7 || 7;
  monday.setDate(monday.getDate() + daysUntilMonday);
  monday.setHours(0, 0, 0, 0);
  var diff = monday - now;
  var d = Math.floor(diff / 86400000);
  var h = Math.floor((diff % 86400000) / 3600000);
  var m = Math.floor((diff % 3600000) / 60000);
  return d > 0 ? d + 'd ' + h + 'h' : h > 0 ? h + 'h ' + m + 'm' : m + 'm';
}

function getLeagueTimerColor() {
  var now  = new Date();
  var day  = now.getDay();
  var daysLeft = day === 0 ? 1 : (8 - day) % 7 || 7;
  return daysLeft <= 1 ? '#ff5e8a' : daysLeft <= 2 ? '#ffb627' : '#fbbf24';
}

function updateLeagueOnlineCount() {
  var el = document.getElementById('league-online');
  if (el) {
    var count = Math.floor(Math.random() * 8) + 8;
    el.textContent = count + ' players active this week';
  }
}

// ── MOCK LIVE SIMULATION ─────────────────────────────────────
// Simulates other players earning XP so the league feels live.
// Removed when Supabase real-time is wired up.

var _leagueSimInterval = null;

function startLeagueSim() {
  if (_leagueSimInterval) return; // already running
  _leagueSimInterval = setInterval(function() {
    if (!LS.players) return;
    // Only simulate when league screen is visible
    var screen = document.getElementById('s-league');
    if (!screen || !screen.classList.contains('on')) return;

    // Random non-you player gains XP
    var others = LS.players.filter(function(p) { return !p.isYou; });
    if (!others.length) return;
    var p      = others[Math.floor(Math.random() * others.length)];
    var amount = [15, 20, 30, 35, 40, 50, 60, 80][Math.floor(Math.random() * 8)];

    var rankBefore = leagueYouRank();
    p.weeklyXP += amount;
    var rankAfter  = leagueYouRank();

    renderLeagueBoard(p.id);

    // Spawn XP float on their row
    var rowEl = document.getElementById('lrow-' + p.id);
    if (rowEl) spawnLeagueXPFloat(amount, rowEl);

    // Overtake toast — only when someone passes YOU
    if (rankAfter > rankBefore) {
      showToast('😤 ' + p.name + ' just overtook you!',
                p.name + ' gained ' + amount + ' XP. You\'re now rank ' + rankAfter + '. Keep going!');
    }
  }, 6000); // every 6 seconds
}

function spawnLeagueXPFloat(amount, rowEl) {
  var rect = rowEl.getBoundingClientRect();
  var div  = document.createElement('div');
  div.textContent = '+' + amount;
  div.style.cssText = 'position:fixed;z-index:500;pointer-events:none;' +
    'font-family:\'Bebas Neue\',sans-serif;font-size:1rem;color:#b8ff57;' +
    'text-shadow:0 0 8px rgba(184,255,87,.8);' +
    'left:' + (rect.right - 50) + 'px;top:' + rect.top + 'px;' +
    'animation:floatUp 1.2s ease forwards;';
  document.body.appendChild(div);
  setTimeout(function() { if (div.parentNode) div.remove(); }, 1300);
}

// ── WEEK END CHECK ───────────────────────────────────────────
// Called on app load — if it's Monday and we haven't resolved yet, show results.

function checkWeeklyProPack() {
  if (typeof hasPro !== 'function' || !hasPro()) return;
  var now = new Date();
  if (now.getDay() !== 1) return; // Monday only
  var thisMonday = new Date(now); thisMonday.setHours(0,0,0,0);
  var lastPack = S.lastWeeklyProPack ? new Date(S.lastWeeklyProPack) : null;
  if (lastPack && lastPack >= thisMonday) return; // already given this week
  S.lastWeeklyProPack = now.toISOString();
  if (typeof saveState === 'function') saveState();
  // Queue a rare+ pack
  setTimeout(function() {
    if (typeof rollPrize !== 'function' || typeof openFUTPack !== 'function') return;
    // Force rare+
    var rarities = ['rare','epic','legendary'];
    var rarity = rarities[Math.floor(Math.random() * rarities.length * 0.7)]; // weighted toward rare
    if (!rarity) rarity = 'rare';
    var pool = typeof getItemsByRarity === 'function' ? getItemsByRarity(rarity) : [];
    if (!pool.length) return;
    var prize = Object.assign({}, pool[Math.floor(Math.random() * pool.length)], {rarity: rarity});
    showToast('⭐ Your weekly Pro pack is ready!');
    setTimeout(function() { openFUTPack([prize], function() {}); }, 2000);
  }, 3000);
}

function checkLeagueWeekEnd() {
  var now = new Date();
  if (now.getDay() !== 1) return; // only on Monday
  var lastReset = S.lastLeagueReset;
  var thisMonday = new Date(now);
  thisMonday.setHours(0,0,0,0);
  if (lastReset && new Date(lastReset) >= thisMonday) return; // already done

  // Show week-end result
  showLeagueWeekEnd();
}

function showLeagueWeekEnd() {
  // Init players if not already done this session
  if (!LS.players) {
    LS.players = getMockLeaguePlayers();
    leagueRanked().forEach(function(p,i){ LS.prevRanks[p.id] = i+1; });
  }
  var ranked  = leagueRanked();
  var youRank = leagueYouRank();
  var tier    = LEAGUE_TIERS[LS.tier];
  var tiers   = ['bronze','silver','gold','diamond','elite'];

  var isPromote  = youRank <= 5;
  var isRelegate = youRank > 15;
  var emoji, title, sub;

  if (isPromote) {
    emoji = '🚀'; title = 'PROMOTED!';
    sub = 'You finished rank ' + youRank + ' and you\'re moving up to ' + tier.next + ' League!';
  } else if (isRelegate) {
    emoji = '😤'; title = 'RELEGATED';
    sub = 'You finished rank ' + youRank + '. Work harder next week — you\'ve got this!';
  } else {
    emoji = '✅'; title = 'SAFE!';
    sub = 'You finished rank ' + youRank + ' and stay in ' + tier.name + ' League. Push for top 5!';
  }

  var overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:20px;';
  overlay.innerHTML =
    '<div style="background:#080d18;border:1px solid rgba(251,191,36,.3);border-radius:24px;padding:28px 22px;text-align:center;max-width:320px;width:100%;">' +
      '<div style="font-size:4rem;margin-bottom:8px;">' + emoji + '</div>' +
      '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:2.2rem;color:#fbbf24;line-height:1;margin-bottom:8px;text-shadow:0 0 20px rgba(251,191,36,.4);">' + title + '</div>' +
      '<div style="font-size:.85rem;color:rgba(240,244,255,.6);line-height:1.55;margin-bottom:18px;">' + sub + '</div>' +
      (isPromote ? '<div style="background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.25);border-radius:12px;padding:12px;margin-bottom:14px;">' +
        '<div style="font-size:.6rem;font-weight:800;letter-spacing:.1em;color:rgba(251,191,36,.6);margin-bottom:5px;">YOUR PRIZE</div>' +
        '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.4rem;color:#fbbf24;">' + tier.prize + '</div>' +
      '</div>' : '') +
      '<button onclick="resolveLeagueWeek(' + isPromote + ',' + isRelegate + ',this)" style="width:100%;padding:13px;border:none;border-radius:12px;background:linear-gradient(135deg,#fbbf24,#d97706);color:#000;font-family:\'DM Sans\',sans-serif;font-weight:900;font-size:.95rem;cursor:pointer;">' +
        (isPromote ? 'Claim Prize & Continue →' : 'Try Again Next Week →') +
      '</button>' +
    '</div>';
  document.body.appendChild(overlay);
}

window.resolveLeagueWeek = function(promoted, relegated, btn) {
  btn.closest('div[style]').remove();
  var tiers = ['bronze','silver','gold','diamond','elite'];
  var idx   = tiers.indexOf(LS.tier);

  if (promoted && idx < tiers.length - 1) {
    LS.tier = tiers[idx + 1];
    S.leagueTier = LS.tier;
    // Open a prize pack
    if (typeof openFUTPack === 'function') {
      var promotionPrize = [{rarity:'rare',emoji:'🎴',name:LEAGUE_TIERS[tiers[idx]].prize,desc:'Earned by promotion!'}];
      setTimeout(function() { openFUTPack(promotionPrize, function() {}); }, 400);
    }
  } else if (relegated && idx > 0) {
    LS.tier = tiers[idx - 1];
    S.leagueTier = LS.tier;
  }

  // Reset weekly XP and regenerate players
  S.leagueWeeklyXP = 0;
  S.leagueWeek     = (S.leagueWeek || 1) + 1;
  S.lastLeagueReset = new Date().toISOString();
  LS.players = null;
  LS.prevRanks = {};
  saveState();

  if (document.getElementById('s-league').classList.contains('on')) {
    renderLeague();
  }
};

// Inject league CSS animations into the page
(function() {
  if (document.getElementById('league-anims')) return;
  var s = document.createElement('style');
  s.id = 'league-anims';
  s.textContent =
    '@keyframes liveDot{0%,100%{opacity:1;transform:scale(1);}50%{opacity:.35;transform:scale(.65);}}' +
    '@keyframes rowFlash{0%{background:rgba(255,182,39,.18);}100%{background:transparent;}}';
  document.head.appendChild(s);
})();


// ── HOME SCREEN EXTRAS ────────────────────────────────────────

window.homeContinue = function() {
  // Find the next incomplete chapter and jump to path
  showScreen('s-path');
  setNav('nb-path');
  // Scroll to first incomplete chapter node after a tick
  setTimeout(function() {
    var first = document.querySelector('.nwrap');
    if (first) first.scrollIntoView({behavior:'smooth', block:'center'});
  }, 200);
};

function updateHomeScreen() {
  // Player name
  var nameEl = document.getElementById('hdr-name-hero');
  if (nameEl) nameEl.textContent = (S.name || 'PLAYER').toUpperCase();

  // Streak fire
  var streak = S.streak || 0;
  var fireEl  = document.getElementById('streak-fire-num');
  var nbStrk  = document.getElementById('nb-streak-num');
  if (fireEl) fireEl.textContent = streak;
  if (nbStrk) {
    nbStrk.textContent = streak;
    nbStrk.style.display = streak > 0 ? 'block' : 'none';
  }

  // Animate fire based on streak length
  var fireIcon = document.getElementById('streak-fire-icon');
  if (fireIcon) {
    fireIcon.textContent = streak >= 7 ? '🔥' : streak >= 3 ? '🔥' : '🔥';
    fireIcon.style.fontSize = streak >= 30 ? '2.2rem' : streak >= 7 ? '1.95rem' : '1.85rem';
  }

  // Continue sub-label — find next chapter with level progress
  var contSub = document.getElementById('home-continue-sub');
  if (contSub && typeof ALL_CHAPTERS !== 'undefined') {
    var nextCh = ALL_CHAPTERS.find(function(ch) {
      var done = typeof levelsCompleted === 'function' ? levelsCompleted(ch.id) : 0;
      return done < 5;
    });
    if (nextCh) {
      var lvDone = typeof levelsCompleted === 'function' ? levelsCompleted(nextCh.id) : 0;
      var lvNext = Math.min(lvDone + 1, 5);
      contSub.textContent = nextCh.emoji + ' ' + nextCh.title + ' · Level ' + lvNext + ' of 5';
    } else {
      contSub.textContent = 'All chapters mastered 🏆';
    }
  }

  // Packs sub-label
  var packsSub   = document.getElementById('home-packs-sub');
  var packsBadge = document.getElementById('home-packs-badge');
  var packs = (S.unclaimedPacks || []).length || 0;
  if (packsSub)   packsSub.textContent   = packs > 0 ? packs + ' pack' + (packs > 1 ? 's' : '') + ' ready!' : 'Complete chapters';
  if (packsBadge) {
    packsBadge.textContent   = packs > 0 ? packs + '!' : '→';
    packsBadge.style.background  = packs > 0 ? 'rgba(251,191,36,.3)'  : 'rgba(251,191,36,.15)';
    packsBadge.style.borderColor = packs > 0 ? 'rgba(251,191,36,.6)'  : 'rgba(251,191,36,.25)';
    packsBadge.style.color       = '#fbbf24';
  }

  // League sub-label
  // Drill sub-label on home
  var drillSub = document.getElementById('home-drill-sub');
  if (drillSub && typeof getTodaysDrill === 'function') {
    var td2 = getTodaysDrill();
    if (td2) drillSub.textContent = td2.emoji + ' ' + td2.title + ' · ' + (td2.duration || '10 mins');
  }

  var leagueSub = document.getElementById('home-league-sub');
  if (leagueSub) {
    var tier = (S.leagueTier || 'bronze');
    var tierName = tier.charAt(0).toUpperCase() + tier.slice(1);
    // Show actual rank if league has loaded
    var rankText = 'Rank --';
    if (typeof LS !== 'undefined' && LS.players) {
      var ranked = typeof leagueRanked === 'function' ? leagueRanked() : [];
      var myRank = ranked.findIndex(function(p){ return p.isYou; });
      if (myRank !== -1) rankText = 'Rank #' + (myRank + 1);
    }
    leagueSub.textContent = tierName + ' League · ' + rankText;
  }

  // Daily banner title + streak bonus message
  var _dailyDone = S.lastDailyDate === new Date().toDateString();
  var dbt = document.getElementById('daily-banner-title');
  if (dbt) {
    dbt.textContent = _dailyDone ? 'Daily Complete ✓' : 'Daily Challenge';
    var banner = document.getElementById('daily-banner');
    if (banner) {
      banner.style.opacity = _dailyDone ? '.55' : '1';
      banner.style.cursor  = _dailyDone ? 'default' : 'pointer';
    }
  }
  // Show streak bonus hint in daily banner
  var dhs = document.getElementById('daily-home-sub');
  if (dhs && !_dailyDone) {
    var streak = S.streak || 0;
    if (streak >= 7) {
      dhs.textContent = '10 questions · 🔥 ' + streak + ' streak · Rare+ card guaranteed!';
      dhs.style.color = 'rgba(251,191,36,.8)';
    } else if (streak >= 3) {
      dhs.textContent = '10 questions · 🔥 ' + streak + ' day streak · Keep it going!';
    }
  }
  // Update collection count pill
  if (typeof window._updateCollCount === 'function') window._updateCollCount();
}

// ══════════════════════════════════════════════════════════════
//  PRO PAYWALL
// ══════════════════════════════════════════════════════════════

var _selectedProPlan = 'once';

window.showProPaywall = function() {
  showScreen('s-pro');
};

window.selectProPlan = function(plan) {
  _selectedProPlan = plan;
  var ids    = { once:'pro-once-btn', annual:'pro-annual-btn' };
  var checks = { once:'pro-check-once', annual:'pro-check-annual' };
  var borders = { once:'rgba(184,255,87,.45)', annual:'rgba(251,191,36,.45)' };
  var bgs = {
    once:   'linear-gradient(135deg,rgba(184,255,87,.12),rgba(94,223,255,.06))',
    annual: 'linear-gradient(135deg,rgba(251,191,36,.12),rgba(251,120,0,.06))'
  };
  var checkColors = { once:'#b8ff57', annual:'#fbbf24' };
  var ctaLabels   = { once:'UNLOCK FOREVER — £4.99', annual:'GO PRO — £9.99/YEAR' };
  var dimBorder = 'rgba(255,255,255,.08)';
  var dimBg     = 'rgba(255,255,255,.02)';

  ['once','annual'].forEach(function(p) {
    var btn = document.getElementById(ids[p]);
    var chk = document.getElementById(checks[p]);
    var active = (p === plan);
    if (btn) { btn.style.borderColor = active ? borders[p] : dimBorder; btn.style.background = active ? bgs[p] : dimBg; }
    if (chk) {
      chk.style.background  = active ? checkColors[p] : 'transparent';
      chk.style.borderColor = active ? checkColors[p] : 'rgba(255,255,255,.2)';
      chk.innerHTML = active ? '<div style="width:8px;height:8px;border-radius:50%;background:#000;margin:auto;margin-top:4px;"></div>' : '';
    }
  });

  var ctaBtn = document.getElementById('pro-cta-btn');
  if (ctaBtn) {
    ctaBtn.textContent = ctaLabels[plan] || ctaLabels.annual;
    ctaBtn.style.background = plan === 'once'
      ? 'linear-gradient(135deg,#b8ff57,#5edfff)'
      : 'linear-gradient(135deg,#fbbf24,#d97706)';
    ctaBtn.style.color = '#000';
  }
};

window.activateProPlan = function() {
  var stripeLink = _selectedProPlan === 'once' ? STRIPE_PRO_ONCE : STRIPE_PRO_ANNUAL;

  // If Stripe not configured yet, fall back to direct grant (dev mode)
  if (!stripeLink || stripeLink.indexOf('YOUR_') !== -1) {
    var dur = _selectedProPlan === 'once' ? null : 365*24*60*60*1000;
    if (typeof grantPro === 'function') grantPro(dur);
    showToast(_selectedProPlan === 'once' ? '🎉 [DEV] Unlocked forever!' : '⭐ [DEV] Pro activated!');
    goHome();
    if (typeof renderPath === 'function') renderPath();
    updateHomeScreen();
    return;
  }

  // Real payment — redirect to Stripe
  var ctaBtn = document.getElementById('pro-cta-btn');
  if (ctaBtn) {
    ctaBtn.disabled = true;
    ctaBtn.textContent = 'Redirecting...';
    ctaBtn.style.opacity = '0.8';
  }

  // Encode plan in the URL for return handler
  var sep = stripeLink.indexOf('?') !== -1 ? '&' : '?';
  window.location.href = stripeLink + sep + 'client_reference_id=' + encodeURIComponent(_selectedProPlan);
};
