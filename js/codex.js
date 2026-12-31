/* =========================================================
   CONSULTER — cartes d'unités, détachements, missions et
   stratagèmes, sans créer de liste ni lancer de partie.
   Les armées viennent de js/armees.js : factions complètes
   (unités + détachements) et armées « règles seules »
   (détachements, optimisations, stratagèmes), favorites en tête.
   ========================================================= */

const CodexTabs = [
  { id: "units", label: "Unités" },
  { id: "dets", label: "Détachements" },
  { id: "prim", label: "Missions primaires" },
  { id: "maps", label: "Cartes" },
  { id: "sec", label: "Missions secondaires" },
  { id: "core", label: "Stratagèmes de base" }
];

/* Comparateur : jusqu'à 4 fiches, d'une ou plusieurs armées.
   app.state.compare = [ { fid, uid, ctx } ] — chaque fiche garde le contexte de son armée,
   et la liste survit aux changements d'armée dans « Consulter ». */
const Compare = {
  max: 4,
  list(app) { return app.state.compare || (app.state.compare = []); },
  has(app, fid, uid) { return this.list(app).some(x => x.fid === fid && x.uid === uid); },

  tab(app) {
    const L = this.list(app).filter(x => Builder.unit(x.ctx, x.uid));
    if (!L.length) return `<div class="cx-scroll"><div class="empty">
      <p>Aucune fiche à comparer. Dans l'onglet Unités, touche « Comparer » sur une fiche (4 au maximum, d'armées différentes si tu veux).</p>
      <button class="btn btn-primary" data-action="codexTab" data-arg="units">Choisir des unités</button></div></div>`;
    const cols = L.map((x, i) => {
      const a = Armies.get(x.fid), u = Builder.unit(x.ctx, x.uid);
      return `<div class="cmp-col" style="--accent:${a ? a.color : "var(--accent)"}">
        <div class="cmp-h"><span class="cmp-fac">${UI.esc(a ? a.name : x.fid)}</span>
          <button class="btn btn-s" data-action="cmpMove" data-arg="${i}|-1" ${i ? "" : "disabled"} aria-label="Vers la gauche">‹</button>
          <button class="btn btn-s" data-action="cmpMove" data-arg="${i}|1" ${i < L.length - 1 ? "" : "disabled"} aria-label="Vers la droite">›</button>
          <button class="btn btn-s" data-action="cmpRemove" data-arg="${i}" aria-label="Retirer de la comparaison">✕</button></div>
        <div class="cmp-card">${BuilderUI.card(x.ctx, u, null, true)}</div></div>`;
    }).join("");
    const more = L.length < this.max ? `<button class="btn btn-s" data-action="codexTab" data-arg="units">+ Ajouter une unité</button>` : "";
    return `<div class="cmp-bar"><span class="muted">${L.length} fiche${L.length > 1 ? "s" : ""} sur ${this.max}</span>${more}
        <button class="btn btn-s" data-action="cmpClear">Tout retirer</button></div>
      <div class="cmp-grid cmp-n${L.length}">${cols}</div>`;
  }
};

