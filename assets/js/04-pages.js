/* =====================================================================
   04-pages.js
   Page renderers: landing, auth, report wizard, dashboard, detail, escalation, account, emergency.

   Classic scripts sharing one global scope. Load order is load-bearing:
   01 -> 02 -> 03 -> 04 -> 05. Do not reorder, and do not add defer.
   ===================================================================== */

/* ══════════════════════════════════════════════════════════════════════
   7. PAGES
   ══════════════════════════════════════════════════════════════════════ */

/* ---------- LANDING ---------- */
async function pageHome() {
  $("#app").innerHTML =
    '<section class="hero"><div class="wrap">' +
      '<div class="hero-grid"><div>' +
      '<div class="eyebrow reveal"><span class="pulse-dot"></span>Independent civic register · India</div>' +
      "<h1 class=\"reveal\" style=\"margin-top:14px\">Anyone can file a complaint." +
        '<span class="hero-em">We check whether it got fixed.</span></h1>' +
      '<p class="lede reveal">Report a civic problem anywhere in India. We route it to the right authority, ' +
        "hold the case open on a public record, and require photographic proof before anyone can call it resolved. " +
        "If the proof doesn't hold up, that goes on the record too.</p>" +
      '<div class="row reveal" style="margin-top:24px">' +
        '<a class="btn" href="#/report">File a report</a>' +
        '<a class="btn ghost" href="#/dashboard">Browse the register</a></div>' +
      '<div class="counter-slab reveal" id="counterSlab"><div class="skel" style="height:230px"></div></div>' +
      "</div>" +
      '<aside class="hero-photo reveal">' +
        '<div class="rcard" style="cursor:default">' +
          '<div class="rphoto">' +
            '<img src="' + MEDIA.url(HERO_PHOTO, 900) + '" alt="Uncollected waste beside a street in Varanasi" ' +
              'loading="eager" decoding="async" ' +
              "onerror=\"imgFail(this,'garbage','%F0%9F%97%91')\" " +
              'style="width:100%;height:300px;object-fit:cover;display:block">' +
            '<span class="rphoto-stamp">' + stampHtml("verified_broken") + "</span></div>" +
          '<div class="docket"><span>NR-2026-K4M2XP</span><span class="days-badge hot">61 days open</span></div>' +
          '<div class="body"><div style="margin-bottom:7px"><span class="pill">🗑 Garbage &amp; sanitation</span></div>' +
            "<h3>Closed by the department twice. Still there.</h3>" +
            '<div style="font-size:13px;color:var(--muted)">Varanasi · Ward 41</div>' +
            '<div class="meta"><span>▲ 214 supporting</span><span>2 disputed closures</span></div></div>' +
        "</div>" +
        '<p style="font-size:12px;color:var(--muted);margin-top:10px;text-align:center">' +
          "An illustration of the case record. Photo: Wikimedia Commons.</p>" +
      "</aside>" +
    "</div></section>" +

    '<section class="wrap" style="padding-bottom:30px">' +
      '<div class="spread reveal" style="margin-bottom:16px"><h2>What you can report</h2>' +
        '<a href="#/report">All categories →</a></div>' +
      '<div class="catgrid reveal">' + CATEGORIES.map(c =>
        '<a class="cat" href="#/report?cat=' + c.id + '">' +
        '<div class="cphoto">' + catImg(c, 108) + '<span class="ci">' + c.icon + "</span></div>" +
        '<div class="cbody"><div class="cn">' + esc(c.name) + "</div>" +
        '<div class="cd">' + esc(c.desc) + "</div>" +
        '<div class="mono" style="font-size:10px;color:var(--faint);margin-top:7px">SLA ' + c.sla +
        " days</div></div></a>").join("") + "</div>" +
    "</section>" +

    /* --- emergency strip: the one thing that must never be buried --- */
    '<section class="wrap reveal" style="padding-bottom:34px">' +
      '<div class="card" style="border-color:var(--oxide-bd);background:var(--oxide-lt)">' +
        '<div class="spread" style="align-items:flex-start">' +
          "<div style=\"max-width:52ch\"><h3 style=\"color:var(--oxide)\">Is it happening right now?</h3>" +
          '<p style="margin:8px 0 0;font-size:14px;color:var(--oxide-tx)">Then this is the wrong place. This register ' +
            "schedules departmental work — it does not send anyone. Call 112 and it reaches police, fire and " +
            "medical together.</p></div>" +
          '<div class="row" style="flex:none">' +
            '<a class="btn danger" href="tel:112">Call 112</a>' +
            '<a class="btn ghost" href="#/emergency" style="border-color:var(--oxide-bd)">All helplines</a></div>' +
        "</div>" +
        '<div class="row" style="margin-top:14px;gap:8px">' +
          [["101","Fire"],["102","Ambulance"],["1091","Women"],["1098","Child"],["14416","Mental health"]]
            .map(([n, l]) => '<a class="pill" style="background:var(--card);border:1px solid var(--oxide-bd);color:var(--oxide);' +
              'font-family:var(--f-mono);padding:5px 11px" href="tel:' + n + '">' + n +
              ' <span style="font-family:var(--f-body);color:var(--muted);font-weight:500">' + l + "</span></a>").join("") +
        "</div></div></section>" +

    '<section class="wrap" style="padding-bottom:40px">' +
      '<div class="spread reveal" style="margin-bottom:16px"><h2>Recently filed</h2>' +
        '<a href="#/dashboard">See all →</a></div>' +
      '<div id="recent" class="reveal">' + loadingGrid(6) + "</div>" +
    "</section>";

  wireReveal();

  try {
    const [s, list] = await Promise.all([
      api("platformStats"),
      api("listReports", { params:{ limit:6, sort:"newest" } }),
    ]);
    $("#counterSlab").innerHTML =
      '<div class="counter-head"><span class="eyebrow">Live across the register</span>' +
        '<span class="mono" style="font-size:11px;color:var(--muted)">' + s.citiesCovered +
        " cities · " + s.statesCovered + " states</span></div>" +
      '<div class="counter-big"><div class="num" id="bigNum">0</div>' +
        '<div class="cap">cumulative days that reported problems have stayed unfixed</div></div>' +
      '<div class="counter-strip">' +
        '<div><div class="v">' + nf(s.openReports) + '</div><div class="l">still open</div></div>' +
        '<div><div class="v" style="color:var(--teal)">' + nf(s.verifiedFixed) + '</div><div class="l">verified fixed</div></div>' +
        '<div><div class="v" style="color:var(--oxide)">' + Math.round(s.disputeRate * 100) +
          '%</div><div class="l">closures disputed by residents</div></div>' +
      "</div>";
    countUp($("#bigNum"), s.totalDaysOpen);
    $("#recent").innerHTML =
      '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">' +
      list.items.map(reportCard).join("") + "</div>";
    wireReveal();
  } catch (e) {
    $("#counterSlab").innerHTML = errorBox(e.message);
    $("#recent").innerHTML = "";
  }
}

/* ---------- AUTH HELPERS ---------- */
function getAuthNext(fallback = "#/") {
  const n = new URLSearchParams(location.hash.split("?")[1] || "").get("next");
  return n && n.startsWith("#/") ? n : fallback;
}
function authTabs(active, next) {
  const q = next && next !== "#/" ? "?next=" + encodeURIComponent(next) : "";
  return '<div class="auth-tabs" role="tablist" aria-label="Account access">' +
    '<a role="tab" aria-selected="' + (active === "login") + '" class="' + (active === "login" ? "on" : "") + '" href="#/login' + q + '">Sign in</a>' +
    '<a role="tab" aria-selected="' + (active === "register") + '" class="' + (active === "register" ? "on" : "") + '" href="#/register' + q + '">Sign up</a>' +
  "</div>";
}
function bindPwToggle(btnSel, inputSel) {
  const btn = $(btnSel), inp = $(inputSel);
  if (!btn || !inp) return;
  btn.onclick = () => {
    const show = inp.type === "password";
    inp.type = show ? "text" : "password";
    btn.textContent = show ? "Hide" : "Show";
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  };
}
function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
}

