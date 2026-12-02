# MÉMO DE CONTINUITÉ — LA BASTILLE

Dernière mise à jour : 30 novembre 2026

Ce fichier est le carnet de référence du travail sur le site La Bastille. Le relire avant toute reprise, même dans une nouvelle conversation.

## Dépôt de travail

- Dépôt UNIQUE à modifier : https://github.com/La-bastille-saloon/la-bastille-saloon
- Branche : `main`
- Dépôt source Saint-Denis (copie en lecture seule) : https://github.com/cabinet-medical-de-Saint-Denis/cabinet-medical-de-saint-denis.github.io (ne jamais écrire dedans)
- Ne pas travailler dans un dépôt homonyme ou dans `Ryuu62-debug/la-bastille-saloon` : ce n'est pas le dépôt confirmé pour ce projet.

## Objectif

Créer le site de gestion du saloon La Bastille (univers RedM / Red Dead Redemption 2) en partant d'une copie complète de la base Saint-Denis dans le dépôt La Bastille, puis effectuer les adaptations progressivement, une par une. Le dépôt source reste strictement intact.

Conserver les éléments fonctionnels utiles et la structure générale de la base, sans reproduire les fonctions médicales.

## Règles impératives

1. Ne JAMAIS modifier le dépôt Saint-Denis : il est utilisé en production.
2. Ne pas supprimer ni altérer les projets médicaux, leurs données ou leurs configurations Supabase.
3. La Bastille utilise uniquement son projet Supabase dédié « Saloon Bastille ». Les sites médicaux restent indépendants.
4. Le registre est partagé via Supabase et conserve l’export/import de sauvegardes JSON.
5. Prévoir une sauvegarde de sécurité avant tout import qui remplace les données locales.
6. Nouvelle décision du 26/11/2026 : commencer par copier la base Saint-Denis complète dans le dépôt La Bastille, puis adapter les écrans et fonctions progressivement, une par une. Ne pas reconstruire une version simplifiée depuis zéro.
7. Retirer complètement les éléments médicaux : consultations, carnet de consultations, guide médical, tableau des fumigènes et section apprentis, ainsi que toute fonction exclusivement liée à ces modules.
8. Créer une identité visuelle cohérente avec La Bastille et Red Dead Redemption 2 : couleurs, bandeau supérieur, ambiance western/saloon. Aucun nom ou texte médical ne doit rester dans l'interface.
9. Avancer par petites étapes vérifiables. Ne pas lancer une refonte massive non contrôlée.
10. Après CHAQUE étape terminée : vérifier les fichiers et le fonctionnement (au minimum revue du code et tests adaptés), puis faire un commit GitHub dédié. Ne jamais annoncer une étape terminée si elle n'a pas été réellement vérifiée.
11. Mettre à jour ce mémo à chaque étape/commit : état, fichiers modifiés, contrôles effectués, problèmes connus et prochaine action.
12. En cas de doute sur une décision ou sur une donnée, ne pas inventer : inspecter le dépôt et demander une précision si nécessaire.

## Modules / fonctions attendus pour le saloon

- Tableau de bord adapté au saloon.
- Carte / menu de la maison : articles, rubriques et prix modifiables.
- Gestion des stocks et des réserves avec seuils d'alerte.
- Journal des entrées, sorties et corrections de stock.
- Commandes et réception.
- Annuaire / gestion du personnel adaptée au contexte du saloon.
- Navigation responsive.
- Sauvegarde locale : export et import JSON, avec protection avant remplacement.

Les noms précis des rubriques et les détails d'interface peuvent être adaptés, mais les fonctions utiles ne doivent pas être perdues sans raison.

## Découpage de travail convenu

Le projet a été organisé en 7 étapes. Reprendre/valider le découpage exact avec les demandes de l'utilisateur et le contenu du dépôt avant de poursuivre. Ne pas prétendre que les étapes sont finies sans preuves.

