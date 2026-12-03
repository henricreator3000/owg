# 🌍 OWG6 — Open World 3D — Aventure

Jeu 3D open-world dans le navigateur (Three.js), pensé pour tourner à **60 FPS**, avec **textures haute qualité générées proceduralement** (façades détaillées, asphalte granuleux fissuré, pavés, sable strié, toits gravillonnés, herbe dense).

## 🎮 Jouer

**Aucune installation, aucun serveur requis** : `index.html` est un fichier unique et autonome (Three.js intégré). Double-cliquez dessus, ou jouez en ligne via GitHub Pages.

## 🗺️ La carte

- **Ville** : **30 bâtiments uniques** (tours nommées avec enseignes, maisons aux toits colorés, pharmacie, agence, **boulangerie**, clinique, conservatoire, hôtel de ville, bibliothèque…) + rues, lampadaires, trafic — chaque bâtiment est **embelli ET unique** : soubassements en pierre, pilastres, volets, jardinières fleuries, auvents rayés, vitrines, et un **toit signature différent** pour chacun (flèche dorée, héliport, jardin sur les toits, château d'eau, panneau publicitaire, double antenne) + porches, pergolas, oriels, horloges, ailerons. **Chaque façade a sa propre texture générée** (fenêtres, balcons, teintes et lumières différentes d'un bâtiment à l'autre)
- **Réseau routier étendu** : grille de rues + nouvelles artères est (x=392) et nord (z=392) qui desservent les nouveaux quartiers
- **🏦 Banque Populaire** : grande banque **explorable** au centre-ville — façade classique avec **colonnade** et chapiteaux dorés, lustres, comptoirs des guichets avec vitres et billets, ligne de queue à cordes rouges, et la **Salle des Coffres** ouverte sur les lingots d'or, liasses de billets et un **diamant géant** sur son socle
- **🛍️ Grand Centre Commercial** : immense bâtiment **explorable** à l'ouest de la ville — verrière lumineuse, **mezzanine** accessible par un grand **escalator**, 5 boutiques (Vêtements, Sport, Jeux vidéo, Parfums, **Supermarché**) avec mannequins et portants, **food court** en haut, fontaine à jet d'eau, jardinières, parking devant
- **🌾 Grandes plaines** : à l'est, une immense prairie avec **éoliennes en rotation**, meules de foin, arbres, fleurs sauvages, vaches, clôtures en bois et une piste de terre
- **Plage animée** : promenade en bois, palmiers, parasols, serviettes, ballons, **poste de secours**, terrain de volley, bouées flottantes, jetée rocheuse — et des **baigneuses en maillot de bain** qui bronzyent/se promènent
- **2 grandes gares européennes** (Gare de l'Est / Gare de l'Ouest) : halls **explorables** avec **guichet de billetterie**, distributeurs de tickets, horloge monumentale, grandes arches vitrées, quais couverts allongés avec enseignes suspendues, panneaux des départs — reliées par une **vraie voie ferrée** (ballast, traverses, **2 rails en acier**). Le train détaillé (nez incliné, phares, pantographe, bogies) est **conduisible en gare** et ne traverse plus aucun mur !
- **Aéroport international** : **grand terminal explorable** (fenêtres toute hauteur, **postes de douane**, 3 **portes d'embarquement A1-A3** avec passerelles, salle d'attente, panneau des départs), tour de contrôle, **grillages** tout autour, **3 avions ultra-détaillés et TOUS pilotables** : Boeing 737, A320 et E190
- **Zoo** clôturé : éléphants, girafes, lion, zèbres, singe, étang
- **Ferme** : grange **explorable**, silo, champs cultivés
- **Usine** **explorable** avec cheminées fumantes
- **Montagne stylée et précise** (rapprochée du centre-ville, à ~500 m à l'ouest) : 2 grands sommets à strates rocheuses, crêtes découpées, **pics de neige effilés**, **croix dorée au sommet** et 2 contreforts, avec **tunnel** éclairé qui la traverse et le **Refuge du Sommet** : immense bâtiment au bout de la route avec **cafétéria** (comptoir, pâtisseries, tables, carte) et baies vitrées
- **Villa de luxe** perchée sur la montagne (terrasse + piscine) accessible par une rampe
- **Île** avec phare et palmiers, reliée au continent par **2 ponts**
- **32 étoiles** réparties sur toute la carte (dont une au **centre commercial** et une dans les **plaines**)
- **~110 PNJ** : hommes, femmes (robes, cheveux longs), baigneurs en maillot, snipers + faune du zoo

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
| Frapper (⚠️ la police surveille) | `F` | `/` |
| Boutique (près des casiers) | `B` | `+` pavé num. |
| Acheter | `1`–`6` | `1`–`6` |

## 🚗🚆✈️ Véhicules pilotables

- **Voitures ultra-réalistes** : vraie silhouette de berline (capot, pare-brise incliné, toit, coffre), vitres teintées avec sièges visibles, **calandre à lames chromées**, phares à cachet chromé + antibrouillards, feux arrière et 3e feu stop, **jantes alliage 5 branches**, rétroviseurs avec miroir, poignées de porte, lignes de portes, becquet requin, double pots chromés, **tableau de bord + compteur + volant visibles**, essuie-glaces, rétroviseur intérieur, bouchon de réservoir, éclairage de plaque — dont une **taxi jaune** et une **voiture de police** gyrophares bleu/rouge : `E` pour monter/descendre — **conduite améliorée** : accélération/freinage progressifs, direction qui durcit avec la vitesse, **carrosserie qui s'incline dans les virages et se cabre au démarrage** — attention, chaque crash abîme la voiture (barre verte dans le HUD) : **trop de crashs = explosion** 💥 (elle réapparaît neuve 20 s plus tard)
- **👨 Personnages articulés** : joueur et habitants ont un **vrai corps articulé** — épaules, coudes, mains, hanches, genoux, pieds, cou, visage avec yeux/nez/oreilles, ceinture — et **marchent de façon fluide** (bras et jambes qui se plient naturellement aux articulations)
- **🎬 Animations** : **monter en voiture/train/avion déclenche une vraie animation d'embarquement** (le personnage marche jusqu'à la porte et monte) ; **l'arrestation par la police joue une animation** (mains en l'air + agenouillement) avant l'écran « ARRÊTÉ »
- **✈️ Aéroport détaillé** : marquages de piste (seuils, axes), lignes de taxi jaunes, **manche à air animée**, **radar de tour de contrôle en rotation**, chariots à bagages, tracteur, camion avitailleur, groupe électrique, cônes de signalisation, feux PAPI — et les avions ont **vraies roues d'atterrissage**, **soufflantes de réacteurs avec cône d'entrée**, **volets déployés**, balise anticollision, antennes, APU et vitrines de cockpit
- **Train** : approche-toi d'une rame arrêtée en gare et `E` — haut/bas pour accélérer/freiner le long de la ligne
- **Avions** : les **3 avions** de l'aéroport (737, A320, E190) sont pilotables — `E` près d'un avion — accélère sur la piste, décolle à plus de 42 nœuds de vitesse, pilote en vol libre ; atterris pour en sortir !