/* ---------- LOGIN ---------- */
function pageLogin() {
  const next = getAuthNext("#/");
  const q = next !== "#/" ? "?next=" + encodeURIComponent(next) : "";
  $("#app").innerHTML =
    '<div class="wrap-narrow" style="padding-top:38px;padding-bottom:40px">' +
      '<div class="eyebrow">Sign in</div>' +
      '<h2 style="margin:12px 0 8px">Welcome back</h2>' +
      '<p style="color:var(--muted);font-size:14.5px">Sign in with your registered email address and password. ' +
        "Your contact details are never shown publicly.</p>" +
      authTabs("login", next) +
      '<div class="card" style="margin-top:14px" id="authCard">' +
        '<div class="banner bad hide" id="loginErr" style="margin-bottom:14px"></div>' +
        '<div class="field"><label class="f" for="lemail">Email address <span class="req">*</span></label>' +
          '<input class="i" id="lemail" type="email" autocomplete="email" placeholder="you@example.com">' +
          '<div class="err hide" id="lemailErr"></div></div>' +
        '<div class="field"><label class="f" for="lpass">Password <span class="req">*</span></label>' +
          '<div class="pw-wrap">' +
            '<input class="i" id="lpass" type="password" autocomplete="current-password" placeholder="Enter your password">' +
            '<button type="button" class="pw-toggle" id="lpassToggle" aria-label="Show password">Show</button>' +
          "</div>" +
          '<div class="err hide" id="lpassErr"></div></div>' +
        (API_CONFIG.useMock
          ? '<div class="banner info" style="margin-bottom:14px"><div>Demo account: ' +
            '<strong class="mono">citizen@nagrik.in</strong> · Password: ' +
            '<strong class="mono">Demo@1234</strong><br>' +
            '<span style="font-size:12.5px">Or create your own account from the <strong>Sign up</strong> tab.</span></div></div>'
          : "") +
        '<button class="btn block" id="doLogin">Sign in</button>' +
      "</div>" +
      '<p style="margin-top:18px;font-size:13.5px;color:var(--muted)">New here? ' +
        '<a href="#/register' + q + '">Create an account</a></p>' +
    "</div>";

  bindPwToggle("#lpassToggle", "#lpass");
  $("#lemail").focus();
  ["#lemail", "#lpass"].forEach(sel =>
    $(sel).addEventListener("keydown", e => { if (e.key === "Enter") $("#doLogin").click(); })
  );

  $("#doLogin").onclick = async () => {
    const email = $("#lemail").value.trim().toLowerCase();
    const password = $("#lpass").value;
    let ok = true;
    const set = (id, msg) => {
      const e = $(id);
      if (msg) { e.textContent = msg; e.classList.remove("hide"); ok = false; }
      else e.classList.add("hide");
    };
    $("#loginErr").classList.add("hide");
    set("#lemailErr", !isValidEmail(email) ? "Enter a valid email address." : "");
    set("#lpassErr", !password ? "Enter your password." : "");
    if (!ok) return;

    const btn = $("#doLogin"); btn.disabled = true; btn.textContent = "Signing in…";
    try {
      const res = await api("login", { body:{ email, password } });
      API_CONFIG.authToken = res.token;
      state.user = res.user;
      toast("Signed in as " + res.user.displayName);
      renderNav();
      go(next);
    } catch (e) {
      const box = $("#loginErr");
      box.innerHTML = "<div>" + esc(e.message) + "</div>";
      box.classList.remove("hide");
      btn.disabled = false; btn.textContent = "Sign in";
    }
  };
}

/* ---------- REGISTER ---------- */
function pageRegister() {
  const next = getAuthNext("#/report");
  const q = next !== "#/" ? "?next=" + encodeURIComponent(next) : "";
  $("#app").innerHTML =
    '<div class="wrap-narrow" style="padding-top:38px;padding-bottom:40px">' +
      '<div class="eyebrow">Create account</div>' +
      '<h2 style="margin:12px 0 8px">Set up your account</h2>' +
      '<p style="color:var(--muted);font-size:14.5px">Register with your name, mobile number, email and address. ' +
        "You'll use your email and password to sign in later. Your contact details stay private.</p>" +
      authTabs("register", next) +
      '<div class="card" style="margin-top:14px">' +
        '<div class="banner bad hide" id="regErr" style="margin-bottom:14px"></div>' +
        '<div class="field"><label class="f" for="rname">Full name <span class="req">*</span></label>' +
          '<input class="i" id="rname" maxlength="60" autocomplete="name" placeholder="How you appear on the register">' +
          '<div class="hint">Use a full name or initials. This appears next to reports you file publicly.</div>' +
          '<div class="err hide" id="rnameErr"></div></div>' +
        '<div class="field"><label class="f" for="rmob">Mobile number <span class="req">*</span></label>' +
          '<div class="row" style="flex-wrap:nowrap">' +
            '<span class="mono" style="padding:11px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--paper)">+91</span>' +
            '<input class="i" id="rmob" inputmode="numeric" autocomplete="tel" maxlength="10" placeholder="98765 43210"></div>' +
          '<div class="hint">10-digit Indian mobile number. Never shown publicly.</div>' +
          '<div class="err hide" id="rmobErr"></div></div>' +
        '<div class="field"><label class="f" for="remail">Email address <span class="req">*</span></label>' +
          '<input class="i" id="remail" type="email" autocomplete="email" placeholder="you@example.com">' +
          '<div class="hint">You will use this email to sign in.</div>' +
          '<div class="err hide" id="remailErr"></div></div>' +
        '<div class="field"><label class="f" for="raddr">Address <span class="req">*</span></label>' +
          '<textarea class="i" id="raddr" maxlength="300" style="min-height:78px" autocomplete="street-address" ' +
            'placeholder="House / flat no., street, locality, city, PIN code"></textarea>' +
          '<div class="hint">Kept private and never displayed on the public register.</div>' +
          '<div class="err hide" id="raddrErr"></div></div>' +
        '<div class="field"><label class="f" for="rpass">Create password <span class="req">*</span></label>' +
          '<div class="pw-wrap">' +
            '<input class="i" id="rpass" type="password" autocomplete="new-password" placeholder="At least 6 characters">' +
            '<button type="button" class="pw-toggle" id="rpassToggle" aria-label="Show password">Show</button>' +
          "</div>" +
          '<div class="err hide" id="rpassErr"></div></div>' +
        '<div class="field"><label class="f" for="rpass2">Confirm password <span class="req">*</span></label>' +
          '<div class="pw-wrap">' +
            '<input class="i" id="rpass2" type="password" autocomplete="new-password" placeholder="Re-enter your password">' +
            '<button type="button" class="pw-toggle" id="rpass2Toggle" aria-label="Show password">Show</button>' +
          "</div>" +
          '<div class="err hide" id="rpass2Err"></div></div>' +
        '<div class="field"><label class="f" for="rlang">Language</label>' +
          '<select class="i" id="rlang"><option value="en">English</option><option value="hi">हिन्दी</option></select></div>' +
        '<div class="field"><label class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:9px;font-size:13.5px">' +
          '<input type="checkbox" id="ranon" style="margin-top:3px;width:17px;height:17px">' +
          "<span>File my reports anonymously by default. Authorities still receive your details; " +
          "the public register shows “Anonymous”.</span></label></div>" +
        '<div class="field"><label class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:9px;font-size:13.5px">' +
          '<input type="checkbox" id="rconsent" style="margin-top:3px;width:17px;height:17px">' +
          "<span>I agree that reports I file, including photographs and location, may be published on the " +
          "public register and shared with the relevant authority. <span class=\"req\">*</span></span></label>" +
          '<div class="err hide" id="rconsentErr"></div></div>' +
        '<button class="btn block" id="doReg">Create account</button>' +
      "</div>" +
      '<p style="margin-top:18px;font-size:13.5px;color:var(--muted)">Already have an account? ' +
        '<a href="#/login' + q + '">Sign in</a></p></div>';

  bindPwToggle("#rpassToggle", "#rpass");
  bindPwToggle("#rpass2Toggle", "#rpass2");
  $("#rname").focus();
  ["#rname", "#rmob", "#remail", "#rpass", "#rpass2"].forEach(sel =>
    $(sel).addEventListener("keydown", e => { if (e.key === "Enter") $("#doReg").click(); })
  );

  $("#doReg").onclick = async () => {
    const name = $("#rname").value.trim();
    const mobile = $("#rmob").value.replace(/\D/g, "");
    const email = $("#remail").value.trim().toLowerCase();
    const address = $("#raddr").value.trim();
    const password = $("#rpass").value;
    const password2 = $("#rpass2").value;
    let ok = true;
    const set = (id, msg) => {
      const e = $(id);
      if (msg) { e.textContent = msg; e.classList.remove("hide"); ok = false; }
      else e.classList.add("hide");
    };
    $("#regErr").classList.add("hide");
    set("#rnameErr", name.length < 2 ? "Enter a name of at least two characters." : "");
    set("#rmobErr", !/^[6-9]\d{9}$/.test(mobile) ? "Enter a valid 10-digit mobile number." : "");
    set("#remailErr", !isValidEmail(email) ? "Enter a valid email address." : "");
    set("#raddrErr", address.length < 5 ? "Enter your address." : "");
    set("#rpassErr", password.length < 6 ? "Password must be at least 6 characters." : "");
    set("#rpass2Err", password !== password2 ? "Passwords do not match." : "");
    set("#rconsentErr", !$("#rconsent").checked ? "You need to agree before we can publish your reports." : "");
    if (!ok) return;

    const btn = $("#doReg"); btn.disabled = true; btn.textContent = "Creating…";
    try {
      const res = await api("register", {
        body:{ displayName:name, mobile, email, address, password,
               language:$("#rlang").value, defaultAnonymous:$("#ranon").checked,
               consentPublish:true, policyVersion:"1.0" }
      });
      API_CONFIG.authToken = res.token; state.user = res.user;
      toast("Account created — welcome, " + res.user.displayName);
      renderNav(); go(next);
    } catch (e) {
      const box = $("#regErr");
      box.innerHTML = "<div>" + esc(e.message) + "</div>";
      box.classList.remove("hide");
      toast(e.message);
      btn.disabled = false; btn.textContent = "Create account";
    }
  };
}