- Étape 1 — Cartographie complète du dépôt source et de La Bastille : fichiers, modules, dépendances, fonctions à conserver, fonctions médicales à retirer, ressources visuelles. Livrable : cartographie et plan de conversion.
- Étape 2 — Sécurisation de l'indépendance : vérifier l'absence de Supabase/authentification/services distants et mettre en place le stockage local.
- Étape 3 — Adaptation de la structure et de la navigation au saloon.
- Étape 4 — Conversion des modules métier (carte/menu, stocks, mouvements, commandes, personnel).
- Étape 5 — Identité visuelle La Bastille (bannière, couleurs, typographie, icônes et textes).
- Étape 6 — Sauvegarde/import/export JSON et vérification des cas de restauration.
- Étape 7 — Audit final : recherche de termes/fonctions médicaux, tests des parcours, responsive, publication GitHub Pages.

Ce découpage est indicatif : si le plan précis déjà établi dans la conversation diffère, les consignes explicites les plus récentes de l'utilisateur priment.

## État constaté dans le dépôt au 26/11/2026

- Dépôt public confirmé : `La-bastille-saloon/la-bastille-saloon`.
- Branche par défaut : `main`.
- Fichiers racine repérés : `README.md`, `index.html`, `favicon.svg`, dossier `assets/`.
- `index.html` existe (environ 27 Ko au dernier relevé).
- Le README décrit déjà une application saloon sans compte, sans Supabase, avec stockage local, menu, stocks, journal, commandes, personnel et sauvegarde JSON.
- Le dépôt contient donc déjà un début d'implémentation : ne pas repartir de zéro et ne pas écraser les travaux présents.
- Le dépôt source exact est cabinet-medical-de-Saint-Denis/cabinet-medical-de-saint-denis.github.io, branche main. Arborescence inspectée : .github/workflows, assets/, bureau-enhancements.css, index.html (3,4 Mo), medicine-guide.css, medicine-guide.js, supabase/migrations/, favicons et autres ressources. La copie doit se faire vers le dépôt La Bastille uniquement.
- Le statut fonctionnel réel de chaque module reste à confirmer après copie et tests.
- Le dépôt Saint-Denis n'a pas été modifié.

## Journal des étapes et commits

- 26/11/2026 — Création de ce mémo de continuité. Aucun fichier applicatif modifié dans cette action. Commit à référencer après création.
- Étape 1 — Cartographie : en cours / à valider sur le code source complet.
- Étapes 2 à 7 — Non validées à ce stade.

## Format obligatoire pour chaque mise à jour

À chaque étape, compléter cette section avec :
- Date et numéro d'étape.
- Résumé des modifications.
- Liste exacte des fichiers modifiés.
- Vérifications réellement effectuées et leur résultat.
- Limites / anomalies restantes.
- SHA du commit et lien GitHub.
- Statut : terminé uniquement si vérifié.

## Rappel avant chaque reprise

Lire ce mémo, examiner l'état actuel de `main` et les derniers commits, puis reprendre exactement au dernier point vérifié. Ne pas se fier à un souvenir approximatif de conversation. Ne jamais toucher à Saint-Denis.


## Changement de méthode — 26/11/2026, décision utilisateur

L'utilisateur a demandé de simplifier la méthode : « copie tout simplement saint denis et on fera les modif petit a petit ».

Conséquences :
- La base de départ est désormais une copie complète de Saint-Denis, pas une reconstruction simplifiée.
- Source exacte : https://github.com/cabinet-medical-de-Saint-Denis/cabinet-medical-de-saint-denis.github.io (branche main).
- Destination exclusive : https://github.com/La-bastille-saloon/la-bastille-saloon (branche main).
- Reproduire le contenu source dans le dépôt destination, puis adapter module par module, avec commit et vérification à chaque étape.
- Ne jamais pousser de commit, modifier un fichier, créer une branche ou changer un paramètre dans le dépôt source Saint-Denis.
- Contrainte préexistante maintenue : La Bastille ne doit pas utiliser Supabase ni l'authentification distante ; ne jamais connecter le site Bastille au projet Supabase de Saint-Denis. Lors de la copie, neutraliser/isoler toute configuration distante avant publication si nécessaire, puis migrer vers stockage local + import/export JSON.
- Conserver PROJECT_NOTES.md dans le dépôt La Bastille comme carnet de suivi, même si le reste de l'application est remplacé par la copie.
- 26/11/2026 — À la demande de l'utilisateur, le contenu applicatif préexistant de La Bastille a été retiré pour préparer le dépôt à recevoir la copie Saint-Denis.
- Le dépôt La Bastille ne conserve volontairement que ce fichier de continuité : PROJECT_NOTES.md. README.md, index.html, favicon.svg et assets/ ont été retirés.
- Vérification avant commit : arborescence GitHub inspectée récursivement ; six entrées initiales identifiées, dont PROJECT_NOTES.md conservé. Aucun accès en écriture au dépôt Saint-Denis.
- Prochaine action : l'utilisateur téléverse la copie Saint-Denis dans le dépôt La Bastille. Ne pas toucher à Saint-Denis et ne pas connecter La Bastille à Supabase.

