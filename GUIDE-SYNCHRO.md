# Synchroniser le Builder 40K entre plusieurs postes (OneDrive)

Le builder enregistre tes données dans un fichier `builder40k-sync.json` placé dans ton dossier OneDrive.
OneDrive recopie ce fichier sur tous tes postes. À chaque ouverture et à chaque modification, le builder
fusionne ses données avec celles du fichier : rien n'est perdu, la version la plus récente de chaque
liste, partie ou collection l'emporte.

Ça marche hors connexion : le fichier est sur le disque, OneDrive l'envoie dès que tu retrouves internet.

---

## Étape 1 — Activer OneDrive (une fois sur chaque poste)

1. Clique sur le bouton **Démarrer** de Windows, tape **OneDrive** et ouvre l'application.
2. Si une fenêtre de connexion s'affiche, saisis **ton adresse Hotmail** et ton mot de passe.
   - Si rien ne s'ouvre, regarde en bas à droite de l'écran, près de l'horloge : une icône de **nuage**.
     Clique dessus. Un nuage barré ou gris veut dire « pas connecté » : clique sur **Se connecter**.
3. Laisse les options proposées par défaut (Suivant, Suivant…). Si OneDrive propose de « sauvegarder
   tes dossiers » Bureau, Documents ou Images, tu peux répondre **Pas maintenant** : ce n'est pas nécessaire.
4. À la fin, un dossier **OneDrive** apparaît dans l'Explorateur de fichiers, dans la colonne de gauche
   (souvent nommé « OneDrive - Personnel »).

Quand le nuage près de l'horloge est blanc ou bleu, sans croix, OneDrive est prêt.

## Étape 2 — Créer le fichier sur le premier poste

Commence par **le poste qui a les données les plus complètes** (tes listes, parties et collection).

1. Ouvre le builder dans Chrome, comme d'habitude.
2. Sur l'accueil, colonne de gauche, en bas : encadré **Synchronisation**.
3. Clique sur **Créer le fichier**.
4. Dans la fenêtre qui s'ouvre, choisis à gauche le dossier **OneDrive**, garde le nom
   `builder40k-sync.json` et clique sur **Enregistrer**.
5. Si Chrome demande l'autorisation de modifier le fichier, clique sur **Modifier le fichier** (ou **Autoriser**).
6. L'encadré affiche « ✓ Synchronisé avec builder40k-sync.json ».

Attends une minute que OneDrive envoie le fichier (le nuage près de l'horloge montre deux flèches pendant l'envoi).

## Étape 3 — Relier les autres postes

Sur chacun des autres postes, une fois OneDrive activé (étape 1) :

1. Ouvre l'Explorateur de fichiers, dossier **OneDrive** : vérifie que `builder40k-sync.json` y est
   (il peut mettre une ou deux minutes à apparaître).
2. Ouvre le builder dans Chrome.
3. Encadré **Synchronisation** : clique sur **Utiliser un fichier existant**, puis **OK**.
4. Choisis `builder40k-sync.json` dans le dossier **OneDrive**, clique sur **Ouvrir**, puis autorise la modification.
5. Les données du poste et celles du fichier sont fusionnées : rien n'est effacé.

## Au quotidien

- **Tu n'as rien à faire** : le builder écrit dans le fichier à chaque modification, et relit le fichier
  quand tu reviens sur sa fenêtre.
- **Après un redémarrage de Chrome**, un bandeau « Synchronisation en pause » apparaît sur l'accueil :
  clique sur **Autoriser**. C'est une sécurité de Chrome, une fois par session.
- **Hors connexion** (tablette en partie) : joue normalement. De retour au wifi, OneDrive envoie le fichier
  tout seul ; sur un autre poste, ouvre le builder (ou reviens sur sa fenêtre) pour récupérer la partie.
- Si un poste ne voit pas encore une partie jouée ailleurs, c'est que OneDrive n'a pas fini de recopier
  le fichier : attends un peu, puis clique sur **Synchroniser maintenant**.

## En cas de souci

- **« Fichier introuvable »** : le fichier a été déplacé ou renommé. Clique sur **Choisir le fichier**
  et sélectionne-le à nouveau dans le dossier OneDrive.
- **Un fichier en double** du type `builder40k-sync-NOMDUPC.json` apparaît dans OneDrive : deux postes ont
  écrit en même temps. Ouvre l'accueil sur ce poste, encadré **Mes données** → **Importer**, choisis ce
  fichier en double et clique sur **Fusionner avec mes données**, puis supprime-le.
- **Revenir en arrière** : OneDrive garde l'historique des versions du fichier pendant 30 jours
  (clic droit sur le fichier → **Historique des versions**).
- L'**export manuel** (Mes données → Exporter) reste disponible comme sauvegarde de secours.