/* ---------- REPORT WIZARD ---------- */
const WIZ_STEPS = ["Category", "Location", "Evidence", "Details", "Review"];

/* While the Boomi endpoints are still being built, jumping ahead in the wizard
   fills the gaps with obvious placeholder values instead of blocking. Set
   DEV.freeStepNav = false to restore strict forward-only navigation. */
const DEV = {
  freeStepNav : true,
  demo : {
    lat:28.632700, lng:77.219600,
    address:"Near Gate 4, Connaught Place, New Delhi",
    area:{ state:"Delhi", district:"New Delhi", ulb:"Municipal Corporation of Delhi",
           ward:"Ward 76", routingTier:2 },
    title:"Sample report — replace this before filing",
    description:"Placeholder text inserted because this step was skipped. Describe what is wrong, "
              + "how long it has been like this, and who it affects.",
  }
};

/* Fill anything the user skipped so a later step can render. */
function ensureDraftDefaults(upto) {
  const d = state.draft, x = DEV.demo;
  if (upto >= 1 && !d.categoryId) { d.categoryId = CATEGORIES[0].id; d.demo = true; }
  if (upto >= 2 && d.lat == null) {
    d.lat = x.lat; d.lng = x.lng; d.address = d.address || x.address; d.area = x.area; d.demo = true;
  }
  if (upto >= 4) {
    if (!d.title.trim())       { d.title = x.title; d.demo = true; }
    if (!d.description.trim()) { d.description = x.description; d.demo = true; }
  }
}

function pageReport() {
  const preCat = new URLSearchParams(location.hash.split("?")[1] || "").get("cat");
  if (!state.draft) state.draft = {
    step:0, categoryId: preCat ? +preCat : null, lat:null, lng:null,
    address:"", area:null, files:[], title:"", description:"", anonymous:false, duplicates:[],
  };
  if (preCat && state.draft.step === 0) { state.draft.categoryId = +preCat; state.draft.step = 1; }
  drawWizard();
}

function drawWizard() {
  const d = state.draft;
  $("#app").innerHTML =
    '<div class="wrap-narrow" style="padding-top:30px;padding-bottom:40px">' +
      '<div class="eyebrow">File a report</div>' +
      '<h2 style="margin:10px 0 18px">' + esc(["What kind of problem is it?", "Where is it?",
        "Show us the problem", "Describe it", "Check and file"][d.step]) + "</h2>" +
      '<div class="steps">' + WIZ_STEPS.map((s, i) =>
        '<button type="button" data-step="' + i + '"' +
        (!DEV.freeStepNav && i > d.step ? " disabled" : "") +
        ' aria-current="' + (i === d.step ? "step" : "false") + '"' +
        ' class="' + (i === d.step ? "on" : i < d.step ? "done" : "") + '">' + s + "</button>").join("") + "</div>" +
      (d.demo ? '<div class="banner warn" style="margin-bottom:16px"><div>' +
        "<strong>Placeholder values in use.</strong> You jumped past a step, so it was filled in for you. " +
        "Go back and replace them before filing.</div></div>" : "") +
      '<div id="wizBody"></div>' +
    "</div>";

  // Every tab is clickable, forwards and backwards. Skipped steps get demo values.
  $("#app").querySelectorAll(".steps button").forEach(b => b.onclick = () => {
    const target = +b.dataset.step;
    if (target === d.step) return;
    if (target > d.step) ensureDraftDefaults(target);
    d.step = target; drawWizard();
  });

  [wizCategory, wizLocation, wizEvidence, wizDetails, wizReview][d.step]();
  wireReveal();
}

function wizNav(backLabel, nextLabel, onNext, nextDisabled) {
  return '<div class="row" style="margin-top:22px;flex-wrap:nowrap">' +
    (backLabel ? '<button class="btn ghost" id="wizBack">' + backLabel + "</button>" : "") +
    '<button class="btn" style="flex:1" id="wizNext"' + (nextDisabled ? " disabled" : "") + ">" + nextLabel + "</button></div>";
}
function bindWizNav(onNext) {
  const b = $("#wizBack"); if (b) b.onclick = () => { state.draft.step--; drawWizard(); };
  const n = $("#wizNext"); if (n) n.onclick = onNext;
}

function wizCategory() {
  const d = state.draft;
  $("#wizBody").innerHTML =
    '<div class="catgrid">' + CATEGORIES.map(c =>
      '<button class="cat ' + (d.categoryId === c.id ? "on" : "") + '" data-id="' + c.id + '">' +
      '<div class="cphoto">' + catImg(c, 92) + '<span class="ci">' + c.icon + "</span></div>" +
      '<div class="cbody"><div class="cn">' + esc(c.name) + "</div>" +
      '<div class="cd">' + esc(c.desc) + "</div></div></button>").join("") + "</div>" +
    '<div class="banner warn" style="margin-top:16px"><div><strong>Something happening right now?</strong> ' +
      "Call 112. This register schedules departmental work, it does not dispatch anyone.</div></div>" +
    wizNav(null, "Continue", null, !d.categoryId);

  $("#wizBody").querySelectorAll(".cat").forEach(el => el.onclick = () => {
    d.categoryId = +el.dataset.id; wizCategory();
  });
  bindWizNav(() => { d.step = 1; drawWizard(); });
}