## 27/11/2026 — Suppression de la connexion et sauvegarde locale

- Suppression de la connexion, des comptes, des contrôles d’accès, du client distant et des appels au serveur du cabinet. Le registre s’ouvre directement et enregistre ses données dans le navigateur.
- Les paramètres proposent l’export et l’import JSON. L’import valide le format, demande confirmation et conserve une copie exportable du registre précédent.
- Fichiers concernés : `index.html`, `local-register.js`, `README.md`, ce mémo et les images WebP extraites de la page dans `assets/registre-*.webp`. Le carnet, le guide, le tableau des fumigènes et les écrans d’apprentis ont été retirés. Les fichiers du guide ont été supprimés.
- Vérifications dans Chromium : ouverture des rubriques, zéro requête externe au chargement et pendant les parcours testés, caisse, fournisseur, commande et réception, note du Bureau, persistance après rechargement, export JSON, rejet d’un format invalide, import et copie avant remplacement.
- Les données utilisées auparavant par la copie distante n’ont pas été transférées. Le registre local démarre vide sur un nouveau navigateur. Le Bureau conserve les notes et les pièces jointes localement.

## 27/11/2026 — Thème visuel du saloon

- Palette acajou, bordeaux, laiton et crème inspirée des captures fournies. La façade de nuit sert de bannière du tableau de bord et la photo intérieure accompagne le registre du comptoir.
- Fichiers concernés : `index.html`, `bastille-theme.css`, `assets/bastille-facade.webp` et `assets/bastille-comptoir.webp`. Les vestiges visibles du formulaire de consultations ont été retirés.
- Vérifications dans Chromium sur ordinateur et téléphone : affichage et recadrage du bandeau, chargement de la photo intérieure, navigation et persistance de la caisse après rechargement.

## 27/11/2026 — Suppression des fournisseurs

- `index.html` affiche uniquement les lieux et fiches effectivement enregistrés. Les lieux prédéfinis et les fiches automatiques qui réapparaissaient après suppression ont été retirés.
- `local-register.js` désactive les fiches d’un lieu en tenant compte des espaces autour du nom et accepte les anciennes fiches sans lieu.
- Vérifié dans Chromium : suppression d’un lieu et de fiches individuelles, persistance après actualisation, stock conservé et possibilité de recréer le lieu.

## 27/11/2026 — Vocabulaire des plats et recettes

- `index.html` adapte les textes du tableau de bord, de la préparation, des recettes, du Bureau et des fournisseurs au saloon. Les libellés des anciennes opérations ont été adaptés sans modifier les identifiants enregistrés ni les données personnalisées.
- Recherche des anciens libellés visibles et contrôle de la syntaxe du script effectués.

## 27/11/2026 — Lisibilité du thème

- `bastille-theme.css` renforce le contraste des zones de lecture, des tableaux, des champs, du Bureau et du Comptoir. Le texte des boutons désactivés reste lisible.
- `index.html` applique la couleur secondaire lisible au libellé de caisse et versionne la feuille de style.
- Contrôle dans Chromium des douze rubriques à 1440 et 390 pixels avec des données de test. Le contrôle combine axe et un échantillonnage des fonds rendus derrière les textes.


## 30 novembre 2026 — Connexion, équipe et registre partagé

- Projet Supabase dédié « Saloon Bastille », référence `vgtljifcbuagqqpwndgo`. Le registre en ligne démarre vide.
- Connexion par e-mail et mot de passe, inscription avec nom RP et accès en attente jusqu’à l’attribution d’un grade.
- Grades : Patron et Co-patron (administration), Cuisinier, Barman, Salle. Le Patron gère les grades de direction. Les Co-patrons gèrent le personnel. Le premier compte Patron est attribué depuis Supabase après identification du compte de l’utilisateur.
- La structure et les fonctions sont sous `supabase/`. Les contrôles d’accès sont appliqués par Supabase. Une sauvegarde concurrente ne remplace pas silencieusement une version plus récente du registre.
- Dans Paramètres, « Transférer mon ancien registre local » importe la copie du navigateur après confirmation. Le bouton s’affiche pour un administrateur si un registre local existe. L’import JSON permet aussi de récupérer une sauvegarde d’un autre appareil.