- **🚨 Police & prison** : frappe (`F`/`/`) ou renverse des habitants = niveau de recherche ★ ; à 3 étoiles, **deux voitures de police te poursuivent** — si elles t'attrapent (à pied ou arrêté) : écran **« ARRÊTÉ »**, partie terminée ! Reste tranquille 25 s et les étoiles s'effacent.
- **100 fusils à ramasser** partout sur la carte ! Approche-toi et `E` pour le ramasser : il apparaît dans les mains du joueur, et `F`/`/` tire à distance (rayon lumineux) — ⚠️ toucher un habitant attire toujours la police !
- **Snipers** postés près du tunnel, de la tour de contrôle et de l'aéroport (décors vivants).
- **Écran partagé** automatique dès que le joueur 2 arrive.
- **Barre de vie** : dégâts par les voitures, le train et la noyade ; régénération après 8 s sans dégât.
- **🏛️ Chaque bâtiment de la ville est explorable !** Les 30 bâtiments sont de vrais bâtiments creux avec porte encadrée : entrez dans des **lobbies avec réception et ascenseur**, des **bureaux équipés** (bureaux, écrans, salle de réunion, tableau blanc), des **boutiques avec rayons remplis de produits**, des **maisons meublées** (canapé, TV, cuisine, lit, escalier) — sols, tapis, lambris, plafonds lumineux et éclairage d'intérieur qui s'allume quand vous entrez. Chaque bâtiment a aussi **une couleur de façade unique** (rose, menthe, sable, lilas, turquoise, corail, lavande, olive, ciel...) et **sa propre texture de fenêtres générée**
- **Boutique-casier** (dans le bâtiment de la ville) : Médikit, Sprint+, Saut+, **Jetpack**, Bouclier, Étoiles x2.
- **🎯 Missions (style mafia)** : des **marqueurs lumineux** sont répartis dans la ville, à la plage et à l'aéroport — entre dedans pour lancer une mission ! **📦 Livraison** : porte le colis jusqu'à la destination pour gagner des pièces ; **🚖 Taxi** : monte dans une voiture, va à l'arrêt TAXI, la passagère monte à bord, dépose-la à destination. Une **flèche dorée** au-dessus de ta tête pointe toujours vers l'objectif, avec la distance et la récompense affichées en haut de l'écran (jusqu'à 110 🪙 par mission !)
- **😈 Quartier mafieux** : 10 **gangsters en noir avec lunettes de soleil et chaîne en or** rôdent près de l'usine — ils te poursuivent et te frappent si tu t'approches ! **3 coups** pour en venir à bout : chaque gangster neutralisé rapporte **15 à 30 pièces** (et frapper des gangsters n'attire PAS la police 😉)
- **🗺️ Map embellie** : trottoirs le long de toutes les rues de la ville, **passages piétons zébrés** aux intersections, **lampadaires**, arbres de rue, **parc municipal** avec étang, allées, bancs et haies, parterres de fleurs colorées, touffes d'herbe dans la nature
- **🚗 Collisions véhicules améliorées** : les voitures (et celles des PNJ et de la police) utilisent une **collision capsule avant/arrière** — plus aucun véhicule ne rentre dans les bâtiments, et les voitures des habitants ne traversent plus rien
- **Objectif** : collecter les 32 étoiles → victoire !
- **🌍 Île rapprochée** : l'île, la plage et les deux ponts sont maintenant à **450 m du centre-ville** (au lieu de 700 m) — moins de route à vide, plus d'action
- **📦 Fichier compressé** : le jeu tient dans **un seul fichier de ~780 Ko** (compressé avec Terser, 2× plus léger qu'avant) — même jeu, mêmes fonctionnalités

## 🛠️ Développement

- `game.js` : code source du jeu (module ES, importe `three`)
- `vendor/three.module.js` : bibliothèque Three.js r160
- `python3 build.py` : régénère `index.html` (fichier unique autonome) à partir de `game.js` + `vendor/`
- `index.template.html` : gabarit HTML (HUD, menus)

## 📦 Publication (GitHub Pages)

1. Poussez ce dossier sur un dépôt GitHub.
2. `Settings → Pages → Source: Deploy from a branch → main / (root)`.
3. Le jeu est en ligne sur `https://<compte>.github.io/<depot>/`.