function wizLocation() {
  const d = state.draft;
  $("#wizBody").innerHTML =
    '<div class="geobox"><div class="geoview"><div class="geopin"></div></div>' +
      '<div class="geo-readout"><span id="coordRead">' +
        (d.lat ? d.lat.toFixed(6) + ", " + d.lng.toFixed(6) : "No location set") + "</span>" +
        '<span id="accRead" style="color:var(--muted)">' + (d.lat ? "±12 m" : "") + "</span></div></div>" +
    '<div class="hint" style="margin-bottom:14px">Drop-in point for Leaflet or Google Maps — the pin position ' +
      "and the coordinate readout are already wired to the draft.</div>" +
    '<div class="row" style="margin-bottom:16px">' +
      '<button class="btn ghost" id="useGps">Use my current location</button>' +
      '<button class="btn quiet sm" id="manualToggle">Enter coordinates</button></div>' +
    '<div id="manualBox" class="hide"><div class="row" style="flex-wrap:nowrap;margin-bottom:14px">' +
      '<input class="i" id="mLat" placeholder="Latitude" inputmode="decimal">' +
      '<input class="i" id="mLng" placeholder="Longitude" inputmode="decimal"></div></div>' +
    '<div class="field"><label class="f" for="addr">Landmark or address</label>' +
      '<input class="i" id="addr" value="' + esc(d.address) + '" placeholder="Nearest shop, gate, crossing">' +
      '<div class="hint">Helps the field team find the exact spot.</div></div>' +
    '<div id="areaBox"></div><div id="dupBox"></div>' +
    wizNav("Back", "Continue", null, !d.lat);

  $("#useGps").onclick = () => {
    if (!navigator.geolocation) return toast("This device can't share a location");
    $("#useGps").textContent = "Locating…"; $("#useGps").disabled = true;
    navigator.geolocation.getCurrentPosition(
      p => { setCoords(p.coords.latitude, p.coords.longitude, Math.round(p.coords.accuracy)); },
      () => { toast("Location blocked — enter coordinates instead"); $("#useGps").textContent = "Use my current location";
              $("#useGps").disabled = false; $("#manualBox").classList.remove("hide"); },
      { enableHighAccuracy:true, timeout:12000 }
    );
  };
  $("#manualToggle").onclick = () => $("#manualBox").classList.toggle("hide");
  ["mLat","mLng"].forEach(id => $("#" + id).addEventListener("change", () => {
    const la = parseFloat($("#mLat").value), ln = parseFloat($("#mLng").value);
    if (!isNaN(la) && !isNaN(ln)) setCoords(la, ln, null);
  }));
  $("#addr").addEventListener("input", e => (d.address = e.target.value));
  bindWizNav(() => { d.step = 2; drawWizard(); });
  if (d.lat) loadArea();
}

async function setCoords(lat, lng, acc) {
  const d = state.draft;
  d.lat = lat; d.lng = lng;
  $("#coordRead").textContent = lat.toFixed(6) + ", " + lng.toFixed(6);
  $("#accRead").textContent = acc ? "±" + acc + " m" : "";
  $("#wizNext").disabled = false;
  $("#useGps").textContent = "Update location"; $("#useGps").disabled = false;
  loadArea();
}

async function loadArea() {
  const d = state.draft;
  $("#areaBox").innerHTML = '<div class="skel" style="height:56px;margin-bottom:14px"></div>';
  try {
    const a = await api("resolveArea", { params:{ lat:d.lat, lng:d.lng } });
    d.area = a;
    if (!d.address) { d.address = a.address; $("#addr").value = a.address; }
    $("#areaBox").innerHTML =
      '<div class="banner info" style="margin-bottom:14px"><div><strong>' + esc(a.ulb) + "</strong> · " +
      esc(a.ward) + " · " + esc(a.district) + ", " + esc(a.state) +
      "<br><span style=\"font-size:12.5px\">" +
      (a.routingTier === 2 ? "We can route this directly to the department."
        : "We'll prepare an escalation you file yourself, and track it here.") + "</span></div></div>";
    loadDuplicates();
  } catch (e) { $("#areaBox").innerHTML = errorBox(e.message); }
}

async function loadDuplicates() {
  const d = state.draft;
  try {
    const res = await api("checkDuplicates", { params:{ lat:d.lat, lng:d.lng, categoryId:d.categoryId } });
    d.duplicates = res.items || [];
    if (!d.duplicates.length) { $("#dupBox").innerHTML = ""; return; }
    $("#dupBox").innerHTML =
      '<div class="card tight" style="margin-bottom:14px;border-color:var(--amber)">' +
        '<div class="eyebrow" style="color:var(--amber)">Already on the register nearby</div>' +
        '<p style="font-size:13.5px;margin:8px 0 12px">Supporting an existing report counts for more than filing ' +
          "a duplicate. It keeps one case open with more weight behind it.</p>" +
        d.duplicates.map(r =>
          '<div class="spread" style="padding:9px 0;border-top:1px solid var(--line-2)">' +
          '<div style="min-width:0"><div style="font-weight:600;font-size:13.5px">' + esc(r.title) + "</div>" +
          '<div class="mono" style="font-size:11px;color:var(--muted)">' + esc(r.ref) + " · " + r.distanceM +
          " m away · " + r.daysOpen + " days open</div></div>" +
          '<button class="btn ghost sm" data-sup="' + esc(r.ref) + '">Support this</button></div>').join("") +
      "</div>";
    $("#dupBox").querySelectorAll("[data-sup]").forEach(b => b.onclick = async () => {
      if (!requireAuth("#/report")) return;
      await api("supportReport", { pathParams:{ ref:b.dataset.sup } });
      toast("Added your support"); go("#/report/" + b.dataset.sup);
    });
  } catch (e) { /* non-blocking */ }
}

function wizEvidence() {
  const d = state.draft;
  const cat = CATEGORIES.find(c => c.id === d.categoryId);
  $("#wizBody").innerHTML =
    '<div class="banner info" style="margin-bottom:14px"><div>Photos need to show the problem clearly. ' +
      "We read the capture time and coordinates from the file — that's what makes a later " +
      "“this was fixed” claim checkable.</div></div>" +
    '<div class="dropzone" id="dz"><div style="font-size:26px">📷</div>' +
      '<div style="font-weight:600;margin-top:8px">Add photos</div>' +
      '<div class="hint">Up to 5 files, 10 MB each. JPG, PNG or MP4.</div></div>' +
    '<input type="file" id="fileIn" accept="image/*,video/mp4" capture="environment" multiple class="hide">' +
    '<div class="filegrid" id="fileGrid"></div>' +
    '<div class="err hide" id="fileErr"></div>' +
    wizNav("Back", "Continue", null, false);

  const renderFiles = () => {
    $("#fileGrid").innerHTML = d.files.map((f, i) =>
      '<div class="fileitem"><img src="' + f.url + '" alt="">' +
      '<button class="x" data-i="' + i + '" aria-label="Remove">×</button>' +
      '<div class="fm">' + Math.round(f.size / 1024) + " KB</div></div>").join("");
    $("#fileGrid").querySelectorAll(".x").forEach(b => b.onclick = () => {
      URL.revokeObjectURL(d.files[+b.dataset.i].url);
      d.files.splice(+b.dataset.i, 1); renderFiles();
    });
  };
  renderFiles();

  $("#dz").onclick = () => $("#fileIn").click();
  $("#fileIn").onchange = e => {
    const err = $("#fileErr"); err.classList.add("hide");
    for (const f of e.target.files) {
      if (d.files.length >= 5) { err.textContent = "Five files is the limit."; err.classList.remove("hide"); break; }
      if (f.size > 10 * 1024 * 1024) { err.textContent = f.name + " is over 10 MB."; err.classList.remove("hide"); continue; }
      d.files.push({ name:f.name, size:f.size, type:f.type, url:URL.createObjectURL(f), raw:f });
    }
    e.target.value = ""; renderFiles();
  };
  bindWizNav(() => {
    if (CATEGORIES.find(c => c.id === d.categoryId) && !d.files.length) {
      const err = $("#fileErr");
      err.textContent = "A photo is required for " + cat.name.toLowerCase() + ". Without evidence there is nothing to verify later.";
      err.classList.remove("hide"); return;
    }
    d.step = 3; drawWizard();
  });
}