- Écran de connexion centré, avec le registre masqué et inaccessible jusqu’à validation du compte. Les styles de verrouillage sont intégrés à la page pour prendre effet dès son chargement.

- Les grades et les comptes en attente se gèrent désormais dans « Personnels du saloon », accessible depuis le menu de gestion du Patron et des Co-patrons.


- Les recettes ont un type modifiable. « Boissons chaudes » se trouve entre « Boissons » et « Alcools ». Elles sont regroupées dans Recettes, Préparation, Inventaire, Comptoir, Entrées / sorties et le tableau des prix. Les recettes et sauvegardes antérieures sans type sont rangées dans Autres.

- Fabrication par fournées de 2 unités. Les ingrédients sont saisis par fournée. Le registre déduit cette quantité une fois par fournée, ajoute 2 produits et calcule le coût unitaire en divisant le coût de fabrication par 2. Les nouvelles ventes et les nouveaux retraits enregistrent leur coût unitaire.

- Une préparation peut entrer dans une autre recette via « Préparations utilisées ». La fabrication déduit les unités préparées du stock et valorise leur coût par unité. Les dépendances circulaires et le retrait d’une préparation utilisée sont bloqués.

- Les alcools finis de la Distillerie sont des produits de revente. Ils restent dans les fournisseurs, l’inventaire et les ventes. L’Alcool pur reste un ingrédient. La vente au comptoir demande un tarif renseigné.

- Les cinq cartes financières du tableau de bord sont affichées pour le Patron et les Co-patrons uniquement.

- Recettes est réservée à la direction. Fournisseurs est consultable par tous les membres autorisés, avec modification réservée au Patron et aux Co-patrons.

- L’inventaire est consultable par toute l’équipe. La direction seule peut corriger les stocks et les prix à la main. Le stock continue à évoluer avec les mouvements enregistrés.

- Le tableau des prix de vente a été retiré du tableau de bord.

- Les menus sont un type de recette. Le Menu Patriote utilise cinq préparations existantes. Les menus suivent le rendement de deux unités par fournée et sont éditables dans Recettes.


## 30 novembre 2026 — Audit des coûts et tarifs

- Audit du registre partagé (87 ressources, 33 recettes actives, 69 fiches fournisseurs). Correction du coût du porc de 0,06 à 0,15 $, conformément au tarif Emerald Ranch, dans Supabase (version 27). Ribs frites : 0,36 $ par fournée ; Menu Patriote : 0,535 $ exact par fournée (0,54 $ affiché), 0,2675 $ par unité (0,27 $ affiché).
- Conservation des demi-centimes lors des calculs de préparations imbriquées et affichage de leur valeur exacte dans Recettes. L'inventaire et le tableau de bord valorisent les produits fabriqués au coût unitaire calculé ; les anciens retraits sans coût mémorisé utilisent un coût unitaire et non celui d'une fournée.
- Les prix de référence des ressources sont synchronisés avec le moins cher des fournisseurs actifs ayant un tarif renseigné après ajout, modification ou suppression. Les tarifs fournisseurs non renseignés restent vides. Les commandes conservent le tarif du fournisseur choisi.
- Vérification après correction : aucun écart entre prix de référence et tarif fournisseur minimal connu ; recalcul des 33 recettes et contrôle de syntaxe du script HTML. Eau sans prix (3 recettes concernées), café générique sans prix (inutilisé), tarifs de vente non renseignés. Aucun test navigateur authentifié effectué lors de cet audit. Aucun site médical modifié.

## 1er décembre 2026 — Refonte visuelle du registre

- Bannière peinte du Smithfields d’après l’illustration fournie. Le panorama s’affiche en entier sur ordinateur et le cadrage se resserre sur la façade sur téléphone.
- Paysage peint en arrière-plan du registre et de l’écran de connexion. Palette noyer, rouge patiné, laiton et papier crème.
- Les changements concernent la présentation du registre.

