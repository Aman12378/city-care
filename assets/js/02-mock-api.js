/* =====================================================================
   02-mock-api.js
   Categories, the imagery registry, and the mock backend. Delete this file once Boomi is live.

   Classic scripts sharing one global scope. Load order is load-bearing:
   01 -> 02 -> 03 -> 04 -> 05. Do not reorder, and do not add defer.
   ===================================================================== */

/* ══════════════════════════════════════════════════════════════════════
   2. MOCK LAYER — delete once Boomi is live, or leave for local demos
   ══════════════════════════════════════════════════════════════════════ */
const CATEGORIES = [
  { id:1, slug:"pothole",     icon:"🕳", name:"Roads & potholes",    desc:"Broken surface, craters, unsafe stretch", sla:21 },
  { id:2, slug:"streetlight", icon:"💡", name:"Streetlights",        desc:"Dark stretch, flickering, pole damage",   sla:14 },
  { id:3, slug:"garbage",     icon:"🗑", name:"Garbage & sanitation",desc:"Uncleared dump, overflowing bin",         sla:7  },
  { id:4, slug:"water",       icon:"💧", name:"Water & drainage",    desc:"Leak, sewage overflow, waterlogging",     sla:14 },
  { id:5, slug:"footpath",    icon:"🚸", name:"Footpath & safety",   desc:"Blocked path, open drain, missing sign",  sla:21 },
  { id:6, slug:"property",    icon:"🏚", name:"Public property",     desc:"Damaged park, bus stop, toilet, wall",    sla:21 },
];


/* ══════════════════════════════════════════════════════════════════════
   2b. IMAGERY
   ----------------------------------------------------------------------
   Photographs are freely-licensed Wikimedia Commons files of real Indian
   civic conditions, served through Special:FilePath (stable, resizable).

   ⚠ BEFORE LAUNCH: download these, optimise to WebP, and self-host.
   Wikimedia's policy discourages hotlinking at production traffic, and
   you want your own CDN anyway. Change MEDIA.base and the filenames in
   CATEGORY_PHOTO — nothing else in this file needs touching.

   Categories with `null` had no verifiable Commons file, so they fall
   back to a generated illustration. Drop your own photo in and it works.
   ══════════════════════════════════════════════════════════════════════ */
const MEDIA = {
  base : "https://commons.wikimedia.org/wiki/Special:FilePath/",
  url(file, width) {
    if (!file) return null;
    return MEDIA.base + encodeURIComponent(file) + "?width=" + (width || 800);
  },
};

const CATEGORY_PHOTO = {
  pothole     : "Dhapa Road - Eastern Metropolitan Bypass - Kolkata 2012-09-18 0910.JPG",
  garbage     : "Garbej dump on the Delhi - Karnal Road 04.jpg",
  water       : "Damage from floods. Leh.jpg",
  property    : "Plastic and earthen cups at bolpur bus stand santiniketan west bengal India.jpg",
  streetlight : null,
  footpath    : null,
};

const HERO_PHOTO = "Varanasi 506 - waiting for Swachh Bharat Abhiyaan (34169064322).jpg";

/* Branded illustration used when a photo is missing or fails to load. */
const TINT = { pothole:"#8A6A3A", streetlight:"#3B4A78", garbage:"#6B7A3A",
               water:"#356A82", footpath:"#7A5A46", property:"#5A5A6B" };

