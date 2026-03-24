// ============================================================
//  PitchIQ — analysis.js
//  Player Video Analysis — £149
//
//  SETUP (5 mins):
//  1. stripe.com → Payment Links → Create: £149, "PitchIQ Player Analysis"
//  2. Set success redirect URL to: https://YOUR-DOMAIN/?analysis=success
//  3. Replace YOUR_PAYMENT_LINK below with your Stripe link
//  4. Replace YOUR_EMAIL below with where you want to be notified
// ============================================================
'use strict';

// ─── CUSTOMISE THESE ─────────────────────────────────────────
var STRIPE_LINK  = 'https://buy.stripe.com/YOUR_PAYMENT_LINK';
var COACH_EMAIL  = 'coach@pitchiq.app';
// ─────────────────────────────────────────────────────────────

var _azFile = null;

// ── CSS ───────────────────────────────────────────────────────
(function() {
  if (document.getElementById('az-css')) return;
  var s = document.createElement('style');
  s.id = 'az-css';
  s.textContent =
    '.az{background:var(--bg);min-height:100%;padding-bottom:40px}' +
    '.az-hdr{display:flex;align-items:center;gap:12px;padding:13px 16px;border-bottom:1px solid rgba(255,255,255,.07);position:sticky;top:0;z-index:2;background:rgba(5,8,15,.94);backdrop-filter:blur(14px)}' +
    '.az-x{width:33px;height:33px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:transparent;color:#f5f5f7;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0}' +
    '.az-hero{position:relative;overflow:hidden;padding:28px 20px 20px;text-align:center}' +
    '.az-hero::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 0%,rgba(251,191,36,.1),transparent 60%);pointer-events:none}' +
    '.az-sec{padding:0 16px 18px}' +
    '.az-sec-lbl{font-size:.6rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,244,255,.28);margin-bottom:9px}' +
    '.az-feat{display:flex;align-items:flex-start;gap:12px;padding:11px;background:var(--s1);border:1px solid var(--b1);border-radius:12px;margin-bottom:8px}' +
    '.az-feat-icon{width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:1rem;flex-shrink:0;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.2)}' +
    '.az-steps{background:var(--s1);border:1px solid var(--b1);border-radius:14px;padding:14px 16px}' +
    '.az-step{display:flex;align-items:flex-start;gap:12px;padding:9px 0}' +
    '.az-dot{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:800;flex-shrink:0;margin-top:1px}' +
    '.az-dot.on{background:var(--lime);color:#000}' +
    '.az-dot.off{background:rgba(255,255,255,.07);color:rgba(240,244,255,.3);border:1px solid rgba(255,255,255,.08)}' +
    '.az-line{width:2px;height:16px;margin:0 1px 0 12px;background:rgba(255,255,255,.08)}' +
    '.az-inp{width:100%;padding:.72rem .9rem;border-radius:10px;background:var(--s2);border:1.5px solid var(--b2);color:var(--t1);font-family:"DM Sans",sans-serif;font-size:16px;outline:none;transition:border-color .15s;-webkit-appearance:none}' +
    '.az-inp:focus{border-color:var(--lime)}' +
    '.az-lbl{font-size:.68rem;color:rgba(240,244,255,.4);margin-bottom:5px;font-weight:600}' +
    '.az-upload{border:2px dashed rgba(184,255,87,.3);border-radius:16px;padding:26px 16px;text-align:center;cursor:pointer;transition:all .2s;background:rgba(184,255,87,.03);-webkit-tap-highlight-color:transparent}' +
    '.az-upload:hover,.az-upload.drag{border-color:rgba(184,255,87,.6);background:rgba(184,255,87,.07)}' +
    '.az-upload.got{border-style:solid;border-color:rgba(184,255,87,.5);background:rgba(184,255,87,.06)}' +
    '.az-preview{display:none;margin-top:10px;padding:10px 14px;background:rgba(184,255,87,.06);border:1px solid rgba(184,255,87,.2);border-radius:10px;align-items:center;gap:10px}' +
    '.az-price{background:linear-gradient(135deg,rgba(251,191,36,.1),rgba(255,94,138,.05));border:1.5px solid rgba(251,191,36,.3);border-radius:14px;padding:14px 16px;margin-bottom:14px}' +
    '.az-pay{width:100%;padding:15px;border:none;border-radius:14px;background:linear-gradient(135deg,#fbbf24,#d97706);color:#000;font-family:"DM Sans",sans-serif;font-weight:900;font-size:1rem;cursor:pointer;box-shadow:0 4px 20px rgba(251,191,36,.35);-webkit-tap-highlight-color:transparent}' +
    '.az-success{text-align:center;padding:3rem 1.5rem}' +
    '.az-check-list{background:rgba(184,255,87,.06);border:1px solid rgba(184,255,87,.2);border-radius:14px;padding:16px;margin-bottom:20px;text-align:left}' +
    '.az-check-item{display:flex;align-items:flex-start;gap:8px;font-size:.78rem;color:rgba(240,244,255,.65);margin-bottom:7px}' +
    '@keyframes azSpin{to{transform:rotate(360deg)}}' +
    '.az-spinner{width:20px;height:20px;border:2px solid rgba(0,0,0,.2);border-top-color:#000;border-radius:50%;animation:azSpin .7s linear infinite;display:inline-block;vertical-align:middle;margin-right:8px}';
  document.head.appendChild(s);
})();