- Le Comptoir présente un intérieur de saloon peint à l’huile, inspiré des références fournies. Le cadrage s’adapte à la largeur de l’écran et les ventes utilisent le registre existant.

- Le fond du Comptoir occupe la largeur du bandeau et rejoint le bas de la navigation sur ordinateur. Son registre est affiché dans un cadre plus large et plus haut.
- Les libellés du site affichent Smithfield et Valentine. Les anciens réglages de nom et de ville s’affichent sous les nouveaux libellés, et le format des sauvegardes reste compatible.

- « La Carte » affiche les articles par catégorie, avec un prix à la carte et un prix de vente directe. Le Patron et les Co-patrons peuvent les ajouter, les modifier et les retirer depuis « Gestion de la carte », au bas de la navigation.
- La carte est enregistrée dans les réglages partagés du registre et incluse dans les sauvegardes. Une sauvegarde antérieure reste importable.
- Dans « Gestion de la carte », la liste Article reprend les recettes actives, les alcools de la Distillerie (hors alcool pur) et les articles de tabac et de pipe. La catégorie est proposée à la sélection. Les anciens articles restent modifiables.
- La gestion de la carte affiche le coût de fabrication par unité sous le tarif, calculé comme dans Recettes avec les préparations imbriquées. Ce coût reste dans le formulaire de gestion.
- La Carte est alignée sur le bandeau et la navigation. Les tableaux de tarifs restent dans leur colonne, avec deux colonnes de catégories sur écran large et une seule sur petit écran.
- Pour les articles de revente, la gestion de la carte affiche le plus bas tarif fournisseur actif renseigné par unité, en se limitant à la Distillerie pour ses alcools. Les tarifs absents sont signalés dans le formulaire.
- La Carte adopte une mise en page imprimée, avec les boissons, les alcools et le tabac à gauche et les menus, les entrées, les plats et les desserts à droite. Les articles sont présentés en listes, avec des pointillés menant aux deux tarifs.
- La carte suit le croquis du saloon avec une colonne boissons sur toute la hauteur, les menus et le portrait de la façade au centre, les entrées et les plats à droite, puis les desserts et le tabac en bas. Les polices Rye et IM Fell English sont servies localement avec leurs licences.
- La gestion de la carte retire les articles déjà ajoutés de la liste de sélection. Ils restent modifiables depuis leur ligne et redeviennent disponibles s’ils sont retirés.
- Dans Fournisseurs, la direction peut renommer un produit. Le registre conserve son identifiant, ses tarifs, ses fournisseurs et son stock, puis actualise son nom dans les recettes et sur la carte.
- La liste et le menu déroulant de Gestion de la carte regroupent les articles par type, puis par nom.