function placeholderSVG(slug, glyph) {
  const t = TINT[slug] || "#1C5A46";
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 250'>" +
    "<defs><pattern id='h' width='14' height='14' patternTransform='rotate(35)' " +
    "patternUnits='userSpaceOnUse'><line x1='0' y1='0' x2='0' y2='14' " +
    "stroke='" + t + "' stroke-opacity='.18' stroke-width='5'/></pattern></defs>" +
    "<rect width='400' height='250' fill='" + t + "' fill-opacity='.13'/>" +
    "<rect width='400' height='250' fill='url(#h)'/>" +
    "<text x='200' y='118' font-size='48' text-anchor='middle'>" + (glyph || "") + "</text>" +
    "<text x='200' y='158' font-size='11' text-anchor='middle' fill='" + t + "' " +
    "font-family='monospace' letter-spacing='2'>PHOTO PENDING</text></svg>";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/* Global — referenced from inline onerror so a dead URL never shows broken. */
function imgFail(el, slug, glyph) {
  el.onerror = null;
  el.src = placeholderSVG(slug, decodeURIComponent(glyph));
}

function catImg(cat, height, extraStyle) {
  const url = MEDIA.url(CATEGORY_PHOTO[cat.slug], 700) ||
              placeholderSVG(cat.slug, cat.icon);
  return '<img src="' + url + '" alt="" loading="lazy" decoding="async" ' +
    'onerror="imgFail(this,\'' + cat.slug + '\',\'' + encodeURIComponent(cat.icon) + '\')" ' +
    'style="width:100%;height:' + height + 'px;object-fit:cover;display:block;' +
    (extraStyle || "") + '">';
}

const MOCK = {
  seq: 400,
  reports: [],
  usersKey: "nr_mock_users_v1",
  _memUsers: null,

  async hashPassword(pw, salt) {
    const raw = String(salt || "") + "::" + String(pw || "");
    if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    }
    return this.fakeHash(raw) + this.fakeHash("salt-" + raw);
  },

  async loadUsers() {
    if (this._memUsers) return this._memUsers;
    try {
      const raw = localStorage.getItem(this.usersKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          this._memUsers = parsed;
          return parsed;
        }
      }
    } catch (e) { /* storage unavailable — fall back to in-memory */ }
    const demoSalt = "demo-salt-nr-1";
    const demo = [{
      publicId: "u-demo-1",
      displayName: "Aarav Sharma",
      mobile: "9876543210",
      email: "citizen@nagrik.in",
      address: "14, Lajpat Nagar II, New Delhi 110024",
      language: "en",
      defaultAnonymous: false,
      trustScore: 68,
      reportsFiled: 5,
      verificationsMade: 11,
      passwordSalt: demoSalt,
      passwordHash: await this.hashPassword("Demo@1234", demoSalt),
    }];
    this._memUsers = demo;
    this.saveUsers(demo);
    return demo;
  },

  saveUsers(users) {
    this._memUsers = users;
    try { localStorage.setItem(this.usersKey, JSON.stringify(users)); }
    catch (e) { /* storage unavailable */ }
  },

  publicUser(u) {
    return {
      publicId: u.publicId,
      displayName: u.displayName,
      mobile: u.mobile,
      email: u.email,
      address: u.address,
      language: u.language || "en",
      defaultAnonymous: !!u.defaultAnonymous,
      trustScore: u.trustScore ?? 50,
      reportsFiled: u.reportsFiled ?? 0,
      verificationsMade: u.verificationsMade ?? 0,
    };
  },

  init() {
    const places = [
      ["Lajpat Nagar, New Delhi","Delhi","South East Delhi","MCD",28.5679,77.2432],
      ["Andheri West, Mumbai","Maharashtra","Mumbai Suburban","BMC",19.1364,72.8296],
      ["Koramangala, Bengaluru","Karnataka","Bengaluru Urban","BBMP",12.9352,77.6245],
      ["Salt Lake Sector V, Kolkata","West Bengal","North 24 Parganas","KMC",22.5697,88.4324],
      ["Gomti Nagar, Lucknow","Uttar Pradesh","Lucknow","LMC",26.8500,80.9950],
      ["Kukatpally, Hyderabad","Telangana","Medchal","GHMC",17.4849,78.4138],
      ["Sector 17, Chandigarh","Chandigarh","Chandigarh","CMC",30.7410,76.7822],
      ["Anna Nagar, Chennai","Tamil Nadu","Chennai","GCC",13.0850,80.2101],
      ["Vastrapur, Ahmedabad","Gujarat","Ahmedabad","AMC",23.0370,72.5290],
      ["Kalyani Nagar, Pune","Maharashtra","Pune","PMC",18.5480,73.9020],
    ];
    const titles = {
      1:["Crater at the junction has swallowed two scooters","Road caved in after the water pipe work","Stretch outside the school is unrideable"],
      2:["Whole lane dark for six weeks","Pole sparking near the bus stop","Lights on all day, off all night"],
      3:["Dump next to the vegetable market never cleared","Bins overflowing since the festival","Garbage burning behind the colony"],
      4:["Sewage backing up onto the main road","Water line leaking for a month","Drain overflows at every rain"],
      5:["Open drain on the footpath outside the clinic","Footpath fully encroached, people walk on the road","Zebra crossing worn off at the crossing"],
      6:["Park benches broken and unusable","Public toilet locked and abandoned","Bus shelter roof collapsed"],
    };
    const statuses = ["open","open","open","escalated","escalated","claimed_fixed","verified_fixed","verified_broken","recurring"];
    for (let i = 0; i < 34; i++) {
      const p = places[i % places.length];
      const cat = CATEGORIES[i % 6];
      const st = statuses[i % statuses.length];
      const age = Math.floor(Math.random() * 120) + 1;
      const created = new Date(Date.now() - age * 864e5);
      this.reports.push({
        ref: this.mkRef(created, i),
        categoryId: cat.id, categoryName: cat.name, categoryIcon: cat.icon,
        title: titles[cat.id][i % 3],
        description: "Reported by a resident. Photographs attached showing the current condition. The problem has been present for some time and affects daily movement through this stretch.",
        address: p[0], state: p[1], district: p[2], ulb: p[3], ward: "Ward " + (12 + (i % 40)),
        lat: +(p[4] + (Math.random() - .5) * .02).toFixed(6),
        lng: +(p[5] + (Math.random() - .5) * .02).toFixed(6),
        status: st,
        supportCount: Math.floor(Math.random() * 180),
        mediaCount: 1 + (i % 3),
        verifiedFixed: st === "verified_fixed" ? 3 + (i % 4) : 0,
        verifiedBroken: (st === "verified_broken" || st === "recurring") ? 2 + (i % 3) : 0,
        daysOpen: ["verified_fixed"].includes(st) ? 0 : age,
        createdAt: created.toISOString(),
        slaDueAt: new Date(created.getTime() + cat.sla * 864e5).toISOString(),
        externalRef: ["escalated","claimed_fixed","verified_fixed","verified_broken"].includes(st)
          ? "DOPPW/E/2026/" + (100000 + i * 37) : null,
        reporter: i % 4 === 0 ? "Anonymous" : ["A. Sharma","R. Iyer","M. Khan","P. Das","S. Reddy"][i % 5],
        mine: i % 7 === 0,
      });
    }
  },

  mkRef(d, i) {
    const cs = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = ""; for (let k = 0; k < 6; k++) s += cs[(i * 7 + k * 13 + d.getDate()) % cs.length];
    return "NR-" + d.getFullYear() + "-" + s;
  },

  events(r) {
    const base = new Date(r.createdAt).getTime();
    const ev = [{ seq:1, type:"Report filed", by:"citizen", at:base, note:"Evidence attached with GPS and capture timestamp." }];
    if (r.externalRef) ev.push({ seq:2, type:"Escalated to authority", by:"citizen", at: base + 2*864e5, note:"Filed on CPGRAMS. Reference " + r.externalRef + ". SLA clock started." });
    if (["claimed_fixed","verified_fixed","verified_broken"].includes(r.status))
      ev.push({ seq:3, type:"Authority marked resolved", by:"authority", at: base + 9*864e5, note:"Department response recorded. Proof-of-fix requested from the field team." });
    if (r.status === "verified_fixed")
      ev.push({ seq:4, type:"Independently verified as fixed", by:"citizen", at: base + 12*864e5, note:"Photo taken 14 m from the report point, timestamp after the claimed fix. Geo and time checks passed." });
    if (r.status === "verified_broken")
      ev.push({ seq:4, type:"Disputed — still broken", by:"citizen", at: base + 12*864e5, note:"Two residents submitted proof the problem persists after the authority closed the case." });
    if (r.status === "recurring")
      ev.push({ seq:4, type:"Flagged as recurring", by:"system", at: base + 40*864e5, note:"Same category reported within 100 m, 38 days after the previous verified fix." });
    return ev.map((e, i) => ({ ...e, hash: this.fakeHash(r.ref + e.seq), prevHash: i ? this.fakeHash(r.ref + (e.seq - 1)) : null }));
  },

  fakeHash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return (h.toString(16) + "a3f19c47bd0e2185").slice(0, 16);
  },

  async handle(key, o) {
    await new Promise(r => setTimeout(r, 260 + Math.random() * 320));
    const p = o.params || {}, b = o.body || {}, pp = o.pathParams || {};

    switch (key) {
      case "login": {
        const email = String(b.email || "").trim().toLowerCase();
        const password = String(b.password || "");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
          throw new Error("Enter a valid email address.");
        if (!password)
          throw new Error("Enter your password.");
        const users = await this.loadUsers();
        const found = users.find(u => u.email.toLowerCase() === email);
        if (!found)
          throw new Error("Invalid email or password.");
        const checkHash = await this.hashPassword(password, found.passwordSalt);
        if (checkHash !== found.passwordHash)
          throw new Error("Invalid email or password.");
        return {
          token: "mock-jwt-" + Date.now(),
          user: this.publicUser(found),
        };
      }

      case "requestOtp":
        if (!/^[6-9]\d{9}$/.test(String(b.mobile || "")))
          throw new Error("Enter a valid 10-digit Indian mobile number.");
        return { sent:true, expiresInSec:120, devHint:"123456" };

      case "verifyOtp":
        if (String(b.otp) !== "123456")
          throw new Error("That code doesn't match. Try again or resend.");
        return {
          token: "mock-jwt-" + Date.now(),
          user: { publicId:"u-1", displayName: b.displayName || "Resident", mobile: b.mobile,
                  email: b.email || "", address: b.address || "",
                  trustScore: 68, reportsFiled: 5, verificationsMade: 11, language:"en" }
        };

      case "register": {
        const displayName = String(b.displayName || "").trim();
        const mobile = String(b.mobile || "").replace(/\D/g, "");
        const email = String(b.email || "").trim().toLowerCase();
        const address = String(b.address || "").trim();
        const password = String(b.password || "");

        if (displayName.length < 2)
          throw new Error("Enter a name of at least two characters.");
        if (!/^[6-9]\d{9}$/.test(mobile))
          throw new Error("Enter a valid 10-digit Indian mobile number.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
          throw new Error("Enter a valid email address.");
        if (address.length < 5)
          throw new Error("Enter your address.");
        if (password.length < 6)
          throw new Error("Password must be at least 6 characters.");

        const users = await this.loadUsers();
        if (users.some(u => u.email.toLowerCase() === email))
          throw new Error("An account with this email already exists. Try signing in.");
        if (users.some(u => u.mobile === mobile))
          throw new Error("This mobile number is already registered.");

        const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
        const rec = {
          publicId: "u-" + Date.now().toString(36),
          displayName,
          mobile,
          email,
          address,
          language: b.language || "en",
          defaultAnonymous: !!b.defaultAnonymous,
          trustScore: 50,
          reportsFiled: 0,
          verificationsMade: 0,
          passwordSalt: salt,
          passwordHash: await this.hashPassword(password, salt),
        };
        users.push(rec);
        this.saveUsers(users);
        return {
          token: "mock-jwt-" + Date.now(),
          user: this.publicUser(rec),
        };
      }

      case "getProfile":
        return state.user;

      case "listCategories": return CATEGORIES;

      case "resolveArea":
        return { state:"Delhi", district:"South East Delhi", ulb:"Municipal Corporation of Delhi",
                 ward:"Ward 172", routingTier:2,
                 address:"Near " + (Math.floor(Math.random()*80)+1) + ", Ring Road, New Delhi" };

      case "checkDuplicates": {
        const near = this.reports
          .filter(r => r.categoryId == p.categoryId && ["open","escalated"].includes(r.status))
          .slice(0, 2)
          .map(r => ({ ...r, distanceM: 20 + Math.floor(Math.random() * 60) }));
        return { count: near.length, items: near };
      }

      case "createReport": {
        const cat = CATEGORIES.find(c => c.id == b.categoryId) || CATEGORIES[0];
        const now = new Date();
        const r = {
          ref: this.mkRef(now, ++this.seq),
          categoryId: cat.id, categoryName: cat.name, categoryIcon: cat.icon,
          title: b.title, description: b.description,
          address: b.address, state: b.state, district: b.district, ulb: b.ulb, ward: b.ward,
          lat: b.lat, lng: b.lng, status:"open", supportCount:0,
          mediaCount:(b.mediaAssetIds || []).length, verifiedFixed:0, verifiedBroken:0,
          daysOpen:0, createdAt: now.toISOString(),
          slaDueAt: new Date(now.getTime() + cat.sla * 864e5).toISOString(),
          externalRef:null, reporter: b.anonymous ? "Anonymous" : (state.user?.displayName || "You"),
          mine:true,
        };
        this.reports.unshift(r);
        return r;
      }

      case "listReports": {
        let out = [...this.reports];
        if (p.q) { const q = p.q.toLowerCase();
          out = out.filter(r => (r.title + r.address + r.ref + r.ulb).toLowerCase().includes(q)); }
        if (p.categoryId) out = out.filter(r => r.categoryId == p.categoryId);
        if (p.status)     out = out.filter(r => r.status === p.status);
        if (p.state)      out = out.filter(r => r.state === p.state);
        if (p.sort === "oldest")   out.sort((a,b2) => new Date(a.createdAt) - new Date(b2.createdAt));
        else if (p.sort === "support") out.sort((a,b2) => b2.supportCount - a.supportCount);
        else if (p.sort === "days")    out.sort((a,b2) => b2.daysOpen - a.daysOpen);
        else out.sort((a,b2) => new Date(b2.createdAt) - new Date(a.createdAt));
        return { total: out.length, items: out.slice(0, +(p.limit || 60)) };
      }

      case "getReport": {
        const r = this.reports.find(x => x.ref === pp.ref);
        if (!r) throw new Error("No report with that reference.");
        return { ...r, events: this.events(r) };
      }

      case "supportReport": {
        const r = this.reports.find(x => x.ref === pp.ref);
        if (r) r.supportCount++;
        return { supportCount: r ? r.supportCount : 0 };
      }

      case "myReports":
        return { total: this.reports.filter(r => r.mine).length,
                 items: this.reports.filter(r => r.mine) };

      case "requestUpload":
        return { assetId:"asset-" + Math.random().toString(36).slice(2,10),
                 uploadUrl:"https://mock.drive/upload", expiresInSec:600 };

      case "confirmUpload":
        return { assetId:b.assetId, status:"clean", variantsReady:["public","thumb"] };

      case "getRouting": {
        const cat = CATEGORIES.find(c => c.id == p.categoryId) || CATEGORIES[0];
        return {
          department:"Public Works Department, " + (p.ulb || "MCD"),
          channel:"cpgrams", slaDays:cat.sla,
          cpgramsUrl:"https://pgportal.gov.in/",
          localApp:{ name:"MCD 311", url:"https://mcdonline.nic.in/" },
          draftText:"Subject: " + cat.name + " — unresolved civic issue\n\n" +
            "I wish to bring to your attention a " + cat.name.toLowerCase() +
            " problem at the location detailed below. Photographic evidence with GPS coordinates " +
            "and capture timestamps is attached.\n\nLocation: " + (p.address || "—") +
            "\nCoordinates: " + (p.lat || "—") + ", " + (p.lng || "—") +
            "\nReference on public register: " + (p.ref || "—") +
            "\n\nI request that the concerned department inspect and resolve this, and that the " +
            "resolution be communicated with evidence of the work carried out.\n\nRegards,\n" +
            (state.user?.displayName || "A resident")
        };
      }

      case "draftEscalation":
        return { escalationId:"esc-" + Date.now(), tier:1, channel:"cpgrams",
                 slaDueAt:new Date(Date.now() + 21*864e5).toISOString() };

      case "linkExternalRef":
        return { linked:true, externalRef:b.externalRef };

      case "submitVerify":
        return { accepted:true, geoCheckPassed:true, timeCheckPassed:true, weight:1.4 };

      case "platformStats": {
        const R = this.reports;
        const claimed = R.filter(r => ["claimed_fixed","verified_fixed","verified_broken"].includes(r.status)).length;
        const broken  = R.filter(r => r.status === "verified_broken").length;
        return {
          totalReports:R.length,
          openReports:R.filter(r => ["open","escalated"].includes(r.status)).length,
          verifiedFixed:R.filter(r => r.status === "verified_fixed").length,
          disputedClosures:broken,
          disputeRate: claimed ? +(broken / claimed).toFixed(3) : 0,
          totalDaysOpen:R.reduce((s, r) => s + r.daysOpen, 0),
          medianDaysToFix:17,
          slaBreached:R.filter(r => r.daysOpen > 21 && r.status !== "verified_fixed").length,
          citiesCovered:10, statesCovered:9,
          byCategory:CATEGORIES.map(c => ({ name:c.name.split(" ")[0], slug:c.slug,
            count:R.filter(r => r.categoryId === c.id).length })),
        };
      }

      case "areaScorecards":
        return [
          { ulb:"MCD",  city:"Delhi",     reports:412, medianDays:24, disputeRate:.31, slaCompliance:.58 },
          { ulb:"BMC",  city:"Mumbai",    reports:388, medianDays:19, disputeRate:.22, slaCompliance:.67 },
          { ulb:"BBMP", city:"Bengaluru", reports:355, medianDays:31, disputeRate:.38, slaCompliance:.49 },
          { ulb:"GHMC", city:"Hyderabad", reports:241, medianDays:14, disputeRate:.16, slaCompliance:.78 },
          { ulb:"KMC",  city:"Kolkata",   reports:198, medianDays:27, disputeRate:.29, slaCompliance:.54 },
          { ulb:"PMC",  city:"Pune",      reports:176, medianDays:16, disputeRate:.19, slaCompliance:.71 },
        ];

      default: throw new Error("Mock has no handler for " + key);
    }
  }
};
MOCK.init();