// ── Check for Stripe return ───────────────────────────────────
(function() {
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('analysis') !== 'success') return;
    window.history.replaceState({}, '', window.location.pathname);
    setTimeout(function() {
      var sub = JSON.parse(localStorage.getItem('fb_az_sub') || 'null');
      if (sub) { sub.paidAt = sub.paidAt || new Date().toISOString(); }
      openAnalysisScreen(sub || { paidAt: new Date().toISOString() });
    }, 1200);
  } catch(e) {}
})();

// ── Entry point ───────────────────────────────────────────────
window.openAnalysisScreen = function(prefilled) {
  var existing = document.getElementById('az-overlay');
  if (existing) existing.remove();
  _azFile = null;

  var overlay = document.createElement('div');
  overlay.id = 'az-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:400;background:var(--bg);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;max-width:430px;left:50%;right:auto;transform:translateX(-50%);';
  document.body.appendChild(overlay);

  // Returning from Stripe?
  if (prefilled && prefilled.paidAt) {
    renderSuccess(overlay, prefilled);
    return;
  }
  // Previously paid?
  try {
    var prev = JSON.parse(localStorage.getItem('fb_az_sub') || 'null');
    if (prev && prev.paidAt) { renderSuccess(overlay, prev); return; }
  } catch(e) {}

  renderForm(overlay);
};

// ── Helpers ───────────────────────────────────────────────────
function el(tag, css, html) {
  var e = document.createElement(tag);
  if (css) e.style.cssText = css;
  if (html) e.innerHTML = html;
  return e;
}
function div(css, html) { return el('div', css, html); }
function closeBtn(overlayId) {
  var b = document.createElement('button');
  b.className = 'az-x';
  b.textContent = '✕';
  b.setAttribute('aria-label', 'Close');
  b.addEventListener('click', function() {
    var o = document.getElementById(overlayId);
    if (o) o.remove();
  });
  return b;
}

