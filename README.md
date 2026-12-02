# 🌍 Open World 3D — Aventure

Jeu 3D open-world dans le navigateur (Three.js), pensé pour tourner à **60 FPS**.

## 🎮 Jouer

**Aucune installation, aucun serveur requis** : `index.html` est un fichier unique et autonome (Three.js intégré). Double-cliquez dessus, ou jouez en ligne via GitHub Pages.

## 🗺️ La carte

- **Ville** : 16 bâtiments tous différents et détaillés (tours vitrées avec antennes et balcons, maisons à toits en pente avec cheminées, immeubles avec bandes colorées, boutiques à auvents) + rues, lampadaires, trafic
- **Plage** : sable, parasols colorés, serviettes et ballons, le long de la baie
- **2 gares « ultra-réalistes »** (verrières, horloges, bancs, panneaux) reliées par une **ligne de train** circulaire — train détaillé (nez incliné, phares, pantographe, bogies) **conduisible en gare** !
- **Aéroport** : terminal **explorable**, tour de contrôle, **Boeing 737** détaillé ( réacteurs, winglets, livery bleu ) pilotable en vol libre
- **Zoo** clôturé : éléphants, girafes, lion, zèbres, singe, étang
- **Ferme** : grange **explorable**, silo, champs cultivés
- **Usine** **explorable** avec cheminées fumantes
- **Montagne** à 2 sommets enneigés avec **tunnel** éclairé qui la traverse
- **Villa de luxe** perchée sur la montagne (terrasse + piscine) accessible par une rampe
- **Île** avec phare et palmiers, reliée au continent par **2 ponts**
- **30 étoiles** réparties sur toute la carte
- **80 PNJ** répartis dans 11 zones + faune du zoo

## 🌐 Multijoueur en ligne

Depuis le menu, deux joueurs sur **deux ordinateurs différents** peuvent jouer ensemble :

1. Le premier clique **🌐 Créer une partie en ligne** → un **code à 4 lettres** s'affiche.
2. Le second tape ce code et clique **🔗 Rejoindre**.
3. Vous voyez chacun l'avatar vert de l'autre et **partagez la collection des 30 étoiles** — la victoire se déclenche quand les 30 étoiles sont trouvées à deux !

Le mode en ligne utilise PeerJS (connexion directe entre navigateurs) et **nécessite internet** ; tout le reste du jeu reste 100 % hors-ligne.

## 🕹️ Commandes

| Action | Joueur 1 | Joueur 2 (touche `P`) |
|---|---|---|
| Bouger | `W A S D` (ou ZQSD) | `Flèches` |
| Sauter / Jetpack | `Espace` | `Maj droite` |
| Interagir / Conduire / Sortir | `E` | `Entrée` |
| Boutique (près des casiers) | `B` | `+` pavé num. |
| Acheter | `1`–`6` | `1`–`6` |

## 🚗🚆✈️ Véhicules pilotables

- **Voitures** détaillées (phares, antibrouillards, plaques, pot d'échappement, antenne, rétroviseurs) dont une **taxi jaune** et une **voiture de police** gyrophares bleu/rouge : `E` pour monter/descendre — attention, chaque crash abîme la voiture (barre verte dans le HUD) : **trop de crashs = explosion** 💥 (elle réapparaît neuve 20 s plus tard)
- **Train** : approche-toi d'une rame arrêtée en gare et `E` — haut/bas pour accélérer/freiner le long de la ligne
- **Boeing 737** : à l'aéroport, `E` près de l'avion — accélère sur la piste, décolle à plus de 42 nœuds de vitesse, pilote en vol libre ; atterris pour en sortir !

- **Écran partagé** automatique dès que le joueur 2 arrive.
- **Barre de vie** : dégâts par les voitures, le train et la noyade ; régénération après 8 s sans dégât.
- **Boutique-casier** (dans le bâtiment de la ville) : Médikit, Sprint+, Saut+, **Jetpack**, Bouclier, Étoiles x2.
- **Objectif** : collecter les 30 étoiles → victoire !

## 🛠️ Développement

- `game.js` : code source du jeu (module ES, importe `three`)
- `vendor/three.module.js` : bibliothèque Three.js r160
- `python3 build.py` : régénère `index.html` (fichier unique autonome) à partir de `game.js` + `vendor/`
- `index.template.html` : gabarit HTML (HUD, menus)

## 📦 Publication (GitHub Pages)

1. Poussez ce dossier sur un dépôt GitHub.
2. `Settings → Pages → Source: Deploy from a branch → main / (root)`.
3. Le jeu est en ligne sur `https://<compte>.github.io/<depot>/`.
