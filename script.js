(function () {
  "use strict";

  var CONTENT_KEY = "daoudi-content-v3";
  var SESSION_KEY = "daoudi-admin-session";

  // NB: password lato client — serve solo a evitare modifiche accidentali
  // di un visitatore curioso, NON è una vera misura di sicurezza (chiunque
  // guardi il codice sorgente la può vedere). Le modifiche fatte in modalità
  // manager restano salvate solo in QUESTO browser/dispositivo.
  var ADMIN_PASSWORD = "Daoudi2026";

  var DEFAULTS = {
    hero: {
      title: "Taglio netto.\nStile vero.",
      subtitle: "Barbiere di quartiere a Genova: taglio, barba e rasatura come si deve, in un ambiente industriale senza fronzoli."
    },
    contact: {
      address: "Via Antonio Gramsci 75r, 16100 Genova",
      phone: "+39 351 362 4891",
      email: "info@daoudibarber.it"
    },
    services: [
      { name: "Taglio uomo", desc: "Taglio classico o moderno, su misura", price: "€18" },
      { name: "Barba", desc: "Rifinitura e modellatura con rasoio", price: "€14" },
      { name: "Taglio + Barba", desc: "Il combo completo", price: "€28" },
      { name: "Rasatura a lama", desc: "Rasatura tradizionale con panno caldo", price: "€16" },
      { name: "Taglio bambino", desc: "Fino a 12 anni", price: "€13" },
      { name: "Trattamento viso", desc: "Pulizia e idratazione post rasatura", price: "€15" },
      { name: "Colore barba", desc: "Copertura o schiarimento naturale", price: "€22" },
      { name: "Shampoo e styling", desc: "Lavaggio e piega finale", price: "€10" }
    ],
    team: [
      { id: "team-1", name: "Karim Daoudi", role: "Titolare / Master Barber", photoDefault: "img/team-1.jpg", photo: null },
      { id: "team-2", name: "Luca Ferraro", role: "Barbiere", photoDefault: "img/team-2.jpg", photo: null },
      { id: "team-3", name: "Samir Haddad", role: "Barbiere", photoDefault: "img/team-3.jpg", photo: null }
    ],
    gallery: [
      { id: "gal-1", photoDefault: "img/gal-1.jpg", photo: null },
      { id: "gal-2", photoDefault: "img/gal-2.jpg", photo: null },
      { id: "gal-3", photoDefault: "img/gal-3.jpg", photo: null },
      { id: "gal-4", photoDefault: "img/gal-4.jpg", photo: null },
      { id: "gal-5", photoDefault: "img/gal-5.jpg", photo: null },
      { id: "gal-6", photoDefault: "img/gal-6.jpg", photo: null }
    ],
    reviews: [
      { name: "Marco B.", stars: "★★★★★", text: "Il miglior taglio che abbia mai avuto a Genova. Ambiente curato e professionalità vera." },
      { name: "Giulia R.", stars: "★★★★★", text: "Ho portato mio figlio per il primo taglio, pazienza e precisione. Torneremo sicuramente." },
      { name: "Andrea T.", stars: "★★★★☆", text: "Barba perfetta con rasoio tradizionale. Locale con un bello stile industriale." }
    ],
    hours: [
      { day: "Lunedì", time: "Chiuso" },
      { day: "Martedì", time: "09:00 – 19:30" },
      { day: "Mercoledì", time: "09:00 – 19:30" },
      { day: "Giovedì", time: "09:00 – 19:30" },
      { day: "Venerdì", time: "09:00 – 20:00" },
      { day: "Sabato", time: "08:30 – 18:00" },
      { day: "Domenica", time: "Chiuso" }
    ],
    counter: 1
  };

  // `state` è la BOZZA su cui lavora il manager: le modifiche restano qui finché
  // non preme "Salva modifiche" (che scrive nel localStorage del browser).
  var state = loadState();
  var editMode = false;
  var dirty = false;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function loadState() {
    try {
      var raw = localStorage.getItem(CONTENT_KEY);
      if (raw) return Object.assign(clone(DEFAULTS), JSON.parse(raw));
    } catch (e) {}
    return clone(DEFAULTS);
  }

  // Ogni modifica (testo, aggiunta, eliminazione, foto) segna la bozza come "non salvata".
  function changed() {
    if (!dirty) { dirty = true; updateAdminBar(); }
  }

  // Controlla la bozza prima di salvare: ritorna un messaggio d'errore oppure null.
  function validate() {
    if (!state.contact.address.trim()) return "L'indirizzo non può essere vuoto: serve per la mappa e per i contatti.";
    for (var i = 0; i < state.services.length; i++) {
      if (!state.services[i].name.trim()) return "Un servizio non ha il nome: compilalo oppure eliminalo.";
    }
    for (var j = 0; j < state.team.length; j++) {
      if (!state.team[j].name.trim()) return "Un barbiere non ha il nome: compilalo oppure eliminalo.";
    }
    for (var k = 0; k < state.reviews.length; k++) {
      if (!state.reviews[k].text.trim()) return "Una recensione è vuota: scrivi il testo oppure eliminala.";
    }
    return null;
  }

  // ---------- Pubblicazione su GitHub (senza database) ----------
  // Il contenuto "vero" del sito vive nel file content.json del repository: tutti i visitatori
  // (PC e telefono) lo leggono all'apertura. "Salva modifiche" lo aggiorna tramite l'API di GitHub
  // usando un token personale che il manager inserisce UNA volta da "Pubblicazione" (resta solo
  // in questo browser, mai nel codice). Il sito online si aggiorna quando l'hosting ripubblica.
  var PUBLISH_REPO = "sbakhat-sudo/barber-shop";
  var PUBLISH_BRANCH = "main";
  var PUBLISH_FILE = "content.json";
  var TOKEN_KEY = "daoudi-gh-token";
  var PUBLISHED_KEY = "daoudi-published-stamp"; // updatedAt dell'ultima versione pubblicata da questo browser
  var publishStatus = ""; // "", "working", "ok", "error"

  // C'è un salvataggio locale che non è ancora stato pubblicato (e il token c'è)?
  function hasUnpublished() {
    try {
      if (!getToken() || localStorage.getItem(CONTENT_KEY) === null) return false;
      return localStorage.getItem(PUBLISHED_KEY) !== (state.updatedAt || "legacy");
    } catch (e) { return false; }
  }

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; }
  }

  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function ghRequest(method, body, token) {
    var url = "https://api.github.com/repos/" + PUBLISH_REPO + "/contents/" + PUBLISH_FILE;
    if (method === "GET") url += "?ref=" + PUBLISH_BRANCH;
    return fetch(url, {
      method: method,
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28"
      },
      body: body ? JSON.stringify(body) : undefined
    });
  }

  // Scrive content.json nel repository. Ritorna una Promise che si risolve a true se è andata a buon fine.
  function publishToGitHub(token, attempt) {
    var json = JSON.stringify(state, null, 1);
    return ghRequest("GET", null, token).then(function (res) {
      if (res.status === 404) return null; // il file non esiste ancora: lo crea
      if (res.status === 401 || res.status === 403) throw new Error("token");
      if (!res.ok) throw new Error("GET " + res.status);
      return res.json().then(function (j) { return j.sha; });
    }).then(function (sha) {
      var body = { message: "Aggiorna contenuti del sito (Area manager)", content: utf8ToBase64(json), branch: PUBLISH_BRANCH };
      if (sha) body.sha = sha;
      return ghRequest("PUT", body, token);
    }).then(function (res) {
      if (res.status === 409 && !attempt) return publishToGitHub(token, 1); // il file è cambiato nel frattempo: riprova
      // 404 sul PUT = GitHub nasconde il repository a un token senza accesso: stesso rimedio.
      if (res.status === 401 || res.status === 403 || res.status === 404) throw new Error("token");
      if (!res.ok) throw new Error("PUT " + res.status);
      return true;
    });
  }

  function publish() {
    var token = getToken();
    if (!token) {
      publishStatus = "";
      toast("Salvato su questo dispositivo. Per pubblicarlo per tutti imposta \"Pubblicazione\".", "ok");
      return;
    }
    publishStatus = "working";
    updateAdminBar();
    var stamp = state.updatedAt || "legacy";
    publishToGitHub(token, 0).then(function () {
      try { localStorage.setItem(PUBLISHED_KEY, stamp); } catch (e) {}
      publishStatus = "ok";
      updateAdminBar();
      toast("Pubblicato ✓ Sul sito online compare tra 1–2 minuti.", "ok");
    }, function (err) {
      publishStatus = "error";
      updateAdminBar();
      var msg = err && err.message === "token"
        ? "Pubblicazione rifiutata: il token non è valido o non ha il permesso. Controllalo in \"Pubblicazione\"."
        : "Pubblicazione non riuscita (controlla la connessione). Le modifiche sono salvate su questo dispositivo: riprova con Salva.";
      toast(msg, "error");
    });
  }

  // Legge il contenuto pubblicato (content.json) e lo usa se è più recente di quello locale.
  function loadPublished() {
    fetch(PUBLISH_FILE + "?t=" + Date.now(), { cache: "no-store" }).then(function (res) {
      if (!res.ok) return null;
      return res.json();
    }).then(function (remote) {
      if (!remote || !remote.updatedAt) return;
      if (dirty) return; // il manager sta modificando: non sovrascrivere la bozza
      if (state.updatedAt && state.updatedAt >= remote.updatedAt) return;
      state = Object.assign(clone(DEFAULTS), remote);
      renderAll();
    }).catch(function () {});
  }

  function saveNow() {
    var problem = validate();
    if (problem) { toast(problem, "error"); return false; }
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(CONTENT_KEY, JSON.stringify(state));
    } catch (e) {
      toast("Salvataggio non riuscito: spazio del browser esaurito. Usa foto più leggere.", "error");
      return false;
    }
    dirty = false;
    updateAdminBar();
    publish();
    return true;
  }

  function showPublishSettings() {
    var overlay = el("div", "modal-overlay");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    var box = el("div", "modal-box");
    box.appendChild(el("h3", null, "Pubblicazione"));
    box.appendChild(el("p", "muted small",
      "Per far vedere le modifiche a tutti (PC e telefono) serve un token GitHub personale, da creare una sola volta: " +
      "GitHub → Settings → Developer settings → Fine-grained tokens → repository «barber-shop» → permesso «Contents: Read and write». " +
      "Il token resta solo in questo browser."));
    var input = el("input");
    input.type = "password";
    input.placeholder = "github_pat_…";
    input.autocomplete = "off";
    input.value = getToken();
    box.appendChild(input);
    var actions = el("div", "modal-actions modal-actions-wrap");
    function close() { overlay.remove(); }
    var cancel = el("button", "btn btn-ghost btn-sm", "Chiudi");
    cancel.type = "button";
    cancel.addEventListener("click", close);
    var remove = el("button", "btn btn-danger btn-sm", "Rimuovi token");
    remove.type = "button";
    remove.addEventListener("click", function () {
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      close(); updateAdminBar(); toast("Token rimosso: le modifiche resteranno solo su questo dispositivo.", "ok");
    });
    var ok = el("button", "btn btn-accent btn-sm", "Salva token");
    ok.type = "button";
    ok.addEventListener("click", function () {
      var v = input.value.trim();
      if (!v) { toast("Incolla il token.", "error"); return; }
      try { localStorage.setItem(TOKEN_KEY, v); } catch (e) { toast("Impossibile salvare il token in questo browser.", "error"); return; }
      close(); updateAdminBar(); toast("Token salvato ✓ Ora «Salva modifiche» pubblica per tutti.", "ok");
    });
    actions.appendChild(cancel);
    if (getToken()) actions.appendChild(remove);
    actions.appendChild(ok);
    box.appendChild(actions);
    overlay.appendChild(box);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    input.focus();
  }

  function discardChanges() {
    state = loadState();
    dirty = false;
    renderAll();
    updateAdminBar();
    toast("Modifiche annullate", "ok");
  }

  // ---------- Dialoghi di conferma e messaggi ----------
  // buttons: [{ label, cls, onClick }] — il dialogo si chiude da solo al click.
  function showDialog(title, text, buttons) {
    var overlay = el("div", "modal-overlay");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    var box = el("div", "modal-box");
    box.appendChild(el("h3", null, escapeHTML(title)));
    box.appendChild(el("p", "muted small", escapeHTML(text)));
    var actions = el("div", "modal-actions modal-actions-wrap");
    function close() { overlay.remove(); }
    buttons.forEach(function (b) {
      var btn = el("button", "btn btn-sm " + (b.cls || "btn-ghost"), escapeHTML(b.label));
      btn.type = "button";
      btn.addEventListener("click", function () { close(); if (b.onClick) b.onClick(); });
      actions.appendChild(btn);
    });
    box.appendChild(actions);
    overlay.appendChild(box);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    var last = actions.lastElementChild;
    if (last) last.focus();
  }

  // Chiede conferma prima di eliminare qualcosa.
  function confirmDelete(what, onYes) {
    showDialog("Eliminare?", "Stai per eliminare " + what + ". Potrai annullare finché non salvi.", [
      { label: "Annulla", cls: "btn-ghost" },
      { label: "Elimina", cls: "btn-danger", onClick: onYes }
    ]);
  }

  var toastTimer = null;
  function toast(msg, kind) {
    var t = document.getElementById("admin-toast");
    if (!t) {
      t = el("div", "admin-toast");
      t.id = "admin-toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = "admin-toast show " + (kind === "error" ? "error" : "ok");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, kind === "error" ? 5000 : 2600);
  }

  // Aggiorna stato e pulsanti nella barra manager in alto.
  function updateAdminBar() {
    var status = document.getElementById("admin-status");
    var save = document.getElementById("admin-save");
    var discard = document.getElementById("admin-discard");
    if (!status || !save || !discard) return;
    var text = "Tutto salvato";
    if (dirty) text = "Modifiche non salvate";
    else if (publishStatus === "working") text = "Pubblicazione in corso…";
    else if (publishStatus === "ok") text = "Salvato e pubblicato";
    else if (publishStatus === "error") text = "Salvato qui, non pubblicato";
    else if (hasUnpublished()) text = "Salvato qui, non pubblicato";
    var unpublished = !dirty && publishStatus !== "working" && (publishStatus === "error" || hasUnpublished());
    status.textContent = text;
    status.className = "admin-status" + (dirty || unpublished ? " dirty" : "");
    save.textContent = unpublished ? "🚀 Pubblica" : "💾 Salva modifiche";
    save.disabled = !dirty && !unpublished;
    discard.disabled = !dirty;
  }

  window.addEventListener("beforeunload", function (e) {
    if (editMode && dirty) { e.preventDefault(); e.returnValue = ""; }
  });

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }

  // ---------- Reveal on scroll ----------
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("visible"); revealObserver.unobserve(e.target); }
    });
  }, { threshold: 0.12 });

  function observeReveals(root) {
    (root || document).querySelectorAll(".reveal:not(.observed)").forEach(function (n) {
      n.classList.add("observed");
      revealObserver.observe(n);
    });
  }

  // ---------- Foto: compressione lato client ----------
  function readAndCompress(file, maxDim, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        var canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function pickPhoto(maxDim, cb) {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = function () {
      if (input.files && input.files[0]) readAndCompress(input.files[0], maxDim, cb);
    };
    input.click();
  }

  function photoSlot(opts) {
    // opts: { wrapClass, label, defaultSrc, src, maxDim, onUpload, onRemove }
    var wrap = el("div", "ph" + (opts.wrapClass ? " " + opts.wrapClass : ""));
    wrap.dataset.label = opts.label || "Foto";
    var img = el("img");
    img.alt = "";
    img.loading = "lazy";
    img.src = opts.src || opts.defaultSrc || "";
    if (!opts.src) img.onerror = function () { img.remove(); };
    wrap.appendChild(img);
    if (editMode && opts.onUpload) {
      var up = el("button", "photo-edit-btn", "✎");
      up.type = "button";
      up.title = "Cambia foto";
      up.addEventListener("click", function () { pickPhoto(opts.maxDim || 1280, opts.onUpload); });
      wrap.appendChild(up);
    }
    if (editMode && opts.onRemove) {
      var rm = el("button", "photo-remove-btn", "✕");
      rm.type = "button";
      rm.title = "Elimina foto";
      rm.setAttribute("aria-label", "Elimina foto");
      rm.addEventListener("click", opts.onRemove);
      wrap.appendChild(rm);
    }
    return wrap;
  }

  // ---------- Hero ----------
  function renderHero() {
    var titleEl = document.getElementById("hero-title");
    var subEl = document.getElementById("hero-subtitle");
    if (editMode) {
      titleEl.innerHTML = "";
      var ti = el("textarea", "admin-input textarea");
      ti.value = state.hero.title;
      ti.style.fontFamily = "var(--font-head)";
      ti.style.fontSize = "28px";
      ti.style.textTransform = "uppercase";
      ti.addEventListener("input", function () { state.hero.title = ti.value; changed(); });
      titleEl.appendChild(ti);

      subEl.innerHTML = "";
      var si = el("textarea", "admin-input textarea");
      si.value = state.hero.subtitle;
      si.addEventListener("input", function () { state.hero.subtitle = si.value; changed(); });
      subEl.appendChild(si);
    } else {
      titleEl.innerHTML = state.hero.title.split("\n").map(escapeHTML).join("<br>");
      subEl.textContent = state.hero.subtitle;
    }
    var heroImg = document.getElementById("hero-bg-img");
    if (state.heroPhoto) heroImg.src = state.heroPhoto;
    var heroPh = document.getElementById("hero-bg-ph");
    var existingBtn = heroPh.querySelector(".photo-edit-btn");
    if (existingBtn) existingBtn.remove();
    if (editMode) {
      var upBtn = el("button", "photo-edit-btn", "✎");
      upBtn.type = "button";
      upBtn.title = "Cambia foto hero";
      upBtn.addEventListener("click", function () {
        pickPhoto(1920, function (dataUrl) { state.heroPhoto = dataUrl; changed(); renderHero(); });
      });
      heroPh.appendChild(upBtn);
    }
  }

  function escapeHTML(s) {
    var d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }

  // ---------- Servizi ----------
  function renderServices() {
    var ul = document.getElementById("services");
    ul.innerHTML = "";
    state.services.forEach(function (s, i) {
      var li = el("li");
      if (editMode) {
        li.className = "svc-edit-row";
        li.appendChild(inputFor(s, "name", "Nome servizio"));
        li.appendChild(inputFor(s, "desc", "Descrizione"));
        li.appendChild(inputFor(s, "price", "Prezzo"));
        var rm = el("button", "btn-delete", "Elimina");
        rm.type = "button";
        rm.title = "Elimina questo servizio";
        rm.addEventListener("click", function () {
          confirmDelete("il servizio «" + (s.name || "senza nome") + "»", function () {
            state.services.splice(i, 1); changed(); renderServices();
          });
        });
        li.appendChild(rm);
      } else {
        li.innerHTML =
          '<div><h3></h3><p></p></div><div class="svc-meta"><strong></strong></div>';
        li.querySelector("h3").textContent = s.name;
        li.querySelector("p").textContent = s.desc;
        li.querySelector(".svc-meta strong").textContent = s.price;
        staggerReveal(li, i);
      }
      ul.appendChild(li);
    });
  }

  function staggerReveal(node, i) {
    node.classList.add("reveal");
    node.style.transitionDelay = Math.min(i * 0.07, 0.5) + "s";
    return node;
  }

  function inputFor(obj, field, placeholder) {
    var input = el("input", "admin-input");
    input.value = obj[field];
    input.placeholder = placeholder;
    input.addEventListener("input", function () { obj[field] = input.value; changed(); });
    return input;
  }

  // ---------- Team ----------
  function renderTeam() {
    var wrap = document.getElementById("team-list");
    wrap.innerHTML = "";
    state.team.forEach(function (t, i) {
      var art = el("article");
      var slotWrap = el("div", "portrait tilt");
      slotWrap.style.position = "relative";
      slotWrap.appendChild(photoSlot({
        label: "Foto barbiere", defaultSrc: t.photoDefault, src: t.photo, maxDim: 900,
        onUpload: function (dataUrl) { t.photo = dataUrl; changed(); renderTeam(); }
      }));
      initTilt(slotWrap);
      art.appendChild(slotWrap);
      if (editMode) {
        art.appendChild(inputFor(t, "name", "Nome"));
        art.appendChild(inputFor(t, "role", "Ruolo"));
        var rm = el("button", "btn-delete btn-delete-block", "Elimina barbiere");
        rm.type = "button";
        rm.addEventListener("click", function () {
          confirmDelete("il barbiere «" + (t.name || "senza nome") + "»", function () {
            state.team.splice(i, 1); changed(); renderTeam();
          });
        });
        art.appendChild(rm);
      } else {
        art.appendChild(el("h3", null, escapeHTML(t.name)));
        art.appendChild(el("span", "role", escapeHTML(t.role)));
        staggerReveal(art, i);
      }
      wrap.appendChild(art);
    });
  }

  // ---------- Galleria / Instagram ----------
  function renderPhotoGrid(containerId, list, maxDim) {
    var wrap = document.getElementById(containerId);
    wrap.innerHTML = "";
    list.forEach(function (g, i) {
      var slot = photoSlot({
        label: "Foto", defaultSrc: g.photoDefault, src: g.photo, maxDim: maxDim,
        onUpload: function (dataUrl) { g.photo = dataUrl; changed(); renderPhotoGrid(containerId, list, maxDim); },
        onRemove: editMode ? function () {
          confirmDelete("questa foto", function () { list.splice(i, 1); changed(); renderPhotoGrid(containerId, list, maxDim); });
        } : null
      });
      slot.classList.add("tilt");
      initTilt(slot);
      if (!editMode) staggerReveal(slot, i);
      wrap.appendChild(slot);
    });
  }

  // ---------- Recensioni ----------
  function renderReviews() {
    var wrap = document.getElementById("reviews-list");
    wrap.innerHTML = "";
    state.reviews.forEach(function (r, i) {
      var card = el("figure", "card");
      if (editMode) {
        card.appendChild(inputFor(r, "stars", "★★★★★"));
        var ta = el("textarea", "admin-input textarea");
        ta.value = r.text;
        ta.addEventListener("input", function () { r.text = ta.value; changed(); });
        card.appendChild(ta);
        card.appendChild(inputFor(r, "name", "Nome cliente"));
        var rm = el("button", "btn-delete btn-delete-block", "Elimina recensione");
        rm.type = "button";
        rm.addEventListener("click", function () {
          confirmDelete("la recensione di «" + (r.name || "senza nome") + "»", function () {
            state.reviews.splice(i, 1); changed(); renderReviews();
          });
        });
        card.appendChild(rm);
      } else {
        card.appendChild(el("div", "stars", escapeHTML(r.stars)));
        card.appendChild(el("blockquote", null, "“" + escapeHTML(r.text) + "”"));
        card.appendChild(el("figcaption", null, "— " + escapeHTML(r.name)));
        staggerReveal(card, i);
      }
      wrap.appendChild(card);
    });
  }

  // ---------- Orari ----------
  function renderHours() {
    var ul = document.getElementById("hours");
    ul.innerHTML = "";
    var todayIdx = (new Date().getDay() + 6) % 7; // 0 = lunedì
    state.hours.forEach(function (h, i) {
      var li = el("li");
      if (i === todayIdx) li.classList.add("today");
      li.appendChild(el("span", null, escapeHTML(h.day)));
      if (editMode) {
        var input = el("input", "admin-input");
        input.style.maxWidth = "180px";
        input.style.textAlign = "right";
        input.value = h.time;
        input.addEventListener("input", function () { h.time = input.value; changed(); });
        li.appendChild(input);
      } else {
        li.appendChild(el("span", null, escapeHTML(h.time)));
      }
      ul.appendChild(li);
    });
  }

  // ---------- Contatti ----------
  function renderContact() {
    if (editMode) {
      var ina = document.getElementById("in-address");
      var inp = document.getElementById("in-phone");
      var ine = document.getElementById("in-email");
      ina.value = state.contact.address;
      inp.value = state.contact.phone;
      ine.value = state.contact.email;
      ina.oninput = function () { state.contact.address = ina.value; changed(); updateContactViews(); };
      inp.oninput = function () { state.contact.phone = inp.value; changed(); updateContactViews(); };
      ine.oninput = function () { state.contact.email = ine.value; changed(); updateContactViews(); };
    }
    updateContactViews();
  }

  function updateContactViews() {
    var c = state.contact;
    var telHref = "tel:" + c.phone.replace(/[^+\d]/g, "");
    var mailHref = "mailto:" + c.email;

    // L'indirizzo c'è sempre: se qualcuno lo svuota, si torna a quello di default.
    var addr = (c.address || "").trim() || DEFAULTS.contact.address;
    document.getElementById("view-address").textContent = addr;
    var mapsLink = document.getElementById("cta-maps");
    if (mapsLink) {
      mapsLink.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addr);
      document.getElementById("cta-maps-addr").textContent = addr;
    }
    // La mappa segue l'indirizzo (non mentre si digita nel pannello manager, per non ricaricarla a ogni tasto).
    var mapFrame = document.getElementById("map-frame");
    if (mapFrame && !editMode && addr !== DEFAULTS.contact.address) {
      var mapSrc = "https://www.google.com/maps?q=" + encodeURIComponent(addr) + "&output=embed";
      if (mapFrame.getAttribute("src") !== mapSrc) mapFrame.setAttribute("src", mapSrc);
    }
    var phoneLink = document.getElementById("view-phone-link");
    phoneLink.textContent = c.phone; phoneLink.href = telHref;
    var emailLink = document.getElementById("view-email-link");
    emailLink.textContent = c.email; emailLink.href = mailHref;

    document.getElementById("nav-call").href = telHref;
    document.getElementById("fab").href = telHref;
    document.getElementById("cta-call").href = telHref;
    document.getElementById("cta-call-num").textContent = c.phone;
    var waNum = c.phone.replace(/[^\d]/g, "");
    document.getElementById("cta-whatsapp").href = "https://wa.me/" + waNum;
    document.querySelectorAll('.hero-cta a[href^="tel:"]').forEach(function (a) { a.href = telHref; });
  }

  // ---------- Render completo ----------
  function renderAll() {
    renderHero();
    renderServices();
    renderTeam();
    renderPhotoGrid("gallery-list", state.gallery, 1280);
    renderReviews();
    renderHours();
    renderContact();
    document.querySelectorAll("[data-admin]").forEach(function (n) { n.hidden = !editMode; });
    document.querySelectorAll("[data-public]").forEach(function (n) { n.hidden = editMode; });
    observeReveals(document);
  }

  // ---------- Modalità manager ----------
  function setEditMode(v) {
    editMode = v;
    document.getElementById("admin-banner").hidden = !v;
    document.body.classList.toggle("is-admin", v);
    renderAll();
    updateAdminBar();
  }

  function initAdmin() {
    var modal = document.getElementById("admin-modal");
    var pwInput = document.getElementById("admin-password");
    var errorEl = document.getElementById("admin-error");

    document.getElementById("admin-open").addEventListener("click", function (e) {
      e.preventDefault();
      errorEl.hidden = true; pwInput.value = "";
      modal.hidden = false;
      pwInput.focus();
    });
    document.getElementById("admin-cancel").addEventListener("click", function () { modal.hidden = true; });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.hidden = true; });

    function tryLogin() {
      if (pwInput.value === ADMIN_PASSWORD) {
        try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) {}
        modal.hidden = true;
        setEditMode(true);
      } else {
        errorEl.hidden = false;
      }
    }
    document.getElementById("admin-login").addEventListener("click", tryLogin);
    pwInput.addEventListener("keydown", function (e) { if (e.key === "Enter") tryLogin(); });

    function leaveEditMode() {
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
      state = loadState();
      dirty = false;
      setEditMode(false);
    }
    document.getElementById("admin-exit").addEventListener("click", function () {
      if (!dirty) { leaveEditMode(); return; }
      showDialog("Modifiche non salvate", "Hai fatto delle modifiche che non hai ancora salvato. Cosa vuoi fare?", [
        { label: "Continua a modificare", cls: "btn-ghost" },
        { label: "Esci senza salvare", cls: "btn-danger", onClick: leaveEditMode },
        { label: "Salva ed esci", cls: "btn-accent", onClick: function () { if (saveNow()) leaveEditMode(); } }
      ]);
    });

    document.getElementById("admin-save").addEventListener("click", saveNow);
    document.getElementById("admin-publish-settings").addEventListener("click", showPublishSettings);
    document.getElementById("admin-discard").addEventListener("click", function () {
      showDialog("Annullare le modifiche?", "Tutto quello che hai cambiato dall'ultimo salvataggio andrà perso.", [
        { label: "No, continua", cls: "btn-ghost" },
        { label: "Sì, annulla modifiche", cls: "btn-danger", onClick: discardChanges }
      ]);
    });
    // Ctrl/Cmd + S salva, come in qualsiasi editor.
    document.addEventListener("keydown", function (e) {
      if (editMode && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) saveNow();
      }
    });

    // Dopo "Aggiungi" la nuova riga compare in fondo alla lista, già pronta da compilare.
    function focusNewRow(listSelector) {
      var last = document.querySelector(listSelector + " > :last-child");
      if (!last) return;
      var field = last.querySelector("input, textarea");
      last.scrollIntoView({ block: "center", behavior: "smooth" });
      if (field) { field.focus({ preventScroll: true }); field.select(); }
    }

    var addSvc = document.getElementById("add-service");
    if (addSvc) addSvc.addEventListener("click", function () {
      state.services.push({ name: "Nuovo servizio", desc: "Descrizione", price: "€0" });
      changed(); renderServices(); focusNewRow("#services");
    });
    var addTeam = document.getElementById("add-team");
    if (addTeam) addTeam.addEventListener("click", function () {
      state.counter++;
      state.team.push({ id: "team-" + state.counter, name: "Nuovo barbiere", role: "Barbiere", photoDefault: "", photo: null });
      changed(); renderTeam(); focusNewRow("#team-list");
    });
    var addGal = document.getElementById("add-gallery");
    if (addGal) addGal.addEventListener("click", function () {
      state.counter++;
      state.gallery.push({ id: "gal-" + state.counter, photoDefault: "", photo: null });
      changed(); renderPhotoGrid("gallery-list", state.gallery, 1280);
      toast("Foto aggiunta: premi ✎ per scegliere l'immagine", "ok");
    });
    var addRev = document.getElementById("add-review");
    if (addRev) addRev.addEventListener("click", function () {
      state.reviews.push({ name: "Cliente", stars: "★★★★★", text: "Nuova recensione" });
      changed(); renderReviews(); focusNewRow("#reviews-list");
    });

    try { if (sessionStorage.getItem(SESSION_KEY) === "1") setEditMode(true); } catch (e) {}
  }

  // ---------- Menu mobile ----------
  function initMenu() {
    var burger = document.getElementById("burger");
    var links = document.getElementById("nav-links");
    burger.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        links.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  function initYear() {
    document.getElementById("year").textContent = String(new Date().getFullYear());
  }

  // ---------- Effetti: nav allo scroll ----------
  function initNavScroll() {
    var nav = document.querySelector(".nav");
    function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 40); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ---------- Effetti: logo forbici che "taglia" all'avvio ----------
  function initLogoIntro() {
    document.querySelectorAll(".logo-scissors").forEach(function (svg) {
      svg.classList.add("intro");
      setTimeout(function () { svg.classList.remove("intro"); }, 1600);
    });
  }

  // ---------- Effetti: spotlight che segue il cursore nell'hero ----------
  function initHeroSpotlight() {
    var hero = document.querySelector(".hero");
    var spot = document.getElementById("hero-spotlight");
    if (!hero || !spot) return;
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%";
      var y = ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%";
      spot.style.setProperty("--mx", x);
      spot.style.setProperty("--my", y);
    });
  }

  // ---------- Effetti: tilt 3D sulle foto al passaggio del mouse ----------
  function initTilt(node) {
    if (!node || node.dataset.tiltBound) return;
    node.dataset.tiltBound = "1";
    node.addEventListener("pointermove", function (e) {
      var r = node.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      node.style.setProperty("--ry", (px * 14).toFixed(2) + "deg");
      node.style.setProperty("--rx", (py * -14).toFixed(2) + "deg");
    });
    node.addEventListener("pointerleave", function () {
      node.style.setProperty("--rx", "0deg");
      node.style.setProperty("--ry", "0deg");
    });
  }

  // ---------- Effetti: ripple al click sui pulsanti ----------
  function initRipple() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest(".btn, .btn-dashed");
      if (!btn) return;
      var r = btn.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 1.4;
      var span = document.createElement("span");
      span.className = "ripple";
      span.style.width = span.style.height = size + "px";
      span.style.left = (e.clientX - r.left - size / 2) + "px";
      span.style.top = (e.clientY - r.top - size / 2) + "px";
      btn.appendChild(span);
      span.addEventListener("animationend", function () { span.remove(); });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initMenu();
    initYear();
    renderAll();
    initAdmin();
    loadPublished();
    initNavScroll();
    initLogoIntro();
    initHeroSpotlight();
    initRipple();
  });
})();