// ── Form ──────────────────────────────────────────────────────
function renderForm(overlay) {
  var wrap = div(null);
  wrap.className = 'az';

  // Header
  var hdr = div(null);
  hdr.className = 'az-hdr';
  hdr.appendChild(closeBtn('az-overlay'));
  var hdrText = div();
  hdrText.innerHTML =
    '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.1rem;line-height:1">🎥 Player Analysis</div>' +
    '<div style="font-size:.58rem;color:rgba(240,244,255,.35);letter-spacing:.09em">UEFA/FA COACHING REVIEW</div>';
  hdr.appendChild(hdrText);
  wrap.appendChild(hdr);

  // Hero
  var hero = div(null);
  hero.className = 'az-hero';
  hero.innerHTML =
    '<div style="font-size:2.8rem;margin-bottom:10px;filter:drop-shadow(0 0 20px rgba(251,191,36,.4))">🎬</div>' +
    '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.9rem;line-height:1;margin-bottom:7px;background:linear-gradient(135deg,#fbbf24,#5edfff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">Get Professionally Analysed</div>' +
    '<div style="font-size:.84rem;color:rgba(240,244,255,.5);line-height:1.6;max-width:290px;margin:0 auto">Share your footage. A UEFA/FA coach analyses it and sends back a written report plus personalised drills.</div>';
  wrap.appendChild(hero);

  // Features
  var featSec = div(null);
  featSec.className = 'az-sec';
  var featLbl = div(null); featLbl.className = 'az-sec-lbl'; featLbl.textContent = 'What you receive';
  featSec.appendChild(featLbl);
  [
    ['🎯','Honest technical assessment','Your specific strengths, weaknesses and priorities — no sugar-coating'],
    ['📋','5 personalised drills','Targeting YOUR specific weaknesses, not generic exercises'],
    ['🧠','Tactical and positional review','Movement, decision-making, how you read the game'],
    ['💬','Detailed written report','Something you can re-read and act on for months'],
    ['⏱️','48-hour turnaround','Report delivered within two working days of payment'],
  ].forEach(function(f) {
    var row = div(null); row.className = 'az-feat';
    var ico = div(null); ico.className = 'az-feat-icon'; ico.textContent = f[0];
    var txt = div();
    txt.innerHTML = '<div style="font-weight:700;font-size:.84rem;margin-bottom:2px">' + f[1] + '</div>' +
      '<div style="font-size:.7rem;color:rgba(240,244,255,.42);line-height:1.45">' + f[2] + '</div>';
    row.appendChild(ico); row.appendChild(txt);
    featSec.appendChild(row);
  });
  wrap.appendChild(featSec);

  // Steps
  var stepSec = div(null);
  stepSec.className = 'az-sec';
  var stepLbl = div(null); stepLbl.className = 'az-sec-lbl'; stepLbl.textContent = 'How it works';
  stepSec.appendChild(stepLbl);
  var stepsBox = div(null); stepsBox.className = 'az-steps';
  [
    ['1','Share your footage','Upload a file or paste a Google Drive / YouTube link','on'],
    ['2','Pay securely','One-off payment via Stripe — encrypted and instant','off'],
    ['3','Receive your report','Written analysis and 5 drills sent to your email','off'],
  ].forEach(function(s, i) {
    if (i > 0) { var ln = div(null); ln.className = 'az-line'; stepsBox.appendChild(ln); }
    var row = div(null); row.className = 'az-step';
    var dot = div(null); dot.className = 'az-dot ' + s[3]; dot.textContent = s[0];
    var txt = div();
    txt.innerHTML = '<div style="font-weight:700;font-size:.83rem">' + s[1] + '</div>' +
      '<div style="font-size:.68rem;color:rgba(240,244,255,.38);line-height:1.4">' + s[2] + '</div>';
    row.appendChild(dot); row.appendChild(txt);
    stepsBox.appendChild(row);
  });
  stepSec.appendChild(stepsBox);
  wrap.appendChild(stepSec);

  // ── Sample report preview (explainer before payment) ────────────────
  var previewSec = div(null);
  previewSec.className = 'az-sec';
  var previewLbl = div(null); previewLbl.className = 'az-sec-lbl'; previewLbl.textContent = 'What your report looks like';
  previewSec.appendChild(previewLbl);

  var sampleCard = div('background:linear-gradient(135deg,rgba(184,255,87,.05),rgba(94,223,255,.03));border:1px solid rgba(184,255,87,.15);border-radius:16px;padding:16px;margin-bottom:10px;');
  sampleCard.innerHTML =
    '<div style="font-size:.6rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#b8ff57;margin-bottom:10px;">📋 SAMPLE — Midfielder Report</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px;">' +
      '<div style="text-align:center;background:rgba(0,0,0,.2);border-radius:10px;padding:8px 4px;">' +
        '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.5rem;color:#b8ff57;line-height:1;">8.2</div>' +
        '<div style="font-size:.6rem;color:rgba(240,244,255,.35);margin-top:2px;">Technique</div>' +
      '</div>' +
      '<div style="text-align:center;background:rgba(0,0,0,.2);border-radius:10px;padding:8px 4px;">' +
        '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.5rem;color:#5edfff;line-height:1;">6.4</div>' +
        '<div style="font-size:.6rem;color:rgba(240,244,255,.35);margin-top:2px;">Positioning</div>' +
      '</div>' +
      '<div style="text-align:center;background:rgba(0,0,0,.2);border-radius:10px;padding:8px 4px;">' +
        '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.5rem;color:#ffb627;line-height:1;">7.8</div>' +
        '<div style="font-size:.6rem;color:rgba(240,244,255,.35);margin-top:2px;">Decision</div>' +
      '</div>' +
    '</div>' +
    '<div style="background:rgba(0,0,0,.2);border-radius:10px;padding:10px 12px;margin-bottom:8px;">' +
      '<div style="font-size:.6rem;font-weight:800;color:rgba(240,244,255,.4);text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px;">Coach Feedback</div>' +
      '<div style="font-size:.75rem;color:rgba(240,244,255,.6);line-height:1.55;font-style:italic;">"Your first touch when under pressure is your biggest development area. Your technique in open play is excellent — when you have time, you\'re very composed. But when pressed, you rush the touch and lose possession. The drill we\'ve assigned targets this specifically."</div>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:rgba(251,191,36,.06);border:1px solid rgba(251,191,36,.2);border-radius:8px;">' +
      '<div style="font-size:1rem;">⚽</div>' +
      '<div style="font-size:.72rem;color:#fbbf24;font-weight:700;">Drill 1 of 5: Rondo Under Pressure</div>' +
    '</div>';
  previewSec.appendChild(sampleCard);

  var trustBar = div('display:flex;gap:8px;margin-bottom:4px;');
  trustBar.innerHTML =
    '<div style="flex:1;padding:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;text-align:center;">' +
      '<div style="font-size:1.1rem;margin-bottom:3px;">🎓</div>' +
      '<div style="font-size:.65rem;color:rgba(240,244,255,.4);line-height:1.3;">UEFA/FA<br>Qualified</div>' +
    '</div>' +
    '<div style="flex:1;padding:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;text-align:center;">' +
      '<div style="font-size:1.1rem;margin-bottom:3px;">⏱️</div>' +
      '<div style="font-size:.65rem;color:rgba(240,244,255,.4);line-height:1.3;">48hr<br>Turnaround</div>' +
    '</div>' +
    '<div style="flex:1;padding:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:10px;text-align:center;">' +
      '<div style="font-size:1.1rem;margin-bottom:3px;">💰</div>' +
      '<div style="font-size:.65rem;color:rgba(240,244,255,.4);line-height:1.3;">Money-back<br>Guarantee</div>' +
    '</div>';
  previewSec.appendChild(trustBar);
  wrap.appendChild(previewSec);

  // Form section
  var formSec = div(null);
  formSec.className = 'az-sec';
  var formLbl = div(null); formLbl.className = 'az-sec-lbl'; formLbl.textContent = 'Your details and footage';
  formSec.appendChild(formLbl);

  // Upload zone
  var uploadZone = div(null);
  uploadZone.className = 'az-upload';
  uploadZone.setAttribute('tabindex','0');
  uploadZone.setAttribute('role','button');
  uploadZone.setAttribute('aria-label','Upload video file');
  uploadZone.innerHTML =
    '<div style="font-size:1.8rem;margin-bottom:8px">📁</div>' +
    '<div style="font-weight:700;font-size:.88rem;margin-bottom:3px">Tap to upload your video</div>' +
    '<div style="font-size:.7rem;color:rgba(240,244,255,.38)">MP4, MOV or AVI · 5-10 minutes recommended</div>' +
    '<div style="font-size:.62rem;color:rgba(240,244,255,.22);margin-top:6px">Or paste a link below</div>';
  formSec.appendChild(uploadZone);

  // Hidden file input
  var fileInput = document.createElement('input');
  fileInput.type = 'file'; fileInput.id = 'az-file-input'; fileInput.accept = 'video/*';
  fileInput.style.display = 'none';
  formSec.appendChild(fileInput);

  // File preview
  var preview = div(null);
  preview.className = 'az-preview';
  preview.id = 'az-preview';
  preview.innerHTML =
    '<span style="font-size:1.1rem;flex-shrink:0">🎬</span>' +
    '<div style="flex:1;min-width:0">' +
      '<div id="az-fname" style="font-size:.82rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>' +
      '<div id="az-fsize" style="font-size:.66rem;color:rgba(240,244,255,.4)"></div>' +
    '</div>' +
    '<button id="az-fremove" style="background:none;border:none;color:rgba(240,244,255,.35);cursor:pointer;font-size:.8rem;padding:4px">✕</button>';
  formSec.appendChild(preview);

  // Video link input
  var linkWrap = div('margin:11px 0 14px');
  var linkLbl = div(null); linkLbl.className = 'az-lbl'; linkLbl.textContent = 'Or paste a video link (Google Drive, YouTube, Hudl)';
  var linkInput = document.createElement('input');
  linkInput.type = 'url'; linkInput.id = 'az-link'; linkInput.className = 'az-inp';
  linkInput.placeholder = 'https://drive.google.com/...';
  linkWrap.appendChild(linkLbl); linkWrap.appendChild(linkInput);
  formSec.appendChild(linkWrap);

  // Name + age
  var row1 = div('display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px');
  row1.appendChild(inpBlock('az-name','Your name','text','Jack'));
  row1.appendChild(inpBlock('az-age','Age','number','14'));
  formSec.appendChild(row1);

  // Position + level
  var row2 = div('display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px');
  row2.appendChild(inpBlock('az-pos','Position','text','Midfielder'));
  row2.appendChild(inpBlock('az-level','Standard','text','Academy U14'));
  formSec.appendChild(row2);

  // Notes
  var notesWrap = div('margin-bottom:14px');
  var notesLbl = div(null); notesLbl.className = 'az-lbl'; notesLbl.textContent = 'Anything specific to focus on? (optional)';
  var notesTA = document.createElement('textarea');
  notesTA.id = 'az-notes'; notesTA.className = 'az-inp'; notesTA.rows = 3;
  notesTA.placeholder = 'e.g. My first touch under pressure, decision making in tight spaces...';
  notesTA.style.cssText += ';resize:none;line-height:1.5;min-height:78px';
  notesWrap.appendChild(notesLbl); notesWrap.appendChild(notesTA);
  formSec.appendChild(notesWrap);

  // Email
  var emailWrap = div('margin-bottom:18px');
  var emailLbl = div(null); emailLbl.className = 'az-lbl'; emailLbl.textContent = 'Your email — report will be sent here';
  var emailInp = document.createElement('input');
  emailInp.type = 'email'; emailInp.id = 'az-email'; emailInp.className = 'az-inp';
  emailInp.placeholder = 'you@email.com';
  emailWrap.appendChild(emailLbl); emailWrap.appendChild(emailInp);
  formSec.appendChild(emailWrap);

  // Price box
  var priceBox = div(null);
  priceBox.className = 'az-price';
  priceBox.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between">' +
      '<div>' +
        '<div style="font-weight:800;font-size:.92rem">Professional Player Analysis</div>' +
        '<div style="font-size:.7rem;color:rgba(240,244,255,.42);margin-top:2px">One-off · 48hr turnaround · UEFA/FA coach · Money-back guarantee</div>' +
      '</div>' +
      '<div style="text-align:right;flex-shrink:0;margin-left:12px">' +
        '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:2.2rem;color:#fbbf24;line-height:1">£149</div>' +
        '<div style="font-size:.58rem;color:rgba(240,244,255,.28)">inc. VAT</div>' +
      '</div>' +
    '</div>';
  formSec.appendChild(priceBox);

  // Pay button
  var payBtn = document.createElement('button');
  payBtn.id = 'az-pay';
  payBtn.className = 'az-pay';
  payBtn.textContent = '🔒 Get My Personalised Report — £149';
  formSec.appendChild(payBtn);

  // Fine print
  var fine = div('font-size:.62rem;color:rgba(240,244,255,.2);text-align:center;margin-top:10px;line-height:1.65');
  fine.innerHTML = 'Secure payment via Stripe · 256-bit SSL encryption<br>Not satisfied? Full refund, no questions asked.<br>' +
    '<a href="privacy.html" style="color:rgba(240,244,255,.3);font-size:.6rem;">Privacy Policy</a> · <a href="terms.html" style="color:rgba(240,244,255,.3);font-size:.6rem;">Terms</a>';
  formSec.appendChild(fine);

  wrap.appendChild(formSec);
  overlay.appendChild(wrap);

  // Wire events
  uploadZone.addEventListener('click', function() { fileInput.click(); });
  uploadZone.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });
  uploadZone.addEventListener('dragover', function(e) { e.preventDefault(); uploadZone.classList.add('drag'); });
  ['dragleave','dragend'].forEach(function(ev) {
    uploadZone.addEventListener(ev, function() { uploadZone.classList.remove('drag'); });
  });
  uploadZone.addEventListener('drop', function(e) {
    e.preventDefault(); uploadZone.classList.remove('drag');
    var f = e.dataTransfer && e.dataTransfer.files[0];
    if (f && (f.type.startsWith('video/') || /\.(mp4|mov|avi|mkv|webm)$/i.test(f.name))) {
      _azFile = f; showPreview(f, uploadZone, preview);
    } else if (f) {
      if (typeof showToast === 'function') showToast('Please drop a video file 🎬');
    }
  });
  fileInput.addEventListener('change', function() {
    if (fileInput.files && fileInput.files[0]) {
      _azFile = fileInput.files[0];
      showPreview(_azFile, uploadZone, preview);
    }
  });
  var removeBtn = preview.querySelector('#az-fremove');
  if (removeBtn) {
    removeBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      _azFile = null;
      uploadZone.classList.remove('got');
      preview.style.display = 'none';
      fileInput.value = '';
    });
  }
  overlay.querySelectorAll('.az-inp').forEach(function(inp) {
    inp.addEventListener('focus', function() { inp.style.borderColor = 'var(--lime)'; });
    inp.addEventListener('blur', function() { inp.style.borderColor = 'var(--b2)'; });
  });
  payBtn.addEventListener('click', function() { handlePay(overlay, payBtn); });
}