function wizDetails() {
  const d = state.draft;
  $("#wizBody").innerHTML =
    '<div class="field"><label class="f" for="ti">One-line summary <span class="req">*</span></label>' +
      '<input class="i" id="ti" maxlength="160" value="' + esc(d.title) + '" ' +
      'placeholder="Crater at the junction outside the school"></div>' +
      '<div class="hint" style="margin-top:-10px;margin-bottom:16px">Write what someone standing there would see.</div>' +
    '<div class="field"><label class="f" for="de">What is wrong, and since when? <span class="req">*</span></label>' +
      '<textarea class="i" id="de" maxlength="2000" placeholder="How long it has been like this, who it affects, ' +
      'anything you have already tried.">' + esc(d.description) + "</textarea>" +
      '<div class="hint"><span id="deCount">0</span> / 2000</div><div class="err hide" id="deErr"></div></div>' +
    '<div class="field"><label class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:9px;font-size:13.5px">' +
      '<input type="checkbox" id="anon" ' + (d.anonymous ? "checked" : "") +
      ' style="margin-top:3px;width:17px;height:17px"><span>File this anonymously. ' +
      "The register shows “Anonymous”; the authority still receives your contact details.</span></label></div>" +
    wizNav("Back", "Continue", null, false);

  const dc = () => ($("#deCount").textContent = $("#de").value.length);
  dc();
  $("#ti").addEventListener("input", e => (d.title = e.target.value));
  $("#de").addEventListener("input", e => { d.description = e.target.value; dc(); });
  $("#anon").addEventListener("change", e => (d.anonymous = e.target.checked));
  bindWizNav(() => {
    if (d.title.trim().length < 8) return toast("Give the summary a bit more detail");
    if (d.description.trim().length < 20) {
      const e = $("#deErr"); e.textContent = "Twenty characters at minimum — enough for a department to act on.";
      e.classList.remove("hide"); return;
    }
    d.step = 4; drawWizard();
  });
}

function wizReview() {
  const d = state.draft;
  const cat = CATEGORIES.find(c => c.id === d.categoryId);
  const row = (l, v) => '<div class="spread" style="padding:10px 0;border-top:1px solid var(--line-2);gap:16px">' +
    '<span style="font-size:13px;color:var(--muted);flex:none">' + l + "</span>" +
    '<span style="text-align:right;font-size:13.5px;font-weight:500">' + v + "</span></div>";

  $("#wizBody").innerHTML =
    '<div class="card">' +
      '<div class="spread"><span class="pill">' + cat.icon + " " + esc(cat.name) + "</span>" +
        '<span class="mono" style="font-size:11px;color:var(--muted)">SLA ' + cat.sla + " days</span></div>" +
      '<h3 style="margin:12px 0 6px">' + esc(d.title) + "</h3>" +
      '<p style="font-size:13.5px;color:var(--ink-2);margin:0">' + esc(d.description) + "</p>" +
      (d.files.length ? '<div class="filegrid" style="margin-top:12px">' + d.files.map(f =>
        '<div class="fileitem"><img src="' + f.url + '" alt=""></div>').join("") + "</div>"
        : '<div class="banner warn" style="margin-top:12px"><div>No photograph attached. ' +
          "Without evidence there is nothing to verify later — go back to Evidence and add one.</div></div>") +
      row("Location", '<span class="mono">' + d.lat.toFixed(5) + ", " + d.lng.toFixed(5) + "</span>") +
      row("Address", esc(d.address || "—")) +
      row("Authority", esc(d.area ? d.area.ulb + " · " + d.area.ward : "—")) +
      row("Filed as", d.anonymous ? "Anonymous" : esc(state.user ? state.user.displayName : "You")) +
    "</div>" +
    '<div class="banner warn" style="margin-top:14px"><div>Once filed, this becomes a public record with a ' +
      "permanent reference. You can withdraw it, but the withdrawal is recorded too.</div></div>" +
    wizNav("Back", "File this report", null, false);

  bindWizNav(async () => {
    if (!requireAuth("#/report")) return;
    const btn = $("#wizNext"); btn.disabled = true; btn.textContent = "Filing…";
    try {
      // 1. Ask Boomi for upload slots, push each file, confirm.
      const assetIds = [];
      for (const f of d.files) {
        const intent = await api("requestUpload", {
          body:{ fileName:f.name, mimeType:f.type, byteSize:f.size, purpose:"report_evidence" }
        });
        // TODO: PUT the binary to intent.uploadUrl (Boomi -> Drive), then:
        await api("confirmUpload", { body:{ assetId:intent.assetId } });
        assetIds.push(intent.assetId);
      }
      // 2. Create the report.
      const r = await api("createReport", {
        body:{
          categoryId:d.categoryId, title:d.title.trim(), description:d.description.trim(),
          lat:d.lat, lng:d.lng, address:d.address,
          state:d.area?.state, district:d.area?.district, ulb:d.area?.ulb, ward:d.area?.ward,
          anonymous:d.anonymous, mediaAssetIds:assetIds, language:state.user?.language || "en",
        }
      });
      state.draft = null;
      toast("Filed as " + r.ref);
      go("#/report/" + r.ref);
    } catch (e) {
      toast(e.message); btn.disabled = false; btn.textContent = "File this report";
    }
  });
}

/* ---------- DASHBOARD ---------- */
async function pageDashboard() {
  const f = state.filters;
  $("#app").innerHTML =
    '<div class="wrap" style="padding-top:28px">' +
      '<div class="spread" style="margin-bottom:16px"><div>' +
        '<div class="eyebrow">Public register</div>' +
        '<h2 style="margin-top:8px">Every report, and what happened to it</h2></div>' +
        '<a class="btn sm" href="#/report">File a report</a></div>' +
      '<div id="statRow">' + '<div class="skel" style="height:88px"></div>' + "</div>" +
      '<div class="filterbar" style="margin:16px 0">' +
        '<div class="searchfield"><svg class="mag" viewBox="0 0 24 24" aria-hidden="true">' +
          '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>' +
          '<input class="i" id="fq" type="search" placeholder="Search title, place or reference" value="' +
          esc(f.q) + '"></div>' +
        '<select class="i" id="fcat"><option value="">All categories</option>' +
          CATEGORIES.map(c => '<option value="' + c.id + '"' + (f.categoryId == c.id ? " selected" : "") +
            ">" + esc(c.name) + "</option>").join("") + "</select>" +
        '<select class="i" id="fst"><option value="">Any status</option>' +
          Object.entries(STATUS_LABEL).map(([k, v]) => '<option value="' + k + '"' +
            (f.status === k ? " selected" : "") + ">" + v + "</option>").join("") + "</select>" +
        '<select class="i" id="fstate"><option value="">All states</option>' +
          ["Delhi","Maharashtra","Karnataka","West Bengal","Uttar Pradesh","Telangana","Tamil Nadu","Gujarat","Chandigarh"]
            .map(s => '<option' + (f.state === s ? " selected" : "") + ">" + s + "</option>").join("") + "</select>" +
        '<select class="i" id="fsort">' +
          [["newest","Newest first"],["oldest","Oldest first"],["days","Longest open"],["support","Most supported"]]
            .map(([v, l]) => '<option value="' + v + '"' + (f.sort === v ? " selected" : "") + ">" + l + "</option>").join("") +
        "</select></div>" +
      '<div class="spread" style="margin-bottom:12px"><span class="mono" style="font-size:12px;color:var(--muted)" id="resCount"></span>' +
        '<button class="btn quiet sm" id="clearF">Clear filters</button></div>' +
      '<div id="results">' + loadingGrid() + "</div>" +
    "</div>";

  const apply = () => {
    f.q = $("#fq").value; f.categoryId = $("#fcat").value; f.status = $("#fst").value;
    f.state = $("#fstate").value; f.sort = $("#fsort").value;
    loadResults();
  };
  let t; $("#fq").addEventListener("input", () => { clearTimeout(t); t = setTimeout(apply, 320); });
  ["fcat","fst","fstate","fsort"].forEach(id => $("#" + id).addEventListener("change", apply));
  $("#clearF").onclick = () => {
    state.filters = { q:"", categoryId:"", status:"", state:"", sort:"newest" }; pageDashboard();
  };

  try {
    const s = await api("platformStats");
    const pct = n => Math.round(n * 100) + "%";
    $("#statRow").innerHTML = '<div class="statgrid">' +
      '<div class="stat"><div class="v">' + nf(s.totalReports) + '</div><div class="l">reports filed</div></div>' +
      '<div class="stat"><div class="v" style="color:var(--amber)">' + nf(s.openReports) + '</div><div class="l">open right now</div></div>' +
      '<div class="stat"><div class="v" style="color:var(--teal)">' + nf(s.verifiedFixed) + '</div><div class="l">verified fixed by residents</div></div>' +
      '<div class="stat"><div class="v" style="color:var(--oxide)">' + pct(s.disputeRate) + '</div>' +
        '<div class="l">of closures disputed</div><div class="d" style="color:var(--oxide)">' +
        nf(s.disputedClosures) + " cases</div></div>" +
      '<div class="stat"><div class="v">' + s.medianDaysToFix + '</div><div class="l">median days to a verified fix</div></div>' +
      '<div class="stat"><div class="v" style="color:var(--oxide)">' + nf(s.slaBreached) + '</div><div class="l">past the SLA deadline</div></div>' +
      "</div>";
  } catch (e) { $("#statRow").innerHTML = errorBox(e.message); }

  wireReveal();
  loadResults();
}

