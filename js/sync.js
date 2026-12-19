/* =========================================================
   SYNCHRONISATION — un fichier partagé entre plusieurs postes
   (par exemple dans le dossier OneDrive), sans serveur.

   Principe :
   - les données sont découpées en éléments : chaque liste, chaque partie,
     la collection de chaque faction, les favorites, le shopping, les réglages ;
   - à chaque enregistrement, les éléments modifiés reçoivent la date du jour
     (Store.data.sync.stamps) et les éléments supprimés une « pierre tombale »
     (Store.data.sync.dead) pour que la suppression se propage ;
   - à la synchro, le builder lit le fichier, garde pour chaque élément la version
     la plus récente (la sienne ou celle du fichier), puis réécrit le fichier ;
   - le journal de peinture est fusionné (aucune entrée perdue).

   Le fichier choisi est retenu dans la mémoire du navigateur (IndexedDB).
   Chrome demande de réautoriser l'accès après un redémarrage : un bandeau le rappelle.
   ========================================================= */

const Sync = {
  EPOCH: "1970-01-01T00:00:00.000Z",
  SKIP: new Set(["version", "savedAt", "lists", "games", "collection", "settings", "sync"]),
  handle: null,        // fichier choisi (FileSystemFileHandle)
  status: "off",       // off | need-permission | ok | error | unsupported
  error: "",
  lastSync: null,      // date de la dernière synchro réussie
  lastFileTime: 0,     // date de modification du fichier lors de la dernière synchro
  cache: null,         // empreinte de chaque élément au dernier enregistrement
  merging: false,
  timer: null,

  supported() { return typeof window.showOpenFilePicker === "function" && typeof indexedDB !== "undefined"; },

  /* ---------- Découpage des données en éléments ---------- */

  units(d) {
    const m = {};
    (d.lists || []).forEach(l => { m[`list:${l.id}`] = l; });
    (d.games || []).forEach(g => { m[`game:${g.id}`] = g; });
    const c = d.collection || {};
    Object.entries(c.factions || {}).forEach(([f, v]) => { m[`coll:${f}`] = v; });
    if (c.favs) m["coll-favs"] = c.favs;
    if (c.shopping) m["shop"] = c.shopping;
    Object.keys(c).forEach(k => { if (!["factions", "favs", "shopping", "log"].includes(k)) m[`collx:${k}`] = c[k]; });
    if (d.settings) m["settings"] = d.settings;
    Object.keys(d).forEach(k => { if (!this.SKIP.has(k)) m[`top:${k}`] = d[k]; });
    return m;
  },

  // Reconstruit une sauvegarde à partir des éléments
  assemble(units, log, sync) {
    const d = { version: Store.VERSION, lists: [], games: [], settings: { scenarios: {} },
                collection: { factions: {}, log: log || [], favs: [], shopping: [] }, sync };
    Object.entries(units).forEach(([k, v]) => {
      const i = k.indexOf(":"), type = i < 0 ? k : k.slice(0, i), id = i < 0 ? "" : k.slice(i + 1);
      if (type === "list") d.lists.push(v);
      else if (type === "game") d.games.push(v);
      else if (type === "coll") d.collection.factions[id] = v;
      else if (type === "coll-favs") d.collection.favs = v;
      else if (type === "shop") d.collection.shopping = v;
      else if (type === "collx") d.collection[id] = v;
      else if (type === "settings") d.settings = v;
      else if (type === "top") d[id] = v;
    });
    return d;
  },

  // Date d'un élément qui n'a jamais été daté (anciennes données)
  innerDate(k, v) {
    if (k.startsWith("list:")) return v.updated || v.created || this.EPOCH;
    if (k.startsWith("game:")) return v.updated || v.date || this.EPOCH;
    return this.EPOCH;
  },

  meta(d) {
    if (!d.sync) d.sync = { stamps: {}, dead: {} };
    if (!d.sync.stamps) d.sync.stamps = {};
    if (!d.sync.dead) d.sync.dead = {};
    return d.sync;
  },

  // Empreintes de départ, et dates pour les éléments qui n'en ont pas encore
  baseline() {
    const d = Store.data, s = this.meta(d), u = this.units(d);
    this.cache = {};
    Object.entries(u).forEach(([k, v]) => {
      this.cache[k] = JSON.stringify(v);
      if (!s.stamps[k]) s.stamps[k] = this.innerDate(k, v);
    });
  },

  // Appelé par Store.save : date les éléments modifiés, enterre les supprimés
  onSave() {
    if (!this.cache || this.merging) return;
    const d = Store.data, s = this.meta(d), u = this.units(d), now = new Date().toISOString();
    Object.entries(u).forEach(([k, v]) => {
      const h = JSON.stringify(v);
      if (this.cache[k] !== h) { s.stamps[k] = now; delete s.dead[k]; this.cache[k] = h; }
    });
    Object.keys(this.cache).forEach(k => {
      if (u[k] === undefined) { s.dead[k] = now; delete s.stamps[k]; delete this.cache[k]; }
    });
    this.schedule();
  },

  /* ---------- Fusion ---------- */

  // local et remote : sauvegardes complètes. preferRemote : en cas d'égalité, le fichier l'emporte
  merge(local, remote, preferRemote) {
    const L = this.units(local), R = this.units(remote);
    const sl = this.meta(local), sr = this.meta(JSON.parse(JSON.stringify(remote)));
    const keys = new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(sl.dead), ...Object.keys(sr.dead)]);
    const out = {}, stamps = {}, dead = {};
    keys.forEach(k => {
      const tl = L[k] !== undefined ? (sl.stamps[k] || this.innerDate(k, L[k])) : (sl.dead[k] || "");
      const tr = R[k] !== undefined ? (sr.stamps[k] || this.innerDate(k, R[k])) : (sr.dead[k] || "");
      let useRemote = tr > tl || (tr === tl && preferRemote);
      if (tr === tl && L[k] !== undefined && R[k] === undefined && sr.dead[k] === undefined) useRemote = false;
      if (tr === tl && R[k] !== undefined && L[k] === undefined && sl.dead[k] === undefined) useRemote = true;
      const [v, t, isDead] = useRemote
        ? [R[k], tr, R[k] === undefined]
        : [L[k], tl, L[k] === undefined];
      if (isDead) { if (t) dead[k] = t; }
      else { out[k] = v; stamps[k] = t || this.EPOCH; }
    });
    // Journal de peinture : réunion des deux, sans doublon, par date
    const seen = new Set(), log = [];
    [...((local.collection || {}).log || []), ...((remote.collection || {}).log || [])].forEach(x => {
      const id = x.id || JSON.stringify(x);
      if (!seen.has(id)) { seen.add(id); log.push(x); }
    });
    log.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    return this.assemble(out, log, { stamps, dead });
  },

  // Remplace les données locales par la fusion, sans redater les éléments
  applyMerged(merged) {
    const before = JSON.stringify(this.units(Store.data));
    this.merging = true;
    Store.data = Store.normalize(merged);
    Store.save();
    this.merging = false;
    this.baseline();
    return before !== JSON.stringify(this.units(Store.data));
  },

  /* ---------- Fichier choisi, retenu dans IndexedDB ---------- */

  db() {
    return new Promise((ok, ko) => {
      const q = indexedDB.open("builder40k-sync", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("h");
      q.onsuccess = () => ok(q.result);
      q.onerror = () => ko(q.error);
    });
  },
  async idb(mode, fn) {
    const db = await this.db();
    return new Promise((ok, ko) => {
      const tx = db.transaction("h", mode), r = fn(tx.objectStore("h"));
      tx.oncomplete = () => ok(r && r.result);
      tx.onerror = () => ko(tx.error);
    });
  },
  saveHandle(h) { return this.idb("readwrite", s => (h ? s.put(h, "file") : s.delete("file"))); },
  loadHandle() { return this.idb("readonly", s => s.get("file")); },

  /* ---------- Démarrage ---------- */

  async init(app) {
    this.app = app;
    this.baseline();
    if (!this.supported()) { this.status = "unsupported"; return; }
    try { this.handle = await this.loadHandle(); } catch (e) { this.handle = null; }
    if (!this.handle) { this.status = "off"; return; }
    const perm = await this.handle.queryPermission({ mode: "readwrite" });
    if (perm === "granted") { await this.syncNow(); }
    else { this.status = "need-permission"; app.render(); }
    // Changements arrivés d'un autre poste pendant que le builder est ouvert
    window.addEventListener("focus", () => this.checkRemote());
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.checkRemote(); });
    setInterval(() => this.checkRemote(), 120000);
  },

  schedule() {
    if (this.status !== "ok") return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.syncNow(), 1500);
  },

  // Relit le fichier seulement s'il a changé depuis la dernière synchro
  async checkRemote() {
    if (this.status !== "ok" || !this.handle) return;
    try {
      const f = await this.handle.getFile();
      if (f.lastModified !== this.lastFileTime) await this.syncNow();
    } catch (e) { this.fail(e); }
  },

  async syncNow(preferRemote) {
    if (!this.handle || this.busy) return false;
    this.busy = true;
    try {
      const f = await this.handle.getFile();
      const text = await f.text();
      let changed = false;
      if (text.trim()) {
        const remote = Store.normalize(JSON.parse(text));
        changed = this.applyMerged(this.merge(Store.data, remote, preferRemote));
      }
      const w = await this.handle.createWritable();
      await w.write(JSON.stringify(Store.data));
      await w.close();
      this.lastFileTime = (await this.handle.getFile()).lastModified;
      this.lastSync = new Date();
      this.status = "ok"; this.error = "";
      if (changed) this.refresh();
      else if (this.app && this.app.state.screen === "home") this.app.render();
      return true;
    } catch (e) { this.fail(e); return false; }
    finally { this.busy = false; }
  },

  // Redessine l'écran après l'arrivée de données d'un autre poste
  refresh() {
    const app = this.app;
    if (!app) return;
    app.render();
    app.toast("Synchronisation : données mises à jour depuis un autre poste.");
  },

  fail(e) {
    if (e && e.name === "NotAllowedError") { this.status = "need-permission"; }
    else {
      this.status = "error";
      this.error = e && e.name === "NotFoundError" ? "Fichier introuvable : il a peut-être été déplacé ou renommé. Choisis-le à nouveau."
        : e instanceof SyntaxError ? "Le fichier de synchronisation est illisible (pas une sauvegarde du Builder 40K)."
        : `Erreur de synchronisation${e && e.message ? ` : ${e.message}` : ""}.`;
    }
    if (this.app) this.app.render();
  },

  /* ---------- Choix du fichier ---------- */

  pickerOpts: { types: [{ description: "Synchronisation Builder 40K", accept: { "application/json": [".json"] } }] },

  // Premier poste : crée le fichier avec les données de ce poste
  async create() {
    const h = await window.showSaveFilePicker({ ...this.pickerOpts, suggestedName: "builder40k-sync.json" });
    this.handle = h;
    await this.saveHandle(h);
    const w = await h.createWritable();
    await w.write("");
    await w.close();
    return this.syncNow(false);
  },

  // Autres postes : utilise le fichier existant (en cas d'égalité, le fichier l'emporte)
  async open() {
    const [h] = await window.showOpenFilePicker({ ...this.pickerOpts, multiple: false });
    if ((await h.requestPermission({ mode: "readwrite" })) !== "granted") throw Object.assign(new Error(), { name: "NotAllowedError" });
    this.handle = h;
    await this.saveHandle(h);
    return this.syncNow(true);
  },

  async allow() {
    if (!this.handle) return false;
    const p = await this.handle.requestPermission({ mode: "readwrite" });
    if (p !== "granted") { this.status = "need-permission"; return false; }
    return this.syncNow();
  },

  async stop() {
    this.handle = null;
    this.status = "off";
    this.lastSync = null;
    await this.saveHandle(null);
  },

  /* ---------- Affichage (accueil, encadré « Mes données ») ---------- */

  banner() {
    if (this.status !== "need-permission") return "";
    return `<div class="sync-banner"><b>Synchronisation en pause</b><span>Chrome demande de réautoriser l'accès au fichier.</span>
      <button class="btn btn-primary btn-s" data-action="syncAllow">Autoriser</button></div>`;
  },

  box() {
    const h = this.handle, name = h ? UI.esc(h.name) : "";
    let body;
    if (this.status === "unsupported") body = `<p class="muted">La synchronisation demande Chrome ou Edge sur ordinateur.</p>`;
    else if (!h) body = `<p class="muted">Garde tes données identiques sur tous tes postes grâce à un fichier partagé (dossier OneDrive par exemple).</p>
      <div class="data-btns"><button class="btn btn-s" data-action="syncCreate" title="Premier poste : crée le fichier avec les données de ce poste">Créer le fichier</button>
        <button class="btn btn-s" data-action="syncOpen" title="Autres postes : utilise le fichier déjà créé">Utiliser un fichier existant</button></div>`;
    else if (this.status === "need-permission") body = `<p class="warn">En pause : accès au fichier à réautoriser.</p>
      <div class="data-btns"><button class="btn btn-primary btn-s" data-action="syncAllow">Autoriser</button><button class="btn btn-s" data-action="syncStop">Arrêter</button></div>`;
    else if (this.status === "error") body = `<p class="warn">${UI.esc(this.error)}</p>
      <div class="data-btns"><button class="btn btn-s" data-action="syncNow">Réessayer</button><button class="btn btn-s" data-action="syncOpen">Choisir le fichier</button><button class="btn btn-s" data-action="syncStop">Arrêter</button></div>`;
    else body = `<p class="ok-txt">✓ Synchronisé avec <b>${name}</b>${this.lastSync ? ` · ${this.lastSync.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : ""}</p>
      <div class="data-btns"><button class="btn btn-s" data-action="syncNow">Synchroniser maintenant</button><button class="btn btn-s" data-action="syncStop">Arrêter</button></div>`;
    return `<div class="data-box sync-box"><h3>Synchronisation</h3>${body}</div>`;
  }
};

/* Import d'une sauvegarde : fusionner ou remplacer (action importApply dans js/home.js) */
Overlays.importChoice = function (app) {
  const d = app.state.pendingImport;
  if (!d) return "";
  const figs = Object.values((d.collection || {}).factions || {}).reduce((n, f) => n + Object.values(f).reduce((m, r) => m + (r.owned || 0), 0), 0);
  return this.wrap(`<div class="ov-head"><h2>Importer une sauvegarde</h2><button class="btn btn-s" data-action="closeOverlay">Annuler</button></div>
    <p>Cette sauvegarde contient ${d.lists.length} liste(s), ${d.games.length} partie(s)${figs ? ` et une collection de ${figs} figurines` : ""}.</p>
    <div class="imp-choice">
      <button class="imp-opt" data-action="importApply" data-arg="merge"><b>Fusionner avec mes données</b>
        <span>Rien n'est effacé : les listes et parties des deux côtés sont gardées ; pour un même élément, la version la plus récente l'emporte.</span></button>
      <button class="imp-opt" data-action="importApply" data-arg="replace"><b>Remplacer toutes mes données</b>
        <span>Les listes, parties, collection et réglages de ce poste sont remplacés par ceux de la sauvegarde.</span></button>
    </div>`, "ov-narrow");
};

const SyncActions = {
  async syncCreate() {
    try { if (await Sync.create()) this.toast("Fichier de synchronisation créé avec les données de ce poste."); }
    catch (e) { if (e.name !== "AbortError") Sync.fail(e); }
    this.render();
  },
  async syncOpen() {
    if (!confirm("Utiliser un fichier de synchronisation existant ?\nTes données de ce poste seront fusionnées avec celles du fichier : rien n'est effacé, et en cas de doute la version du fichier l'emporte.")) return;
    try { if (await Sync.open()) this.toast("Synchronisation activée : données fusionnées avec le fichier."); }
    catch (e) { if (e.name !== "AbortError") Sync.fail(e); }
    this.render();
  },
  async syncAllow() {
    try { if (await Sync.allow()) this.toast("Synchronisation reprise."); } catch (e) { Sync.fail(e); }
    this.render();
  },
  async syncNow() {
    if (Sync.status === "error" && Sync.handle) Sync.status = "ok";
    if (await Sync.syncNow()) this.toast("Synchronisé.");
    this.render();
  },
  async syncStop() {
    if (!confirm("Arrêter la synchronisation sur ce poste ? Tes données restent sur ce poste et dans le fichier.")) return;
    await Sync.stop();
    this.render();
  }
};