function inpBlock(id, label, type, placeholder) {
  var wrap = document.createElement('div');
  var lbl = div(null); lbl.className = 'az-lbl'; lbl.textContent = label;
  var inp = document.createElement('input');
  inp.type = type; inp.id = id; inp.className = 'az-inp'; inp.placeholder = placeholder;
  if (type === 'number') inp.min = '5'; inp.max = '99';
  wrap.appendChild(lbl); wrap.appendChild(inp);
  return wrap;
}

function showPreview(file, zone, previewEl) {
  zone.classList.add('got');
  previewEl.style.display = 'flex';
  var nameEl = previewEl.querySelector('#az-fname');
  var sizeEl = previewEl.querySelector('#az-fsize');
  if (nameEl) nameEl.textContent = file.name;
  if (sizeEl) sizeEl.textContent = (file.size / 1048576).toFixed(1) + ' MB';
}

// ── Payment handler ───────────────────────────────────────────
function handlePay(overlay, payBtn) {
  var g = function(id) { var e = overlay.querySelector('#' + id); return e ? e.value.trim() : ''; };
  var name  = g('az-name');
  var email = g('az-email');
  var pos   = g('az-pos');
  var level = g('az-level');
  var notes = g('az-notes');
  var link  = g('az-link');
  var age   = g('az-age');

  if (!name)                         { if (typeof showToast==='function') showToast('Enter your name ⚽'); return; }
  if (!email || !email.includes('@')){ if (typeof showToast==='function') showToast('Enter a valid email address 📧'); return; }
  if (!_azFile && !link)             { if (typeof showToast==='function') showToast('Upload a video or paste a link 🎬'); return; }

  // Save locally so we can restore it after Stripe redirect
  var sub = {
    name:name, age:age, position:pos, level:level,
    notes:notes, videoLink:link,
    fileName:_azFile ? _azFile.name : null,
    email:email, submittedAt:new Date().toISOString(),
  };
  try { localStorage.setItem('fb_az_sub', JSON.stringify(sub)); } catch(e) {}

  // Loading state on button
  payBtn.disabled = true;
  payBtn.innerHTML = '<span class="az-spinner"></span>Redirecting to Stripe...';
  payBtn.style.opacity = '0.8';

  setTimeout(function() { goToStripe(email, name, pos, notes, link, _azFile ? _azFile.name : ''); }, 700);
}