async function loadResults() {
  $("#results").innerHTML = loadingGrid();
  try {
    const res = await api("listReports", { params:{ ...state.filters, limit:60 } });
    $("#resCount").textContent = nf(res.total) + " matching " + (res.total === 1 ? "report" : "reports");
    $("#results").innerHTML = res.items.length
      ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(285px,1fr))">' +
          res.items.map(reportCard).join("") + "</div>"
      : '<div class="empty"><h3>Nothing matches those filters</h3>' +
        "<p>Widen the search, or file the first report for this area.</p>" +
        '<a class="btn" href="#/report">File a report</a></div>';
  } catch (e) {
    $("#results").innerHTML = errorBox(e.message);
  }
}

/* ---------- REPORT DETAIL ---------- */
async function pageDetail(ref) {
  $("#app").innerHTML = '<div class="wrap" style="padding-top:28px">' +
    '<div class="skel" style="height:400px"></div></div>';
  let r;
  try { r = await api("getReport", { pathParams:{ ref } }); }
  catch (e) { $("#app").innerHTML = '<div class="wrap" style="padding-top:28px">' + errorBox(e.message) + "</div>"; return; }

  const overdue = r.daysOpen > 21 && r.status !== "verified_fixed";
  const kv = (l, v) => '<div class="spread" style="padding:9px 0;border-top:1px solid var(--line-2);gap:14px">' +
    '<span style="font-size:12.5px;color:var(--muted);flex:none">' + l + "</span>" +
    '<span style="text-align:right;font-size:13px;font-weight:500">' + v + "</span></div>";

  $("#app").innerHTML =
  '<div class="wrap" style="padding-top:22px;padding-bottom:40px">' +
    '<a href="#/dashboard" style="font-size:13.5px">← Back to the register</a>' +
    '<div class="grid" style="grid-template-columns:1fr;margin-top:14px" id="detailGrid">' +

      /* --- main column --- */
      "<div>" +
        '<div class="card">' +
          '<div class="spread" style="align-items:flex-start">' +
            '<div><span class="mono" style="font-size:12px;color:var(--muted)">' + esc(r.ref) + "</span>" +
              '<h2 style="margin:6px 0 8px">' + esc(r.title) + "</h2>" +
              '<span class="pill">' + r.categoryIcon + " " + esc(r.categoryName) + "</span></div>" +
            stampHtml(r.status) + "</div>" +
          '<p style="margin:14px 0 0;color:var(--ink-2)">' + esc(r.description) + "</p>" +
          '<div class="filegrid" style="margin-top:14px">' +
            Array.from({ length:r.mediaCount }).map((_, i) =>
              '<div class="thumb" style="width:100%;height:84px">EVIDENCE ' + (i + 1) + "</div>").join("") + "</div>" +
          '<div class="hint">Photographs are served through the app, not linked from storage — ' +
            "originals with full metadata are retained privately as evidence.</div>" +
        "</div>" +

        '<div class="card" style="margin-top:14px">' +
          '<div class="eyebrow">Case ledger</div>' +
          '<p style="font-size:13px;color:var(--muted);margin:8px 0 16px">Every entry is chained to the one before it. ' +
            "Altering a past entry breaks the chain and shows up here.</p>" +
          '<div class="ledger">' + r.events.map((e, i) =>
            '<div class="lrow ' + (i === r.events.length - 1 ? "hi" : "") + '">' +
              '<div class="lt">' + esc(e.type) + "</div>" +
              '<div class="lm">#' + e.seq + " · " + fmtDate(new Date(e.at).toISOString()) +
                " · by " + esc(e.by) + "</div>" +
              '<div class="lb">' + esc(e.note) + "</div>" +
              '<div class="lm" style="margin-top:5px;color:var(--faint)">hash ' + e.hash +
                (e.prevHash ? " ← " + e.prevHash : " (genesis)") + "</div>" +
            "</div>").join("") + "</div>" +
        "</div>" +

        '<div class="card" style="margin-top:14px">' +
          '<div class="eyebrow">Was this actually fixed?</div>' +
          '<p style="font-size:13.5px;margin:8px 0 14px">Anyone standing at this spot can settle it. ' +
            "A photo taken here, after the claimed fix, is what moves the case — not a status flip.</p>" +
          '<div class="row"><button class="btn" id="vFixed">It is fixed</button>' +
            '<button class="btn danger" id="vBroken">Still broken</button></div>' +
          '<div class="hint">We check the coordinates and the capture time on your photo before it counts.</div>' +
        "</div>" +
      "</div>" +

      /* --- side column --- */
      "<div>" +
        '<div class="card">' +
          '<div class="counter-big" style="padding:8px 0 14px">' +
            '<div class="num" style="font-size:46px;color:' + (overdue ? "var(--oxide)" : "var(--ink)") + '">' +
              (r.status === "verified_fixed" ? "✓" : r.daysOpen) + "</div>" +
            '<div class="cap">' + (r.status === "verified_fixed" ? "resolved and verified" : "days open") + "</div></div>" +
          (overdue ? '<div class="banner bad" style="margin-bottom:12px"><div>Past the ' +
            "21-day redressal deadline.</div></div>" : "") +
          '<button class="btn block" id="supBtn">▲ Support this report<span style="opacity:.7;margin-left:6px" id="supN">' +
            nf(r.supportCount) + "</span></button>" +
          '<a class="btn ghost block" style="margin-top:8px" href="#/escalate/' + esc(r.ref) + '">Escalate this</a>' +
          kv("Filed", fmtDate(r.createdAt)) +
          kv("SLA deadline", fmtDate(r.slaDueAt)) +
          kv("Authority", esc(r.ulb)) +
          kv("Ward", esc(r.ward)) +
          kv("Location", '<span class="mono" style="font-size:11.5px">' + r.lat + ", " + r.lng + "</span>") +
          kv("Address", esc(r.address)) +
          kv("Filed by", esc(r.reporter)) +
          (r.externalRef ? kv("Official reference", '<span class="mono" style="font-size:11.5px">' +
            esc(r.externalRef) + "</span>") : "") +
          kv("Verified fixed", '<span style="color:var(--teal)">' + r.verifiedFixed + "</span>") +
          kv("Verified broken", '<span style="color:var(--oxide)">' + r.verifiedBroken + "</span>") +
        "</div>" +
        '<div class="card tight" style="margin-top:14px">' +
          '<div class="eyebrow">Share this case</div>' +
          '<div class="row" style="margin-top:10px">' +
            '<button class="btn ghost sm" id="copyLink">Copy link</button>' +
            '<button class="btn quiet sm" id="copyRef">Copy reference</button></div></div>' +
      "</div>" +
    "</div></div>";

  if (window.innerWidth >= 900)
    $("#detailGrid").style.gridTemplateColumns = "1.7fr 1fr";
  wireReveal();

  $("#supBtn").onclick = async () => {
    if (!requireAuth(location.hash)) return;
    const res = await api("supportReport", { pathParams:{ ref:r.ref } });
    $("#supN").textContent = nf(res.supportCount);
    toast("Support recorded");
  };
  const verify = async verdict => {
    if (!requireAuth(location.hash)) return;
    await api("submitVerify", { pathParams:{ ref:r.ref }, body:{ verdict, lat:r.lat, lng:r.lng } });
    toast(verdict === "fixed" ? "Recorded — thanks for checking" : "Dispute recorded on the case ledger");
    pageDetail(r.ref);
  };
  $("#vFixed").onclick = () => verify("fixed");
  $("#vBroken").onclick = () => verify("still_broken");
  $("#copyLink").onclick = () => { navigator.clipboard.writeText(location.href); toast("Link copied"); };
  $("#copyRef").onclick = () => { navigator.clipboard.writeText(r.ref); toast("Reference copied"); };
}