const Codex = {
  async load(app, factionId) {
    // Armée demandée si elle a des données, sinon la première de la liste (favorites en tête)
    const army = [Armies.get(factionId)].concat(Armies.ordered()).find(a => a && a.level !== "vide");
    const faction = await Armies.load(army.id, { theme: true });
    const ctx = { faction, isCodex: true, toast: m => app.toast(m),
                  state: { units: [], points: 2000, detachments: faction.detachments.map(d => d.id), collapsed: {} } };
    await Loader.loadExtras(ctx);
    const prev = app.state.codex || {};
    // Armée sans fiches d'unités : on ouvre ses détachements
    const tab = prev.tab === "units" && army.level !== "complete" ? "dets" : (prev.tab || "units");
    app.state.codex = { tab, factionId: army.id, ctx, unit: null, det: null };
    document.documentElement.style.setProperty("--accent", army.color);
  },

  tabsBar(c) {
    const a = Armies.get(c.factionId);
    const pick = (c.tab === "units" || c.tab === "dets") && a
      ? `<button class="btn cx-fac-btn" style="--fc:${a.color}" data-action="openArmyPicker" data-arg="codex" title="Changer d'armée">
          <span class="ap-dot"></span><span class="cx-fac-name">${UI.esc(a.name)}</span>${Armies.isFav(a.id) ? '<span class="ap-star-s">★</span>' : ""}<span class="chev-r">▾</span></button>` : "";
    const nCmp = Compare.list(App).length;
    const tabs = CodexTabs.concat(nCmp ? [{ id: "compare", label: `Comparer <span class="cf-n">${nCmp}</span>` }] : []);
    return `<div class="cx-bar">
      <div class="seg cx-tabs">${tabs.map(t => `<button class="${c.tab === t.id ? "is-on" : ""}" data-action="codexTab" data-arg="${t.id}">${t.label}</button>`).join("")}</div>
      ${(c.tab === "units" || c.tab === "dets") ? this.favBar(c) : ""}${pick}
    </div>`;
  },

  // Armées favorites, en accès direct (même principe que la collection)
  favBar(c) {
    const favs = Armies.favs().map(id => Armies.get(id)).filter(a => a && a.level !== "vide");
    if (!favs.length || (favs.length === 1 && favs[0].id === c.factionId)) return "";
    return `<nav class="co-favs cx-favs" aria-label="Armées favorites">${favs.map(a => `<button class="co-fav ${a.id === c.factionId ? "is-on" : ""}"
        style="--fc:${a.color}" data-action="codexFaction" data-arg="${a.id}" ${a.id === c.factionId ? 'aria-current="true"' : ""}>★ ${UI.esc(a.name)}</button>`).join("")}</nav>`;
  },

  unitsTab(app, c) {
    const ctx = c.ctx;
    const units = Builder.allUnits(ctx);
    if (!units.length) {
      const a = Armies.get(c.factionId);
      return `<div class="cx-scroll"><div class="empty">
        <p>${UI.esc(a ? a.name : "Cette armée")} : pas encore de fiches d'unités, seulement ses détachements et stratagèmes.</p>
        <div class="data-btns"><button class="btn btn-primary" data-action="codexTab" data-arg="dets">Voir ses détachements</button>
        <button class="btn" data-action="openArmyPicker" data-arg="codex">Choisir une autre armée</button></div></div></div>`;
    }
    const kw = KwFilter.get(app, "codex", c.factionId);
    const shown = KwFilter.apply(units, kw);
    const sel = Builder.unit(ctx, c.unit) || shown[0] || units[0];
    c.unit = sel.id;
    const list = KwFilter.control(app, "codex", c.factionId, units, ctx.faction) + UnitCategories.map(cat => {
      const us = shown.filter(u => u.category === cat.id);
      if (!us.length) return "";
      return `<h3 class="cx-cat">${UI.esc(cat.label)}</h3>` + us.map(u => `<button class="cx-item ${u.id === sel.id ? "is-on" : ""}"
        data-action="codexUnit" data-arg="${u.id}">${UI.esc(u.name)}${Compare.has(app, c.factionId, u.id) ? ' <i class="cmp-mark" title="Dans la comparaison">⇄</i>' : ""}${u._faction ? `<small>${UI.esc(u._faction)}</small>` : ""}<span>${u.sizes[0].costs[0].pts}</span></button>`).join("");
    }).join("");
    return `<div class="cx-split"><aside class="cx-list" data-pane="cx-list">${list}</aside>
      <article class="b-detail cx-detail cx-col">${this.cmpToggle(app, c, sel)}${BuilderUI.card(ctx, sel, null, true)}</article></div>`;
  },

  // Bouton « Comparer » au-dessus de la fiche
  cmpToggle(app, c, u) {
    const on = Compare.has(app, c.factionId, u.id), n = Compare.list(app).length;
    return `<div class="cmp-tool">
      <button class="btn btn-s ${on ? "is-on" : ""}" data-action="cmpToggle" data-arg="${u.id}" aria-pressed="${on}">⇄ ${on ? "Dans la comparaison" : "Comparer"}</button>
      ${n ? `<button class="btn btn-s" data-action="codexTab" data-arg="compare">Voir la comparaison (${n})</button>` : `<span class="muted">Jusqu'à ${Compare.max} fiches, d'armées différentes si tu veux</span>`}</div>`;
  },

  // Liste à gauche : règles d'armée, tous les stratagèmes, puis chaque détachement
  detsTab(app, c) {
    const f = c.ctx.faction, ds = f.detachments;
    const hasRules = (f.armyRules || []).length > 0;
    const extra = [hasRules && "__rules", ds.length > 1 && "__strats"].filter(Boolean);
    if (!ds.length && !hasRules) return `<div class="cx-scroll"><p class="hint">Aucun détachement saisi pour cette armée.</p></div>`;
    const ids = extra.concat(ds.map(d => d.id));
    if (!ids.includes(c.det)) c.det = ds.length ? ds[0].id : extra[0];
    const item = (id, label, aside) => `<button class="cx-item ${c.det === id ? "is-on" : ""}" data-action="codexDet" data-arg="${id}">${label}${aside ? `<span>${aside}</span>` : ""}</button>`;
    const nStrats = ds.reduce((n, d) => n + (d.stratagems || []).length, 0);
    const list = (hasRules ? item("__rules", "Règles d'armée", (f.armyRules || []).length) : "") +
      (ds.length > 1 ? item("__strats", "Tous les stratagèmes", nStrats) : "") +
      (extra.length ? `<h3 class="cx-cat">Détachements</h3>` : "") +
      ds.map(d => item(d.id, UI.esc(d.name), `${(d.dispositions || []).map(UI.dot).join("")} ${d.cost != null ? `${d.cost} pt${d.cost > 1 ? "s" : ""}` : ""}`)).join("");
    let detail;
    if (c.det === "__rules") detail = Armies.rulesHtml(f);
    else if (c.det === "__strats") detail = Armies.allStratsHtml(f);
    else detail = UI.detachmentDetail(ds.find(d => d.id === c.det), f, app);
    return `<div class="cx-split"><aside class="cx-list" data-pane="cx-list">${list}</aside>
      <article class="det-detail cx-detail" data-pane="cx-det">${detail}</article></div>`;
  },

  primTab() {
    return `<div class="cx-scroll" data-pane="cx-prim">${DispositionOrder.map(d => `<section class="cx-group">
        <h2>${UI.dispoChip(d)} <span class="muted">ma disposition</span></h2>
        <div class="cx-grid">${Object.keys(Missions).filter(n => Missions[n].disposition === d)
          .map(n => `<div class="cx-mcard">${MissionCard.render(n, { who: `contre ${Dispositions[Missions[n].opponent].name}` })}
            <button class="btn btn-s cx-map-btn" data-action="codexMaps" data-arg="${d}|${Missions[n].opponent}">Voir les cartes</button></div>`).join("")}</div>
      </section>`).join("")}</div>`;
  },

  // Cartes de mise en place selon les deux dispositions (mêmes images et même visionneuse qu'en partie)
  mapsTab(app) {
    const M = app.state.codexMaps || (app.state.codexMaps = { me: DispositionOrder[0], opp: DispositionOrder[0] });
    const row = (side, label) => `<div class="field"><span class="field-label">${label}</span>
      <div class="dispo-options cx-map-dispos">${DispositionOrder.map(id => `<button class="dispo-btn ${M[side] === id ? "is-selected" : ""}" style="--dispo:${Dispositions[id].color}"
        data-action="codexMapDispo" data-arg="${side}|${id}" aria-pressed="${M[side] === id}">${UI.esc(Dispositions[id].name)}</button>`).join("")}</div></div>`;
    const maps = Deployments.configs().map((c, i) => {
      const n = i + 1, file = Deployments.file(M.me, M.opp, n), alt = Deployments.altFile(M.me, M.opp, n);
      const name = Deployments.name(M.me, M.opp, n);
      return `<figure class="cx-map"><figcaption>${UI.esc(name)}</figcaption><div class="dp-img">
        <img src="${UI.esc(file)}" alt="${UI.esc(name)}" data-action="codexMapFull" data-arg="${n}" title="Ouvrir en grand"
          onerror="if(!this.dataset.alt){this.dataset.alt=1;this.src='${UI.esc(alt)}'}else{this.hidden=true;this.nextElementSibling.hidden=false}">
        <p class="dp-missing" hidden>Image introuvable : <b>${UI.esc(file)}</b></p></div></figure>`;
    }).join("");
    return `<div class="cx-scroll" data-pane="cx-maps"><div class="cx-map-pick">${row("me", "Ma disposition")}${row("opp", "Disposition adverse")}</div>
      <p class="cx-map-info">Ma mission : <b>${UI.esc(Scenarios.get(M.me, M.opp) || "—")}</b> · Mission adverse : <b>${UI.esc(Scenarios.get(M.opp, M.me) || "—")}</b>
        <span class="hint">Touche une carte pour l'ouvrir en grand, la pivoter et zoomer.</span></p>
      <div class="cx-maps">${maps}</div></div>`;
  },

  secTab() {
    const tac = v => v != null && typeof v === "object" ? v.tactique : v;
    return `<div class="cx-scroll" data-pane="cx-sec"><div class="cx-grid">${(Season.secondaries || []).map(s => {
      const blocks = s.scoring.map(b => {
        const lines = b.lines.filter(l => tac(l.pts) != null);
        if (!lines.length) return "";
        return `<div class="mc-block"><div class="mc-round">${MissionCard.roundLabel(b.round)}</div>
          <div class="mc-when"><b>Quand :</b> ${UI.esc(b.quand)}</div>
          ${lines.map(l => `<div class="mc-line ${l.or ? "is-or" : ""} ${l.bonus ? "is-bonus" : ""}">${l.or ? '<span class="mc-tag">ou</span>' : l.bonus ? '<span class="mc-tag">+</span>' : ""}
            <span class="mc-text">${UI.fmt(l.text)}</span><span class="mc-pts">${l.bonus ? "+" : ""}${tac(l.pts)} PdV${l.per ? "<small>chacune</small>" : ""}</span></div>`).join("")}</div>`;
      }).join("");
      const max = tac(s.scoring.flatMap(b => b.lines).map(l => l.max).find(m => m != null));
      const a = s.action;
      return `<div class="mcard cx-sec"><header class="mc-head"><h2>${UI.esc(s.name)}</h2>${max != null ? `<div class="mc-sub muted">Maximum ${max} PdV</div>` : ""}</header>
        <div class="mc-body">${s.onDraw ? `<div class="mc-note"><b>À la pioche :</b> ${UI.fmt(s.onDraw)}</div>` : ""}
          ${s.rule ? `<div class="mc-note">${UI.fmt(s.rule)}</div>` : ""}${s.note ? `<div class="mc-note">${UI.fmt(s.note)}</div>` : ""}${blocks}
          ${a ? `<div class="mc-action"><div class="mc-action-h">Action : ${UI.esc(a.name)}</div><dl>
            <dt>S'entreprend</dt><dd>${UI.fmt(a.start)}</dd><dt>Unités</dt><dd>${UI.fmt(a.units)}</dd>
            <dt>S'accomplit</dt><dd>${UI.fmt(a.complete)}</dd><dt>Effet</dt><dd>${UI.fmt(a.effect)}</dd></dl></div>` : ""}</div></div>`;
    }).join("")}</div></div>`;
  },

  coreTab() {
    return `<div class="cx-scroll" data-pane="cx-core"><div class="card-grid strat-grid">${CoreStratagems.map(UI.stratagem).join("")}</div></div>`;
  }
};

