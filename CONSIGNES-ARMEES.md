# Ajouter une armée « règles seules » (un fil par armée)

But : rendre consultables les règles d'armée, détachements, optimisations et stratagèmes d'une armée, avant et pendant une partie, sans ses fiches d'unités.

## Fichiers touchés par un fil d'armée

1. `factions/<id>.js` — les données de l'armée (nouveau fichier).
2. `factions/catalog.js` — une ligne dans `RefCatalog`.
3. `css/themes.css` — seulement si l'armée a un thème à elle (facultatif).

Le moteur (`js/armees.js`, `js/codex.js`) n'a pas à changer.

## Identifiant

Nom de l'armée en minuscules, tirets à la place des espaces, sans apostrophe ni accent :
« Space Marines » → `space-marines`, « T'au Empire » → `tau-empire`, « Adepta Sororitas » → `adepta-sororitas`.
Il doit correspondre au nom de la liste des armées (`AllFactions` dans `js/config.js`) pour que l'armée adverse choisie au lancement d'une partie soit reconnue.

## Ligne du catalogue

```js
const RefCatalog = [
  { id: "space-marines", name: "Space Marines", file: "space-marines" }
];
```
`color` est facultatif (sinon la couleur de la liste des armées).

## Fichier de données

Même format qu'une faction complète, sans `units` :

```js
Factions.register({
  id: "space-marines",
  name: "Space Marines",
  keyword: "Adeptus Astartes",
  armyRules: [
    { id: "oath-of-moment", name: "…", nameEn: "Oath of Moment", text: ["…"] }
  ],
  detachments: [
    {
      id: "gladius-task-force", name: "Gladius Task Force",
      cost: 2,                                  // points de détachement (obligatoire)
      dispositions: ["take-and-hold"],
      rule: { name: "…", text: ["…"] },
      enhancements: [
        { id: "…", name: "…", cost: 15, kind: "optimisation", requires: [["Adeptus Astartes"]], text: "…" }
      ],
      stratagems: [
        { id: "…", name: "…", cp: 1, type: "Tactique de Bataille",
          moments: [{ tour: "adversaire", phase: "tir" }],
          quand: "…", cible: "…", effet: "…" }
      ]
    }
  ]
});
```

`cost` et `dispositions` comptent : au lancement d'une partie, les détachements cochés pour l'adversaire sont limités par les points de détachement du format, et ils fixent sa disposition (donc les missions). `exclusiveGroup` (même valeur sur deux détachements) empêche de les prendre ensemble.

Les `moments` comptent aussi : c'est avec eux que le panneau « Adversaire » montre, en partie, les stratagèmes que l'adversaire peut jouer maintenant. `tour` est vu du côté de l'armée saisie (« vous » = le tour de cette armée).

## PC donnés par le Seigneur de Guerre (armées complètes)

Une aptitude d'unité (ou une optimisation) qui dit « au début du round, si cette figurine est votre Seigneur de Guerre, gagnez 1 PC » reçoit `warlordCP: true` :

```js
abilities: [
  { name: "…", warlordCP: true, text: "Au début du round de bataille, si cette figurine est votre Seigneur de Guerre, vous gagnez 1 PC." }
]
```

Si c'est une aptitude de faction partagée par plusieurs fiches (ex. Strategic Commander, mise à jour de décembre 2026), la mettre une seule fois dans `armyRules` avec `warlordCP: true`, et citer son id dans le `armyRules` de chaque fiche concernée :

```js
armyRules: [
  { id: "strategic-commander", name: "Strategic Commander", warlordCP: true, text: ["…"] }
],
// dans chaque fiche concernée :
armyRules: ["thrill-seekers", "strategic-commander"]
```

(pris en charge par `js/regles-etendues.js`).

Le compagnon ajoute alors ce PC tout seul au début de chaque round (+1 au total, même avec plusieurs sources), et l'inscrit au journal. Règle de décembre 2026 : pas de PC tant que le Seigneur de Guerre est détruit (marqué ✕ dans « Mon armée ») ; le journal l'indique.

## Plus tard : passer à une armée complète

Ajouter `units` au fichier et déplacer la ligne de `RefCatalog` vers `FactionCatalog` (avec `available: true`).

## Hors connexion

Après l'ajout d'un fichier, `python outils/maj-sw.py` met à jour `sw.js` (facultatif : le fichier est de toute façon gardé dès sa première ouverture en ligne).