function goToStripe(email, name, pos, notes, videoLink, fileName) {
  if (!STRIPE_LINK || STRIPE_LINK.indexOf('YOUR_PAYMENT_LINK') !== -1) {
    showSetupGuide(document.getElementById('az-overlay'));
    return;
  }
  // Stripe Payment Links accept ?prefilled_email= and ?client_reference_id=
  var meta = ['Player:'+name, pos?'Pos:'+pos:'', notes?'Notes:'+notes.substring(0,60):'', videoLink?'Video:'+videoLink:'', fileName?'File:'+fileName:''].filter(Boolean).join('|');
  var url = STRIPE_LINK;
  var params = [];
  if (email) params.push('prefilled_email=' + encodeURIComponent(email));
  if (meta)  params.push('client_reference_id=' + encodeURIComponent(meta.substring(0,190)));
  if (params.length) url += (url.indexOf('?') !== -1 ? '&' : '?') + params.join('&');
  window.location.href = url;
}

// ── Setup guide ───────────────────────────────────────────────
function showSetupGuide(overlay) {
  if (!overlay) return;
  overlay.innerHTML = '';
  var wrap = div(null); wrap.className = 'az';

  var hdr = div(null); hdr.className = 'az-hdr';
  hdr.appendChild(closeBtn('az-overlay'));
  var ht = div(); ht.innerHTML = '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.1rem">⚙️ Stripe Setup</div>';
  hdr.appendChild(ht); wrap.appendChild(hdr);

  var body = div('padding:20px 16px');
  body.innerHTML =
    '<div style="background:#0a1a2d;border:2px solid rgba(184,255,87,.3);border-radius:16px;padding:20px;margin-bottom:16px">' +
      '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.3rem;color:var(--lime);margin-bottom:4px">Set Up Stripe in 5 Minutes</div>' +
      '<div style="font-size:.78rem;color:rgba(240,244,255,.5);margin-bottom:16px;line-height:1.6">Replace the placeholder in analysis.js with your real Stripe link to start taking payments.</div>' +
      setupLine('1','Create a Stripe account','Go to stripe.com and sign up free') +
      setupLine('2','Create a Payment Link','Dashboard → Payment Links → New<br>Price: <b style="color:#fbbf24">£149</b> · Name: <b style="color:#fff">PitchIQ Player Analysis</b>') +
      setupLine('3','Set redirect URL','Payment Link settings → After payment → Redirect<br><code style="background:rgba(255,255,255,.07);padding:2px 6px;border-radius:4px;font-size:.68rem">https://YOUR-DOMAIN/?analysis=success</code>') +
      setupLine('4','Update analysis.js','Open analysis.js, line 12:<br><code style="background:rgba(255,255,255,.07);padding:2px 6px;border-radius:4px;font-size:.68rem">var STRIPE_LINK = \'https://buy.stripe.com/XXXXX\'</code>') +
      setupLine('5','Done','Push to Netlify/GitHub and payments are live') +
      '<div style="margin-top:14px;padding:12px;background:rgba(251,191,36,.07);border:1px solid rgba(251,191,36,.2);border-radius:10px">' +
        '<div style="font-size:.72rem;color:#fbbf24;font-weight:700;margin-bottom:4px">💡 How the video reaches you</div>' +
        '<div style="font-size:.7rem;color:rgba(240,244,255,.45);line-height:1.55">Players paste a Google Drive or YouTube link in the form. That link appears in your Stripe dashboard under each payment. No backend server needed.</div>' +
      '</div>' +
    '</div>';

  var closeB = document.createElement('button');
  closeB.style.cssText = 'width:100%;padding:13px;border:1px solid rgba(255,255,255,.1);border-radius:12px;background:rgba(255,255,255,.06);color:rgba(240,244,255,.6);font-family:"DM Sans",sans-serif;font-weight:700;font-size:.88rem;cursor:pointer';
  closeB.textContent = '← Back';
  closeB.addEventListener('click', function() { var o = document.getElementById('az-overlay'); if(o) o.remove(); });
  body.appendChild(closeB);

  wrap.appendChild(body);
  overlay.appendChild(wrap);
}

