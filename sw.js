/* =========================================================
   SERVICE WORKER — appli utilisable hors connexion
   Fichier généré par outils/maj-sw.py (ne pas modifier la liste à la main).
   Stratégie : le réseau d'abord (mises à jour automatiques quand le site
   change), la copie locale si pas de réseau ou réseau trop lent.
   Les listes et parties ne sont PAS ici : elles restent dans la mémoire
   du navigateur (localStorage) et ne sont jamais envoyées sur GitHub.
   ========================================================= */

const VERSION = "20261219-1420";
const CACHE = `builder40k-${VERSION}`;
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/armees.css",
  "css/style.css",
  "css/themes.css",
  "factions/adepta-sororitas.js",
  "factions/adeptus-astartes.js",
  "factions/adeptus-custodes.js",
  "factions/aeldari.js",
  "factions/blood-legions.js",
  "factions/catalog.js",
  "factions/chaos-daemons.js",
  "factions/chaos-space-marines.js",
  "factions/death-guard.js",
  "factions/emperors-children.js",
  "factions/leagues-of-votann.js",
  "factions/legions-of-excess.js",
  "factions/necrons.js",
  "factions/orks.js",
  "factions/thousand-sons.js",
  "factions/world-eaters.js",
  "factions/ynnari.js",
  "fonts/AlegreyaSans-Bold.ttf",
  "fonts/AlegreyaSans-Italic.ttf",
  "fonts/AlegreyaSans-Medium.ttf",
  "fonts/AlegreyaSans-Regular.ttf",
  "fonts/BigShoulders-Bold.ttf",
  "fonts/Cinzel-VariableFont_wght.ttf",
  "fonts/Oxanium-VariableFont_wght.ttf",
  "js/app.js",
  "js/armees.js",
  "js/army.js",
  "js/builder-ui.js",
  "js/builder.js",
  "js/codex.js",
  "js/collection.js",
  "js/companion.js",
  "js/config.js",
  "js/export.js",
  "js/glossary.js",
  "js/history.js",
  "js/home.js",
  "js/launch.js",
  "js/listview.js",
  "js/loader.js",
  "js/manoeuvres.js",
  "js/pwa.js",
  "js/regles-etendues.js",
  "js/scenarios.js",
  "js/screen.js",
  "js/setup.js",
  "js/storage.js",
  "js/sync.js",
  "js/ui.js",
  "regles/stratagemes-communs.js",
  "saisons/saison-2026.js",
  "saisons/2026/mises-en-place/RapidIngress-didia.webp",
  "saisons/2026/mises-en-place/RapidIngress-didib.webp",
  "saisons/2026/mises-en-place/RapidIngress-didic.webp",
  "saisons/2026/mises-en-place/RapidIngress-dipaa.webp",
  "saisons/2026/mises-en-place/RapidIngress-dipab.webp",
  "saisons/2026/mises-en-place/RapidIngress-dipac.webp",
  "saisons/2026/mises-en-place/RapidIngress-dipfa.webp",
  "saisons/2026/mises-en-place/RapidIngress-dipfb.webp",
  "saisons/2026/mises-en-place/RapidIngress-dipfc.webp",
  "saisons/2026/mises-en-place/RapidIngress-direa.webp",
  "saisons/2026/mises-en-place/RapidIngress-direb.webp",
  "saisons/2026/mises-en-place/RapidIngress-direc.webp",
  "saisons/2026/mises-en-place/RapidIngress-papaa.webp",
  "saisons/2026/mises-en-place/RapidIngress-papab.webp",
  "saisons/2026/mises-en-place/RapidIngress-papac.webp",
  "saisons/2026/mises-en-place/RapidIngress-parea.webp",
  "saisons/2026/mises-en-place/RapidIngress-pareb.webp",
  "saisons/2026/mises-en-place/RapidIngress-parec.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfpaa.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfpab.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfpac.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfpfa.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfpfb.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfpfc.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfrea.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfreb.webp",
  "saisons/2026/mises-en-place/RapidIngress-pfrec.webp",
  "saisons/2026/mises-en-place/RapidIngress-rerea.webp",
  "saisons/2026/mises-en-place/RapidIngress-rereb.webp",
  "saisons/2026/mises-en-place/RapidIngress-rerec.webp",
  "saisons/2026/mises-en-place/RapidIngress-thdia.webp",
  "saisons/2026/mises-en-place/RapidIngress-thdib.webp",
  "saisons/2026/mises-en-place/RapidIngress-thdic.webp",
  "saisons/2026/mises-en-place/RapidIngress-thpaa.webp",
  "saisons/2026/mises-en-place/RapidIngress-thpab.webp",
  "saisons/2026/mises-en-place/RapidIngress-thpac.webp",
  "saisons/2026/mises-en-place/RapidIngress-thpfa.webp",
  "saisons/2026/mises-en-place/RapidIngress-thpfb.webp",
  "saisons/2026/mises-en-place/RapidIngress-thpfc.webp",
  "saisons/2026/mises-en-place/RapidIngress-threa.webp",
  "saisons/2026/mises-en-place/RapidIngress-threb.webp",
  "saisons/2026/mises-en-place/RapidIngress-threc.webp",
  "saisons/2026/mises-en-place/RapidIngress-ththa.webp",
  "saisons/2026/mises-en-place/RapidIngress-ththb.webp",
  "saisons/2026/mises-en-place/RapidIngress-ththc.webp"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Fichier par fichier : un échec isolé ne bloque pas l'installation
    await Promise.all(FILES.map(f => cache.add(new Request(f, { cache: "reload" })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("builder40k-") && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fromNet = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    });
    // Réseau lent (club, salle de jeu) : la copie locale après 3 secondes
    const timeout = new Promise(resolve => setTimeout(resolve, 3000));
    try {
      const res = await Promise.race([fromNet, timeout]);
      if (res) return res;
    } catch (e) { /* hors connexion */ }
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    return fromNet.catch(() => (req.mode === "navigate" ? cache.match("index.html") : Response.error()));
  })());
});