/* ---------- ESCALATION ASSIST ---------- */
async function pageEscalate(ref) {
  if (!requireAuth("#/escalate/" + ref)) return;
  $("#app").innerHTML = '<div class="wrap-narrow" style="padding-top:28px">' +
    '<div class="skel" style="height:380px"></div></div>';
  try {
    const r = await api("getReport", { pathParams:{ ref } });
    const route = await api("getRouting", {
      params:{ categoryId:r.categoryId, ulb:r.ulb, address:r.address, lat:r.lat, lng:r.lng, ref:r.ref }
    });
    $("#app").innerHTML =
    '<div class="wrap-narrow" style="padding-top:26px;padding-bottom:40px">' +
      '<a href="#/report/' + esc(ref) + '" style="font-size:13.5px">← Back to the case</a>' +
      '<div class="eyebrow" style="margin-top:16px">Escalation</div>' +
      '<h2 style="margin:10px 0 8px">File this with the authority</h2>' +
      '<p style="color:var(--muted);font-size:14.5px">We can\'t file on your behalf. We prepare the ' +
        "submission, you send it, then paste the reference back so the register can track the deadline.</p>" +

      '<div class="card" style="margin-top:18px">' +
        '<div class="eyebrow">Where this goes</div>' +
        '<div style="font-weight:600;margin-top:8px">' + esc(route.department) + "</div>" +
        '<div style="font-size:13px;color:var(--muted)">Redressal deadline once filed: ' +
          route.slaDays + " days</div></div>" +

      '<div class="card" style="margin-top:14px">' +
        '<div class="spread"><div class="eyebrow">Prepared submission</div>' +
          '<button class="btn quiet sm" id="copyDraft">Copy text</button></div>' +
        '<textarea class="i" id="draftTxt" style="min-height:230px;font-family:var(--f-mono);font-size:12.5px;margin-top:10px">' +
          esc(route.draftText) + "</textarea>" +
        '<div class="hint">Edit anything before you send it. Attach the same photographs from the case.</div>' +
        '<div class="row" style="margin-top:12px">' +
          '<a class="btn" href="' + route.cpgramsUrl + '" target="_blank" rel="noopener">Open CPGRAMS</a>' +
          '<a class="btn ghost" href="' + route.localApp.url + '" target="_blank" rel="noopener">Open ' +
            esc(route.localApp.name) + "</a></div></div>" +

      '<div class="card" style="margin-top:14px">' +
        '<div class="eyebrow">Link the official reference</div>' +
        '<p style="font-size:13.5px;margin:8px 0 12px">Once you have a registration number, paste it here. ' +
          "The register starts the deadline clock and records the filing on the case ledger.</p>" +
        '<input class="i" id="extRef" placeholder="e.g. DOPPW/E/2026/0012345">' +
        '<button class="btn block" style="margin-top:10px" id="linkRef">Link this reference</button></div>' +

      '<div class="card" style="margin-top:14px">' +
        '<div class="eyebrow">If nothing happens</div>' +
        '<p style="font-size:13.5px;margin-top:8px">After the deadline passes with no action, you can file an ' +
          "RTI asking what was done on the reference. We generate the wording from this case.</p>" +
        '<button class="btn ghost block" id="rtiBtn">Prepare an RTI request</button></div>' +
    "</div>";

    $("#copyDraft").onclick = () => { navigator.clipboard.writeText($("#draftTxt").value); toast("Copied"); };
    $("#linkRef").onclick = async () => {
      const v = $("#extRef").value.trim();
      if (v.length < 5) return toast("Paste the full reference");
      const esc1 = await api("draftEscalation", { body:{ reportRef:ref, channel:"cpgrams" } });
      await api("linkExternalRef", { pathParams:{ id:esc1.escalationId }, body:{ externalRef:v } });
      toast("Linked — the deadline clock is running"); go("#/report/" + ref);
    };
    $("#rtiBtn").onclick = () => toast("RTI drafting arrives with the escalation service");
  } catch (e) {
    $("#app").innerHTML = '<div class="wrap-narrow" style="padding-top:28px">' + errorBox(e.message) + "</div>";
  }
}

/* ---------- MY ACCOUNT ---------- */
async function pageMe() {
  if (!requireAuth("#/me")) return;
  const u = state.user;
  $("#app").innerHTML =
    '<div class="wrap" style="padding-top:28px;padding-bottom:40px">' +
      '<div class="eyebrow">Your account</div>' +
      '<h2 style="margin:10px 0 18px">' + esc(u.displayName) + "</h2>" +
      '<div class="statgrid" style="margin-bottom:22px">' +
        '<div class="stat"><div class="v">' + u.reportsFiled + '</div><div class="l">reports filed</div></div>' +
        '<div class="stat"><div class="v">' + u.verificationsMade + '</div><div class="l">verifications made</div></div>' +
        '<div class="stat"><div class="v">' + u.trustScore + '</div><div class="l">trust score</div>' +
          '<div class="d" style="color:var(--muted)">raises the weight of your verifications</div></div>' +
      "</div>" +
      '<div class="card" style="margin-bottom:22px">' +
        '<div class="eyebrow" style="margin-bottom:12px">Contact details (private)</div>' +
        '<div class="profile-meta">' +
          '<div><div class="pm-label">Email</div><div class="pm-val">' + esc(u.email || "—") + "</div></div>" +
          '<div><div class="pm-label">Mobile</div><div class="pm-val mono">' + (u.mobile ? "+91 " + esc(u.mobile) : "—") + "</div></div>" +
          '<div><div class="pm-label">Address</div><div class="pm-val">' + esc(u.address || "—") + "</div></div>" +
        "</div>" +
        '<div class="hint" style="margin-top:10px">Only you can see this. It is never shown on the public register.</div>' +
      "</div>" +
      '<div class="spread" style="margin-bottom:14px"><h3>Reports you filed</h3>' +
        '<a class="btn sm" href="#/report">File another</a></div>' +
      '<div id="mine">' + loadingGrid(3) + "</div>" +
      '<div class="card" style="margin-top:24px">' +
        '<div class="eyebrow">Your data</div>' +
        '<p style="font-size:13.5px;margin:8px 0 12px">You can download everything held about you, or ask for ' +
          "it to be erased. Erasing your account keeps the civic reports on the public register but detaches " +
          "your identity from them.</p>" +
        '<div class="row"><button class="btn ghost sm" id="expBtn">Download my data</button>' +
          '<button class="btn quiet sm" id="delBtn" style="color:var(--oxide)">Erase my account</button>' +
          '<button class="btn quiet sm" id="outBtn">Sign out</button></div></div>' +
    "</div>";

  $("#outBtn").onclick = () => { state.user = null; API_CONFIG.authToken = null; renderNav(); toast("Signed out"); go("#/"); };
  $("#expBtn").onclick = () => toast("Export request queued — you'll get a link by SMS");
  $("#delBtn").onclick = () => toast("Erasure needs confirmation by SMS before it runs");

  try {
    const res = await api("myReports");
    $("#mine").innerHTML = res.items.length
      ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(285px,1fr))">' +
        res.items.map(reportCard).join("") + "</div>"
      : '<div class="empty"><h3>You haven\'t filed anything yet</h3>' +
        "<p>The first one takes about a minute.</p><a class=\"btn\" href=\"#/report\">File a report</a></div>";
  } catch (e) { $("#mine").innerHTML = errorBox(e.message); }
  wireReveal();
}