- 2026-12-01 : le panneau « Mouvement de caisse » est masqué pour les grades hors direction (Patron et Co-patrons uniquement). La soumission du formulaire est également bloquée côté interface pour ces grades. Aucun changement de données ou de règles Supabase.
- 2026-12-01 : « Retrait du stock » devient « Vente directe » (code historique RETRAIT_STOCK inchangé). Premier choix par défaut pour la direction, seul choix pour les employés ; Achat et Vente restent accessibles à la direction. Le calcul du montant et les mouvements de stock/caisse restent inchangés.
- 2026-12-01 : la rubrique « Entrées / sorties » est renommée « Vente » dans la navigation, le titre de page, le formulaire, le raccourci et l'aide de l'inventaire. Identifiant movements et logique inchangés.
- 2026-12-01 : stock commun unique Inventaire/Comptoir (`resources.stock`). Les quantités du comptoir sont calculées depuis le stock, y compris fabrication, vente directe, achat et correction ; une vente au comptoir déduit le stock une seule fois et crédite la caisse. La colonne de réapprovisionnement devient automatique et le comptage refuse les valeurs obsolètes ou supérieures au stock. L'ancienne table `pharmacy` est conservée pour compatibilité des sauvegardes mais n'est plus utilisée comme quantité de référence. Aucun recalcul rétroactif des données ou de la caisse ; contrôler les anciennes divergences à partir du stock réel en jeu.
- 2026-12-01 (précision serveur RP, remplace la règle automatique précédente) : l'inventaire contient le stock physique, le comptoir est un sous-ensemble mis en vente manuellement. Fabrication/achat n'augmentent que l'inventaire. Enregistrer la quantité au comptoir ne modifie ni stock ni caisse ; elle doit être ≤ stock. Une sortie de stock réduit la quantité au comptoir dans la limite de zéro, et une vente comptoir réduit les deux et crédite la caisse une seule fois. Les valeurs historiques de `pharmacy` sont conservées et plafonnées au stock ; aucun rattrapage rétroactif des ventes. Les quantités affichées obsolètes sont refusées.
- 2026-12-01 : calculatrice personnelle de vente directe (panier local par identifiant de compte). Articles et prix directs issus de La Carte ; coût unitaire de fabrication ou coût fournisseur pour revente. Valider calcule le panier, Payé enregistre atomiquement les retraits de stock/comptoir sans crédit automatique en caisse, conserve le montant à reverser pendant une minute, Reset efface seulement le panier. Identifiant de vente dans l'historique pour éviter les doubles retraits ; contrôle du stock et des prix au paiement. Les paniers restent sur le navigateur, pas synchronisés entre appareils.
- 2026-12-01 : ancien formulaire Vente réservé à la direction (masquage et blocage de la soumission côté interface). La calculatrice personnelle reste accessible à tous les grades.
- 2026-12-01 : favicon du Smithfield remplacé par une icône SVG de deux portes battantes western en bois, sur fond bordeaux et laiton, avec nouvelles références HTML pour éviter l'ancien cache.
- 2026-12-01 : remplacement du monogramme SF de la navigation par le médaillon approuvé (béret noir simple, portes du saloon, bordure dorée), recadré et affiché en cercle sans fond extérieur. Favicon inchangé.
- 2026-12-01 : le favicon utilise désormais le même médaillon au béret noir que le logo de la navigation.
- 2026-12-01 : ajout du médaillon peinture à l’huile original détouré avec signature 1889 en haut à gauche de La Carte. Image WebP optimisée pour la taille d’affichage, tarifs et disposition des articles inchangés.
- 2026-12-01 : bouton Supprimer dans la gestion du personnel avec confirmation. Révocation serveur Supabase via bastille_remove : grade nul, removed_at renseigné, compte masqué dans l'équipe et connexion au registre bloquée ; historique intact. Protection du Patron, de son propre compte et des Co-patrons vis-à-vis des autres Co-patrons. Migration supabase/supprimer-personnel.sql appliquée au projet Smithfield uniquement.
- La carte et sa gestion affichent « Comptoir » pour les achats en autonomie et « À la carte » pour les commandes auprès du personnel.
- Recettes utilise des fiches dépliables par type. Chaque fiche présente sa composition, ses coûts par fournée et par unité et permet d’ajouter ou de retirer ingrédients et préparations. L’enregistrement concerne une recette et conserve les brouillons des autres fiches.
- L’Historique masque la référence technique des ventes directes dans la note affichée. La référence enregistrée sert à reconnaître une validation de paiement déjà traitée.
- Les Cuisines cumule les ingrédients communs aux recettes planifiées avant de déduire le stock et les commandes ouvertes. La quantité saisie correspond à des fournées de deux portions.
- Les Cuisines cumule les quantités sur une ligne « À commander » pour un même produit, fournisseur et tarif unitaire. Les commandes manuelles du tableau de bord gardent leur propre ligne.
- Le tableau des commandes permet de sélectionner plusieurs commandes ouvertes à la fois avec les sélecteurs ronds et de les supprimer en une seule opération.
- Les Cuisines distingue les quantités de la recette affichée du total à commander et indique quelles autres recettes planifiées contribuent au total d’un ingrédient.
- La suppression de la dernière commande ouverte efface la planification des Cuisines pour que les anciennes fournées ne soient pas reprises dans le calcul suivant.
- Les Cuisines affiche les recettes planifiées et les fournées restantes à toute l’équipe. Le Patron et les Co-patrons peuvent retirer une recette du planning sans annuler les commandes d’ingrédients associées.
- Le bouton « Cuisiné » enregistre toutes les fournées restantes d’une recette planifiée avec la même opération que « Préparer ». Une planification modifiée entre l’affichage et la validation doit être actualisée.
- La planification des Cuisines est indépendante des commandes. Effacer la dernière commande ouverte conserve les recettes planifiées.
- Le registre du comptoir affiche trois colonnes. Les champs et boutons des deux colonnes de quantité s’alignent en haut des lignes.
