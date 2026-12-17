# Présidentielle 2024 au Sénégal — le XML en action

Site web **statique** (HTML, CSS, JavaScript) construit autour de documents **XML**. Il présente les résultats du premier tour de la présidentielle du 24 mars 2024 (victoire de Bassirou Diomaye Faye) et la liste des présidents du Sénégal depuis l'indépendance, pour montrer concrètement à quoi servent les technologies XML : stockage des données, validation, interrogation, transformation, langages dérivés.

> Projet réalisé dans le cadre du cours *Technologies XML* (UFR SET, Université Iba Der Thiam de Thiès, Dr.DIALLO).

---

## Sommaire

1. [Ce que fait le site](#1-ce-que-fait-le-site)
2. [Technologies utilisées et fonctionnement](#2-technologies-utilisées-et-fonctionnement)
3. [Architecture et circulation des données](#3-architecture-et-circulation-des-données)
4. [Les fichiers, un par un](#4-les-fichiers-un-par-un)
5. [Les données XML en détail](#5-les-données-xml-en-détail)
6. [Étapes à suivre : lancer le site en local](#6-étapes-à-suivre--lancer-le-site-en-local)
7. [Étapes à suivre : publier sur GitHub avec Git](#7-étapes-à-suivre--publier-sur-github-avec-git)
8. [Modifier ou compléter les données](#8-modifier-ou-compléter-les-données)
9. [Dépannage](#9-dépannage)
10. [Sources, crédits et licences](#10-sources-crédits-et-licences)
11. [Limites et évolutions possibles](#11-limites-et-évolutions-possibles)

---

## 1. Ce que fait le site

Le site comporte **trois pages**, reliées par un menu en haut de chaque page.

| Page | Contenu | Technologies mises en avant |
|---|---|---|
| **Présidentielle 2024** (`index.html`) | Récapitulatif des 5 premiers candidats, carte interactive des 14 régions, détail par région et par département, profils des 19 candidats, champ de requêtes XPath / XQuery | XML, DOM, XPath, XQuery, SVG |
| **Présidents depuis 1960** (`presidents.html`) | Les cinq présidents, leurs dates de mandat, la durée calculée de chaque mandat, une frise proportionnelle | XML, DOM, XPath |
| **Transformation XSLT** (`xslt.html`) | On colle ou on importe un XML : la feuille XSLT est **générée automatiquement**, appliquée, et on voit le code XSLT, le code HTML obtenu et l'aperçu | XSLT, DOM, coloration syntaxique |

Toutes les données affichées (voix, pourcentages, noms, dates) viennent des fichiers XML. Les pourcentages et les durées ne sont **pas stockés** : ils sont calculés à l'affichage.

---

## 2. Technologies utilisées et fonctionnement

### 2.1 XML — le format des données

XML (*eXtensible Markup Language*) décrit des données sous forme d'**arbre** d'éléments, avec des attributs. Ici, deux documents :

- `elections.xml` : l'élection, les candidats, les résultats nationaux, par région, par département et pour la diaspora.
- `presidents.xml` : les cinq présidents et leurs mandats.

Dans le navigateur, un document XML est lu avec l'API **DOM** : `fetch('elections.xml')` récupère le texte, puis `new DOMParser().parseFromString(texte, 'application/xml')` construit l'arbre. Si le XML est mal formé, le navigateur le signale (élément `parsererror`) et la page affiche un message.

### 2.2 DTD et XML Schema (XSD) — la validation

Valider un document, c'est vérifier qu'il respecte des règles de structure et de contenu.

| | DTD (`*.dtd`) | XML Schema (`*.xsd`) |
|---|---|---|
| Structure et ordre des éléments | oui | oui |
| Références `IDREF` vers un identifiant existant | **oui** | non vérifié par `xmllint` |
| Types de données (dates, entiers positifs) | non (tout est texte) | **oui** (`xs:date`, `xs:nonNegativeInteger`…) |
| Format des identifiants (`c-…`, `r-…`, `d-…`) | non | **oui** (motifs `xs:pattern`) |
| Un seul résultat par candidat dans chaque bloc | non | **oui** (`xs:unique`) |

Les deux se complètent. **Les navigateurs ne valident pas** : la validation se fait hors ligne, avec l'outil `xmllint` (voir [section 8](#8-modifier-ou-compléter-les-données)). Les fichiers XML déclarent leur DTD (`<!DOCTYPE elections SYSTEM "elections.dtd">`), mais le navigateur ignore cette déclaration quand il lit le document.

> Les règles de cohérence arithmétique (par exemple « la somme des voix est égale aux suffrages exprimés ») ne sont exprimables ni en DTD ni en XSD 1.0. Elles ont été vérifiées lors de la saisie des données, et peuvent être contrôlées avec une requête XQuery (voir les exemples de la page d'accueil).

### 2.3 XPath — interroger l'arbre

XPath est un langage de **chemins** pour désigner des nœuds : `//region[@id='r-thies']//departement/nom` renvoie les noms des départements de Thiès. Le site s'en sert de deux façons :

- **dans le code** : une fonction `nodes()` appelle `document.evaluate(chemin, noeud, …, ORDERED_NODE_SNAPSHOT_TYPE)` pour récupérer des listes de nœuds (régions, départements, résultats) ;
- **dans le champ de requêtes** de la page d'accueil, où l'utilisateur écrit ses propres chemins.

Le navigateur sait exécuter **XPath 1.0** nativement. Pour **XPath 3.1** et **XQuery 3.1**, le site embarque la bibliothèque **FontoXPath** (`fontoxpath.min.js`).

### 2.4 XQuery — des requêtes plus puissantes

XQuery ajoute à XPath les expressions **FLWOR** (`for`, `let`, `where`, `order by`, `return`), des fonctions d'agrégation et la construction de résultats. Exemple (classement national, disponible dans les exemples du site) :

```xquery
for $c in //candidat
let $v := sum(//national//resultat[@candidat = $c/@id]/@voix)
order by $v descending
return concat($c/prenom, ' ', $c/nom, ' : ', $v)
```

Ici, `$c/@id` est relié à `resultat/@candidat` : c'est le mécanisme de **référence par identifiant** (`ID` / `IDREF`) qui évite de recopier les informations d'un candidat dans chaque résultat.

### 2.5 XSLT — transformer du XML en HTML

XSLT est un langage **déclaratif** : une feuille de style décrit, par des *templates* (`<xsl:template match="…">`), comment chaque partie d'un document XML est transformée en un autre document (ici du HTML). Le navigateur applique la feuille avec l'objet `XSLTProcessor` (`importStylesheet`, `transformToFragment`). Le navigateur ne gère que **XSLT 1.0**.

**Chrome retire progressivement XSLT de ses navigateurs.** Pour que la page fonctionne partout, le projet inclut un *polyfill* (`lib/xslt-polyfill/`) qui fournit `XSLTProcessor` quand le navigateur ne l'a plus.

La page `xslt.html` a deux modes :

1. **Mode automatique (par défaut)** : à partir de n'importe quel XML collé ou importé, le site **écrit lui-même la feuille XSLT** (voir 2.6).
2. **Exemples du projet** : trois feuilles écrites à la main (`classement.xsl`, `region.xsl`, `presidents.xsl`), modifiables dans l'éditeur. `region.xsl` illustre les **paramètres XSLT** (`<xsl:param name="region">`).

### 2.6 Génération automatique de la feuille XSLT

La fonction `genererXslt()` (dans `xslt.js`) procède en trois temps.

1. **Analyse** : elle parcourt tous les éléments du document et retient, pour chaque nom d'élément, ses attributs, ses enfants, ses parents, et ceux de ses enfants qui se répètent dans un même parent.
2. **Classification** :
   - une **liste** : un élément dont les enfants portent tous le même nom et se répètent (`<bibliotheque>` contenant plusieurs `<livre>`) → affichée en **tableau**, une colonne par attribut et par sous-élément ;
   - un **bloc** : tout autre élément ayant des enfants → affiché avec son titre, ses attributs et ses enfants ;
   - une **feuille** (élément sans enfant) : son contenu est affiché par son parent.
3. **Écriture** : elle émet un `<xsl:template>` par type d'élément, en gérant les espaces de noms (préfixes déclarés automatiquement), les éléments répétés dans une cellule (séparés par des virgules), les éléments imbriqués (tableau dans une cellule) et une racine sans enfant.

Le résultat est une feuille XSLT 1.0 **modifiable à la main** : dès qu'on la modifie, la génération automatique se désactive pour ne pas écraser les changements.

### 2.7 SVG — un langage dérivé de XML

**SVG** (*Scalable Vector Graphics*) est un langage XML pour dessiner. La carte du Sénégal est un document SVG inclus dans `index.html` : chaque région est un élément `<path id="r-thies" d="…">`. L'**identifiant SVG est le même que l'identifiant de la région dans `elections.xml`** : c'est ce lien qui permet, au clic, de retrouver les données de la région avec XPath. La couleur d'une région est calculée à partir des résultats (vert si Faye est en tête, rouge si c'est Amadou Ba), avec une teinte plus foncée quand l'écart est grand.

### 2.8 DOM — analyse et lecture

Toutes les pages lisent leurs données avec le **DOM** : `DOMParser` pour construire l'arbre, `querySelector` et `getAttribute` pour lire un élément ou un attribut, `evaluate` (XPath) pour sélectionner des ensembles de nœuds. La page XSLT utilise aussi le DOM pour **sérialiser** le HTML produit.


---

## 3. Architecture et circulation des données

Le site est **entièrement statique** : aucun serveur applicatif, aucune base de données. Tout le traitement a lieu dans le navigateur.

```
 ┌────────────────────────── Navigateur de l'utilisateur ──────────────────────────┐
 │                                                                                 │
 │  index.html ──fetch──▶ elections.xml ──DOMParser──▶ arbre DOM                   │
 │     │                                                  │                        │
 │     │  SVG (carte) ◀── id = r-… ───── XPath (evaluate) ┤                        │
 │     │  champ de requêtes ── XPath 1.0 natif / FontoXPath (XPath 3.1, XQuery 3.1) │
 │                                                                                 │
 │  presidents.html ──fetch──▶ presidents.xml ──▶ DOM ──▶ durées calculées en JS   │
 │                                                                                 │
 │  xslt.html + xslt.js                                                            │
 │     XML collé / importé ──▶ genererXslt() ──▶ feuille XSLT                      │
 │     XML + XSLT ──▶ XSLTProcessor (ou polyfill) ──▶ HTML ──▶ aperçu + code coloré │
 └─────────────────────────────────────────────────────────────────────────────────┘
        ▲
        │ fichiers statiques servis tels quels
 ┌──────┴──────────────────────────────┐
 │ Serveur de fichiers (local, ou      │
 │ GitHub Pages )       │
 └─────────────────────────────────────┘
```

> **Pourquoi un serveur, même local ?** Les navigateurs interdisent à une page ouverte par double-clic (`file://`) de lire d'autres fichiers avec `fetch`. Il faut donc servir les fichiers par HTTP, par exemple avec `python -m http.server` (qui n'exécute aucun code du site : il se contente de renvoyer les fichiers).

---

## 4. Les fichiers, un par un

```
.
├── index.html            page « Présidentielle 2024 »
├── presidents.html       page « Présidents depuis 1960 »
├── xslt.html             page « Transformation XSLT »
├── xslt.js               code de la page XSLT
├── style.css             feuille de style commune
├── elections.xml         données de l'élection
├── elections.dtd         règles de validation (DTD) de elections.xml
├── elections.xsd         règles de validation (XML Schema) de elections.xml
├── presidents.xml        données des présidents
├── presidents.dtd        DTD de presidents.xml
├── presidents.xsd        XML Schema de presidents.xml
├── classement.xsl        exemple XSLT : classement national
├── region.xsl            exemple XSLT : résultats d'une région (paramètre)
├── presidents.xsl        exemple XSLT : tableau des présidents
├── fontoxpath.min.js     moteur XPath 3.1 / XQuery 3.1
├── lib/xslt-polyfill/    remplaçant de XSLTProcessor
├── img/                  photos des candidats et portraits des présidents
├── .gitignore            fichiers à ne pas versionner
└── README.md             ce document
```

### 4.1 Pages HTML

| Fichier | Rôle |
|---|---|
| **`index.html`** | Page d'accueil. Contient la structure HTML, le **SVG de la carte** (14 `<path>`) et un `<script>` en ligne qui : charge `elections.xml`, calcule les agrégats, colore la carte, remplit le récapitulatif, le panneau de région, les profils et exécute les requêtes. Fonctions principales : `agg()` (somme des voix et statistiques sous un nœud), `panneau()` (affichage d'une région), `colorerCarte()` (couleur selon le candidat en tête + clic), `recap()` (les 5 premiers), `profils()` (5 principaux + bouton « Voir les autres »), `executer()` (requêtes XPath/XQuery), `EXEMPLES` (six requêtes prêtes à l'emploi). |
| **`presidents.html`** | Charge `presidents.xml`, calcule la durée de chaque mandat (`duree()` : années et mois pleins entre `@debut` et `@fin`, ou jusqu'à aujourd'hui s'il n'y a pas de `@fin`), construit la frise proportionnelle et les cinq fiches. |
| **`xslt.html`** | Squelette de la page XSLT : quatre panneaux (XML, XSLT, code HTML, aperçu), boutons d'exemples, légende des couleurs. Aucun code : tout est dans `xslt.js`. |

### 4.2 JavaScript

| Fichier | Rôle |
|---|---|
| **`xslt.js`** | Cœur de la page XSLT : `analyser()` (lecture d'un XML avec message d'erreur lisible), `genererXslt()` (génération automatique de la feuille), `appliquer()` (transformation + aperçu + code HTML indenté + gestion des erreurs et des résultats vides), `joli()` (indentation du HTML), `telecharger()` (fichier `.html` complet), `choisir()` / `importer()` (exemples, import de fichiers `.xml` ou `.xsl`), `init()` (branchement des boutons). |
 
| **`fontoxpath.min.js`** | Bibliothèque FontoXPath 3.34.0 (XPath 3.1, XQuery 3.1), empaquetée en un seul fichier sous le nom global `fontoxpath`. Chargée par `index.html`. |
| **`lib/xslt-polyfill/`** | `xslt-polyfill.min.js` (point d'entrée), `dist/xslt-wasm.js` (moteur XSLT compilé en WebAssembly, chargé à la demande) et `LICENSE`. Chargé par `xslt.html` uniquement. |

> Le code de `xslt.js` est volontairement dans un fichier à part : un navigateur ou un outil qui analyserait mal du HTML dans un `<script>` en ligne ne peut alors pas le casser.

### 4.3 Style

| Fichier | Rôle |
|---|---|
| **`style.css`** | Variables de couleurs (drapeau), en-tête vert avec liseré jaune et rouge, menu en boutons, cartes, pied de page en trois bandes, onglets, éditeur sombre, classes de coloration `k-p`, `k-t`, `k-x`, `k-a`, `k-v`, `k-c`, `k-d`, `k-e`. Chaque page ajoute ses règles propres dans un bloc `<style>`. |

### 4.4 Données XML et leurs schémas

| Fichier | Rôle |
|---|---|
| **`elections.xml`** | Données de l'élection (voir [section 5](#5-les-données-xml-en-détail)). |
| **`elections.dtd`**, **`elections.xsd`** | Validation de `elections.xml` : structure, références, types, motifs des identifiants, unicité des résultats par bloc. |
| **`presidents.xml`** | Cinq présidents : rang, nom, prénom, parti, naissance, mandat (`debut`, `fin` absent = en fonction), photo. |
| **`presidents.dtd`**, **`presidents.xsd`** | Validation de `presidents.xml` ; le XSD impose en plus que deux présidents n'aient pas le même rang. |

### 4.5 Feuilles XSLT d'exemple

| Fichier | Transforme | Ce qu'elle illustre |
|---|---|---|
| **`classement.xsl`** | `elections.xml` → tableau du classement national | `xsl:for-each`, `xsl:sort`, variables, `format-number`, `xsl:decimal-format` (séparateurs français) |
| **`region.xsl`** | `elections.xml` → résultats d'une région | **paramètre** `region`, `sum()`, tri sur une valeur calculée, `xsl:if` |
| **`presidents.xsl`** | `presidents.xml` → tableau des présidents | `xsl:apply-templates`, `xsl:choose`, valeurs d'attribut dynamiques (`src="{photo/@href}"`) |

### 4.6 Images

Le dossier `img/` contient :

- **19 photos de candidats** nommées d'après l'identifiant du candidat sans le préfixe `c-` (`faye.jpg`, `ba.jpg`, `sall-khalifa.jpg`, `ndiaye-aly.jpg`…). Le nom est référencé dans `elections.xml` (`<photo href="img/faye.jpg"/>`).
- **4 portraits de présidents** : `president-senghor.jpg`, `president-diouf.jpg`, `president-wade.jpg`, `president-sall.jpg`. Le portrait du président Faye réutilise `img/faye.jpg`.

Si une image manque, la page affiche les initiales de la personne à la place.

### 4.7 Fichiers de configuration

| Fichier | Rôle |
|---|---|
| **`.gitignore`** | Liste ce que Git ne doit pas suivre (fichiers de systèmes ou d'éditeurs). |
 

---

## 5. Les données XML en détail

### 5.1 `elections.xml`

```
elections
└─ election  (id, type, tour, date)
   ├─ candidats
   │   └─ candidat (id="c-faye")
   │        nom, prenom, parti (sigle="PASTEF"), photo (href), [naissance], [profession], [biographie]
   ├─ national
   │    statistiques (inscrits, votants, nuls)
   │    resultats / resultat (candidat="c-faye", voix="2434751")
   ├─ regions
   │   └─ region (id="r-thies")
   │        nom
   │        departements
   │          └─ departement (id="d-mbour")
   │               nom, statistiques (bureaux, inscrits, votants, nuls), resultats / resultat…
   └─ diaspora
       └─ zone (id="z-europe-du-sud")
            nom, statistiques, resultats / resultat…
```

Principes de conception :

- **Candidats séparés des résultats**, reliés par `resultat/@candidat` (type `IDREF`) → `candidat/@id` (type `ID`) : aucune information recopiée.
- **Identifiants préfixés** : `c-` (candidat), `r-` (région), `d-` (département), `z-` (zone de diaspora). Un `ID` doit être unique dans tout le document ; le préfixe évite les collisions. Les `id` des régions sont les mêmes que les `id` des `<path>` du SVG.
- **Valeurs brutes uniquement** : voix et statistiques sont stockées, pas les pourcentages. Suffrages exprimés = votants − nuls.
- **Volume** : 19 candidats, 14 régions, 46 départements, 8 zones de diaspora, soit 1 045 résultats.

### 5.2 `presidents.xml`

```
presidents
└─ president (id="p-faye", rang="5")
     nom, prenom, parti (sigle), naissance,
     mandat (debut="2024-04-02", fin absent = en fonction), photo (href)
```

---

## 6. Étapes à suivre : lancer le site en local

1. **Récupérer le projet** : décompresser l'archive (ou cloner le dépôt, voir section 7). Garder l'arborescence telle quelle, en particulier le dossier `img/` et les fichiers `.js` à côté des pages.
2. **Ouvrir un terminal dans le dossier du projet.**
3. **Démarrer un serveur de fichiers** : `python -m http.server` (ou `python3 -m http.server` selon le système). Toute autre méthode équivalente convient (extension *Live Server* de VS Code, `npx serve`…).
4. **Ouvrir** `http://localhost:8000` dans le navigateur.
5. **Après une modification**, recharger la page en forçant le rafraîchissement du cache (Ctrl+F5) pour éviter de voir d'anciennes versions.

---

## 7. Étapes à suivre : publier sur GitHub avec Git

Le site étant statique, il se publie gratuitement avec **GitHub Pages**. À la fin, il sera accessible à l'adresse `https://<votre-compte>.github.io/<nom-du-depot>/`.


---

## 8. Sources, crédits et licences

| Élément | Source | Licence / remarque |
|---|---|---|
| Résultats nationaux | Résultats définitifs du Conseil constitutionnel et de la Direction générale des élections (DGE) | Données publiques officielles |
| Résultats par département et diaspora | Annexe II du rapport final de la mission d'observation électorale de l'Union européenne (présidentielle 2024) | Rapport public |
| Présidents et dates de mandat | Listes des présidents du Sénégal (Wikipédia, vie-publique.sn) ; dates de naissance : presse sénégalaise | À citer |
| Contours des régions | Natural Earth, via la *Highcharts Map Collection* 2.3.3, convertis en SVG | CC BY 4.0 (mention dans le pied de page de l'accueil) |
| FontoXPath 3.34.0 | [github.com/FontoXML/fontoxpath](https://github.com/FontoXML/fontoxpath) | MIT |
| xslt-polyfill 1.0.39 | [github.com/mfreed7/xslt_polyfill](https://github.com/mfreed7/xslt_polyfill) | BSD-3-Clause (fichier `lib/xslt-polyfill/LICENSE`) |
| Photos des candidats et portraits | Images de presse (planche de photographies et image « Sénégal : d'un président à l'autre ») fournies par l'auteur du projet | **Droits d'auteur à vérifier avant publication publique** ; résolution faible (environ 100 à 140 pixels de large) |




---

## 9. Limites et évolutions possibles

**Limites connues**

- **XSLT 1.0 seulement** : c'est la version gérée par les navigateurs et par le polyfill.
- **La validation DTD/XSD n'est pas faite dans le navigateur** : elle se fait avec `xmllint` (section 8).
- **La feuille XSLT générée est volontairement générique** : elle affiche les données telles quelles, sans mise en forme sur mesure.
- Le site n'est pas conçu pour un très gros XML : la page XSLT affiche l'intégralité du résultat.

**Technologies XML non illustrées**

Le sujet du projet mentionnait aussi la **liaison** (XLink, XPointer), l'**analyse par événements** (SAX, StAX), les **bases de données XML** (BaseX, eXist-db) et le **web sémantique** (RDF, OWL). Ils n'ont pas été retenus dans cette version. Le XML se prête bien à des extensions :

- **XLink** pour relier un candidat à sa fiche dans `elections.xml` ;
- **BaseX** ou **eXist-db** pour stocker les documents dans une vraie base et les interroger en XQuery côté serveur ;
- **RDF** : le modèle « candidat – résultat – circonscription » se transpose naturellement en triplets.