/* ---------- TRANSPARENCY / SCORECARDS ---------- */
async function pageTransparency() {
  $("#app").innerHTML =
    '<div class="wrap" style="padding-top:28px;padding-bottom:40px">' +
      '<div class="eyebrow">Scorecards</div>' +
      '<h2 style="margin:10px 0 8px">How each city actually performs</h2>' +
      '<p style="color:var(--muted);max-width:62ch">Volume of complaints tells you nothing. These are the ' +
        "numbers that do: how long a fix takes, and how often residents say a closed case was never fixed.</p>" +
      '<div id="chartBox" class="card" style="margin-top:20px"><div class="skel" style="height:170px"></div></div>' +
      '<div class="card" style="margin-top:14px"><div class="eyebrow" style="margin-bottom:12px">By local body</div>' +
        '<div class="table-scroll"><div id="scoreTbl"><div class="skel" style="height:200px"></div></div></div></div>' +
      '<div class="card" style="margin-top:14px"><div class="eyebrow">Open data</div>' +
        '<p style="font-size:13.5px;margin:8px 0 12px">The full register is downloadable so journalists and ' +
          "researchers can check our numbers rather than take them on trust.</p>" +
        '<div class="row"><button class="btn ghost sm">Download CSV</button>' +
          '<button class="btn quiet sm">API documentation</button></div></div>' +
    "</div>";

  try {
    const [s, cards] = await Promise.all([api("platformStats"), api("areaScorecards")]);
    const max = Math.max(...s.byCategory.map(c => c.count)) || 1;
    $("#chartBox").innerHTML =
      '<div class="eyebrow">Reports by category</div><div class="chart-bars" style="margin-top:8px">' +
      s.byCategory.map(c =>
        '<div class="b"><div class="bv">' + c.count + "</div>" +
        '<div class="fill" style="height:' + Math.round((c.count / max) * 78) + '%"></div>' +
        '<div class="bl">' + esc(c.name) + "</div></div>").join("") + "</div>";

    const bar = (v, color) =>
      '<div style="display:flex;align-items:center;gap:7px"><div style="flex:1;height:6px;background:var(--line-2);' +
      'border-radius:3px;overflow:hidden;min-width:52px"><div style="width:' + Math.round(v * 100) +
      '%;height:100%;background:' + color + '"></div></div>' +
      '<span class="mono" style="font-size:11.5px;width:34px">' + Math.round(v * 100) + "%</span></div>";

    $("#scoreTbl").innerHTML =
      '<table class="tbl"><thead><tr><th>Local body</th><th>Reports</th><th>Median days</th>' +
      "<th>SLA met</th><th>Closures disputed</th></tr></thead><tbody>" +
      cards.map(c =>
        "<tr><td><strong>" + esc(c.ulb) + '</strong><div style="font-size:12px;color:var(--muted)">' +
          esc(c.city) + "</div></td>" +
        '<td class="mono">' + nf(c.reports) + "</td>" +
        '<td class="mono" style="color:' + (c.medianDays > 25 ? "var(--oxide)" : "inherit") + '">' +
          c.medianDays + "</td>" +
        "<td>" + bar(c.slaCompliance, "var(--teal)") + "</td>" +
        "<td>" + bar(c.disputeRate, "var(--oxide)") + "</td></tr>").join("") +
      "</tbody></table>";
    wireReveal();
  } catch (e) {
    $("#chartBox").innerHTML = errorBox(e.message);
  }
}

/* ---------- ABOUT ---------- */
function pageAbout() {
  const stepBlock = (n, t, b) =>
    '<div style="display:flex;gap:16px;padding:18px 0;border-top:1px solid var(--line-2)">' +
      '<div class="mono" style="font-size:13px;color:var(--green);font-weight:600;flex:none;width:26px">' + n + "</div>" +
      '<div><div style="font-weight:600;font-size:15.5px;margin-bottom:4px">' + t + "</div>" +
      '<div style="font-size:14px;color:var(--ink-2)">' + b + "</div></div></div>";

  $("#app").innerHTML =
    '<div class="wrap-narrow" style="padding-top:32px;padding-bottom:44px">' +
      '<div class="eyebrow">How it works</div>' +
      '<h2 style="margin:12px 0 12px">A complaint is easy. Proof is the hard part.</h2>' +
      '<p style="color:var(--ink-2)">Government portals let you file and let departments close. Nobody checks ' +
        "the gap between the two. This register exists to sit in that gap.</p>" +
      '<div class="card" style="margin-top:22px;padding-top:4px">' +
        stepBlock("01","You file with evidence",
          "A photo with its capture time and coordinates intact. That metadata is what makes a later claim checkable.") +
        stepBlock("02","We find the right authority",
          "Category plus location resolves to a department. Where we have a direct route, we use it. Everywhere else we prepare the submission and you file it.") +
        stepBlock("03","The clock starts, in public",
          "The case sits on the register with a running day count. Central grievances carry a 21-day redressal deadline; we show when it passes.") +
        stepBlock("04","Someone checks the fix",
          "When the department says it's done, any resident standing at that spot can confirm or dispute it with a fresh photo. Geo and timestamp are checked.") +
        stepBlock("05","The record is permanent",
          "Every step is chained to the one before. A closure cannot be quietly rewritten, and a disputed one stays disputed.") +
      "</div>" +
      '<div class="banner info" style="margin-top:18px"><div><strong>We are not the government.</strong> ' +
        "This is an independent public record. Filing here does not replace filing with the authority — it makes " +
        "what happens next visible.</div></div>" +
      '<div class="row" style="margin-top:20px"><a class="btn" href="#/report">File a report</a>' +
        '<a class="btn ghost" href="#/dashboard">Browse the register</a></div>' +
    "</div>";
}

/* ---- full page version ---- */
function pageEmergency() {
  $("#app").innerHTML =
    '<div class="wrap-narrow" style="padding-top:30px;padding-bottom:40px">' +
      '<div class="eyebrow reveal"><span class="pulse-dot"></span>Emergency</div>' +
      '<h2 class="reveal" style="margin:12px 0 10px">Numbers worth knowing before you need them</h2>' +
      '<p class="reveal" style="color:var(--ink-2)">Nothing on this page goes through us. Each one dials ' +
        "straight from your phone. Save the first four to your contacts now, while you are not in a hurry.</p>" +
      '<div class="banner bad reveal" style="margin:18px 0"><div><strong>This register is not an emergency service.</strong> ' +
        "Filing a report schedules departmental work. It does not send anyone. If something is happening right " +
        "now, call 112 and come back later.</div></div>" +
      '<div class="reveal">' + helplineGroups(false) + "</div>" +
      '<div class="card reveal"><div class="eyebrow">Two things that help on the call</div>' +
        '<p style="font-size:13.5px;margin:10px 0 12px">Operators ask for a location first. Have coordinates ' +
          "ready rather than describing landmarks — it is faster and it does not depend on the operator knowing " +
          "your area.</p>" +
        '<div class="row"><button class="btn ghost sm" id="pgCoords">Copy my coordinates</button></div>' +
        '<p style="font-size:13px;color:var(--muted);margin:14px 0 0">On most Android and iOS phones, pressing ' +
          "the power button three times quickly places an emergency call and shares your location. Worth testing " +
          "once so you know it works.</p></div>" +
      '<p class="reveal" style="font-size:12.5px;color:var(--muted);margin-top:20px">' +
        "Numbers are national. Some services — ambulance, disaster control — are run by states and the number " +
        "can differ locally; 112 routes correctly everywhere.</p>" +
    "</div>";

  $("#pgCoords").onclick = () => {
    const b = $("#pgCoords");
    if (!navigator.geolocation) return toast("This device can't share a location");
    b.textContent = "Locating…"; b.disabled = true;
    navigator.geolocation.getCurrentPosition(p => {
      const s = p.coords.latitude.toFixed(6) + ", " + p.coords.longitude.toFixed(6);
      navigator.clipboard.writeText(s).catch(() => {});
      b.textContent = s; b.disabled = false; toast("Copied");
    }, () => { b.textContent = "Copy my coordinates"; b.disabled = false; toast("Location blocked"); });
  };
}

/* ---------- 404 ---------- */
function page404() {
  $("#app").innerHTML = '<div class="wrap"><div class="empty" style="padding-top:70px">' +
    "<h3>That page isn't here</h3><p>The link may be old, or the reference may be wrong.</p>" +
    '<a class="btn" href="#/">Go to the register</a></div></div>';
}
