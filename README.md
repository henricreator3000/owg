# 🌍 Open World 3D — Aventure

Jeu 3D open-world dans le navigateur (Three.js), pensé pour tourner à **60 FPS**.

## 🎮 Jouer

Aucune installation : servez le dossier et ouvrez la page.

```bash
# Option 1 : Python
python3 -m http.server 8000
# puis ouvrir http://localhost:8000

# Option 2 : Node
npx serve .
```

## 🗺️ La carte

- **Ville** : 16 bâtiments tous différents (tours vitrées, maisons, immeubles) + rues, lampadaires, trafic
- **2 gares « ultra-réalistes »** (verrières, horloges, bancs, panneaux) reliées par une **ligne de train** circulaire — montez sur le toit et promenez-vous !
- **Aéroport** : terminal **explorable**, tour de contrôle, avion qui décolle, tourne et atterrit en boucle
- **Zoo** clôturé : éléphants, girafes, lion, zèbres, singe, étang
- **Ferme** : grange **explorable**, silo, champs cultivés
- **Usine** **explorable** avec cheminées fumantes
- **Montagne** à 2 sommets enneigés avec **tunnel** éclairé qui la traverse
- **Villa de luxe** perchée sur la montagne (terrasse + piscine) accessible par une rampe
- **Île** avec phare et palmiers, reliée au continent par **2 ponts**
- **30 étoiles** réparties sur toute la carte

## 🕹️ Commandes

| Action | Joueur 1 | Joueur 2 (touche `P`) |
|---|---|---|
| Bouger | `W A S D` (ou ZQSD) | `Flèches` |
| Sauter / Jetpack | `Espace` | `Maj droite` |
| Interagir / Conduire / Sortir | `E` | `Entrée` |
| Boutique (près des casiers) | `B` | `+` pavé num. |
| Acheter | `1`–`6` | `1`–`6` |

- **Écran partagé** automatique dès que le joueur 2 arrive.
- **Barre de vie** : dégâts par les voitures, le train et la noyade ; régénération après 8 s sans dégât.
- **Boutique-casier** (dans le bâtiment de la ville) : Médikit, Sprint+, Saut+, **Jetpack**, Bouclier, Étoiles x2.
- **Objectif** : collecter les 30 étoiles → victoire !

## 📦 Publication (GitHub Pages)

1. Poussez ce dossier sur un dépôt GitHub.
2. `Settings → Pages → Source: Deploy from a branch → main / (root)`.
3. Le jeu est en ligne sur `https://<compte>.github.io/<depot>/`.

> Three.js est chargé depuis un CDN (unpkg) : une connexion internet est nécessaire pour jouer.