Screens.codex = {
  body(app) {
    const c = app.state.codex;
    if (!c) return `<section class="screen"><p class="hint">Chargement…</p></section>`;
    if (c.tab === "compare" && !Compare.list(app).length) c.tab = "units";
    const tab = { units: Codex.unitsTab, dets: Codex.detsTab, prim: Codex.primTab, maps: Codex.mapsTab, sec: Codex.secTab, core: Codex.coreTab,
                  compare: (app) => Compare.tab(app) }[c.tab];
    return `<section class="screen screen-codex">${Codex.tabsBar(c)}${tab.call(Codex, app, c)}</section>`;
  },
  actions() { return ""; },
  back() { return { label: "Retour à l'accueil", action: "goHome" }; }
};

const CodexActions = {
  async openCodex() {
    // Dernière armée consultée, sinon la 1re favorite, sinon la faction de la dernière liste
    const fav = Armies.ordered().find(a => Armies.isFav(a.id) && a.level !== "vide");
    const fid = (this.state.codex && this.state.codex.factionId) || (fav && fav.id) ||
      (Store.data.lists[0] && Store.data.lists[0].factionId) || "emperors-children";
    try { await Codex.load(this, fid); } catch (e) { this.toast("Impossible de charger la faction."); return; }
    this.state.screen = "codex";
    this.render({ resetScroll: true });
  },
  codexTab(id) { this.state.codex.tab = id; this.render({ resetScroll: true }); },
  async codexFaction(id) {
    try { await Codex.load(this, id); }
    catch (e) { this.toast(`Le fichier de l'armée est introuvable ou contient une erreur.`); return; }
    this.render({ resetScroll: true });
  },
  // Cartes : depuis une mission primaire, choix des dispositions, plein écran
  codexMaps(arg) {
    const [me, opp] = arg.split("|");
    this.state.codexMaps = { me, opp };
    this.state.codex.tab = "maps";
    this.render({ resetScroll: true });
  },
  codexMapDispo(arg) {
    const [side, id] = arg.split("|");
    this.state.codexMaps[side] = id;
    this.render();
  },
  codexMapFull(n) {
    const { me, opp } = this.state.codexMaps;
    DeployViewer.open(Deployments.file(me, opp, Number(n)),
      `${Dispositions[me].name} / ${Dispositions[opp].name} — ${Deployments.name(me, opp, Number(n))}`, Deployments.altFile(me, opp, Number(n)));
  },

  codexUnit(id) { this.state.codex.unit = id; this.render(); },

  // Comparateur
  cmpToggle(uid) {
    const c = this.state.codex, L = Compare.list(this);
    const i = L.findIndex(x => x.fid === c.factionId && x.uid === uid);
    if (i >= 0) L.splice(i, 1);
    else if (L.length >= Compare.max) { this.toast(`${Compare.max} fiches au maximum : retire-en une dans l'onglet Comparer.`); return; }
    else L.push({ fid: c.factionId, uid, ctx: c.ctx });
    this.render();
  },
  cmpRemove(i) { Compare.list(this).splice(Number(i), 1); this.render(); },
  cmpMove(arg) {
    const [i, d] = arg.split("|").map(Number), L = Compare.list(this), j = i + d;
    if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    this.render();
  },
  cmpClear() { this.state.compare = []; this.state.codex.tab = "units"; this.render({ resetScroll: true }); },
  codexDet(id) { this.state.codex.det = id; this.render({ resetPane: "cx-det" }); }
};