function setupLine(num, title, body) {
  return '<div style="display:flex;gap:12px;margin-bottom:14px">' +
    '<div style="width:24px;height:24px;border-radius:50%;background:var(--lime);color:#000;font-size:.7rem;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px">' + num + '</div>' +
    '<div><div style="font-weight:700;font-size:.84rem;margin-bottom:3px">' + title + '</div><div style="font-size:.72rem;color:rgba(240,244,255,.45);line-height:1.55">' + body + '</div></div>' +
    '</div>';
}

// ── Success screen ────────────────────────────────────────────
function renderSuccess(overlay, sub) {
  overlay.innerHTML = '';
  var wrap = div(null); wrap.className = 'az';

  var hdr = div(null); hdr.className = 'az-hdr';
  hdr.appendChild(closeBtn('az-overlay'));
  var ht = div(); ht.innerHTML = '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:1.1rem">✅ Analysis Submitted</div>';
  hdr.appendChild(ht); wrap.appendChild(hdr);

  var body = div(null); body.className = 'az-success';
  body.innerHTML =
    '<div style="font-size:4rem;margin-bottom:14px;filter:drop-shadow(0 0 24px rgba(184,255,87,.4))">✅</div>' +
    '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:2rem;color:var(--lime);line-height:1;margin-bottom:8px">Payment Confirmed!</div>' +
    '<div style="font-size:.86rem;color:rgba(240,244,255,.5);line-height:1.7;margin-bottom:24px">' +
      'Your footage has been received. A UEFA/FA-qualified coach will review it and send your ' +
      '<strong style="color:#fff">personalised report within 48 hours</strong>.<br><br>' +
      'Check <strong style="color:#fbbf24">' + (sub.email || 'your email') + '</strong> for your report.' +
    '</div>' +
    '<div class="az-check-list">' +
      '<div style="font-size:.6rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--lime);margin-bottom:10px">Your report will include</div>' +
      checkRow('Honest technical assessment of your strengths and weaknesses') +
      checkRow('5 personalised drills targeting your specific development areas') +
      checkRow('Tactical and positional feedback based on your footage') +
      checkRow('Actionable advice on your development pathway') +
    '</div>' +
    (sub.name ? '<div style="background:var(--s1);border:1px solid var(--b1);border-radius:12px;padding:12px 14px;margin-bottom:20px;text-align:left">' +
      '<div style="font-size:.6rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:rgba(240,244,255,.28);margin-bottom:8px">Submitted for</div>' +
      sumRow('👤', sub.name + (sub.age ? ', age ' + sub.age : '')) +
      (sub.position ? sumRow('⚽', sub.position + (sub.level ? ' · ' + sub.level : '')) : '') +
      (sub.videoLink ? sumRow('🎬', 'Video link provided') : '') +
      (sub.fileName  ? sumRow('📁', sub.fileName) : '') +
    '</div>' : '');

  var backBtn = document.createElement('button');
  backBtn.style.cssText = 'padding:13px 28px;border:none;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);color:#f0f4ff;font-family:"DM Sans",sans-serif;font-weight:700;font-size:.9rem;cursor:pointer';
  backBtn.textContent = '← Back to PitchIQ';
  backBtn.addEventListener('click', function() { var o = document.getElementById('az-overlay'); if(o) o.remove(); });
  body.appendChild(backBtn);

  wrap.appendChild(body);
  overlay.appendChild(wrap);
}

function checkRow(text) {
  return '<div class="az-check-item"><span style="color:var(--lime);flex-shrink:0">✓</span><span>' + text + '</span></div>';
}
function sumRow(icon, text) {
  return '<div style="display:flex;align-items:center;gap:8px;font-size:.78rem;color:rgba(240,244,255,.6);margin-bottom:5px"><span>' + icon + '</span><span>' + text + '</span></div>';
}
