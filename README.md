# Vigil

Vigil montre l'état d'un serveur et de ses conteneurs Docker sur une seule page. Il envoie un e-mail quand un seuil est dépassé, et permet de démarrer, d'arrêter ou de redémarrer un conteneur.

![Tableau de bord : serveur, conteneurs et réponse des applications](docs/images/vigil-tableau.jpg)

## Sommaire

- [Fonctions](#fonctions)
- [Cas d'usage](#cas-dusage)
- [Comment ça marche](#comment-ça-marche)
- [Installer](#installer)
- [Utiliser](#utiliser)
- [Visite guidée](#visite-guidée)
- [Ouvrir l'accès](#ouvrir-laccès)
- [Configurer](#configurer)
- [Sauvegarder et restaurer](#sauvegarder-et-restaurer)
- [Mettre à jour](#mettre-à-jour)
- [Arrêter ou désinstaller](#arrêter-ou-désinstaller)
- [API](#api)
- [Dépannage](#dépannage)
- [Questions fréquentes](#questions-fréquentes)
- [Sécurité et limites](#sécurité-et-limites)
- [Commandes utiles](#commandes-utiles)
- [Contenu du dépôt](#contenu-du-dépôt)
- [Glossaire](#glossaire)
- [Travailler sur le code](#travailler-sur-le-code)
- [Licence](#licence)

## Fonctions

- Processeur, mémoire, charge et durée de fonctionnement du serveur.
- Place libre sur le disque, et place prise par les images et volumes Docker.
- État de chaque conteneur, sa consommation et ses redémarrages.
- Réponse HTTP des adresses que vous ajoutez.
- E-mail au dépassement d'un seuil, puis au retour à la normale.
- Démarrage, arrêt et redémarrage d'un conteneur en un clic.

## Cas d'usage

**Un serveur personnel.** Installez Vigil, ajoutez l'adresse de vos sites, activez les e-mails. Vous saurez qu'un disque se remplit avant la panne.

**Un petit parc de services Docker.** Gardez la page ouverte pendant une mise à jour. Un conteneur qui redémarre en boucle se repère à son compteur.

**Dépanner à distance.** Un service ne répond plus : redémarrez son conteneur depuis votre téléphone, à travers le VPN.

## Comment ça marche

```mermaid
flowchart LR
  N[Navigateur] -->|port 3000| V[vigil<br>interface, mesures, alertes]
  V --> F[vigil-filtre]
  F --> D[Docker]
  V --> A[Applications surveillées]
  V -. alertes .-> S[Serveur SMTP]
```

Toutes les 20 secondes au départ, Vigil mesure le serveur, demande l'état des conteneurs et teste vos adresses. Il compare aux seuils et n'écrit qu'au changement : un e-mail au début du problème, un autre à la fin.

| Conteneur | Rôle | Port | Données |
|---|---|---|---|
| `vigil` | Interface, mesures, e-mails | 3000, sur la machine seulement | Volume `vigil_data` : réglages |
| `vigil-filtre` | Seul à parler à Docker, avec une liste courte d'ordres | aucun | aucune |

### Adresses contactées

Vigil contacte les adresses que vous ajoutez et votre serveur SMTP. Rien d'autre ne sort.

## Installer

Il faut une machine Linux ou macOS avec Docker, son plugin `docker compose`, `git` et `openssl`. Sous Linux, si Docker manque : `curl -fsSL https://get.docker.com | sudo sh`. Vigil est léger : 256 Mo de mémoire suffisent. Installez-le sur le serveur à surveiller.

### Avec le script

```bash
git clone https://github.com/PasTeeke/Vigil.git
cd Vigil
ADMIN_EMAIL=vous@exemple.fr ./install.sh
```

Remplacez l'adresse par la vôtre : elle sert d'identifiant. Le script :

1. crée `.env` à partir de `.env.example` et y écrit des secrets tirés au hasard ;
2. construit les images et démarre les conteneurs ;
3. attend que l'application réponde ;
4. affiche l'adresse, l'identifiant et le mot de passe.

L'interface est alors sur `http://localhost:3000`. Le mot de passe reste lisible dans `.env`, à la ligne `SEED_ADMIN_PASSWORD`. Relancer le script ne change pas un `.env` déjà présent.

### À la main

```bash
cp .env.example .env
chmod 600 .env
```

Remplissez dans `.env` :

- `JWT_SECRET` : le résultat de `openssl rand -hex 32` ;
- `SEED_ADMIN_EMAIL` et `SEED_ADMIN_PASSWORD` : votre premier compte.

Puis démarrez :

```bash
docker compose up -d --build
```

Deux conteneurs démarrent : `vigil`, l'application, et `vigil-filtre`, le seul à parler à Docker. Ne l'arrêtez pas : sans lui, Vigil ne voit plus rien. `docker start vigil-filtre` le relance.

## Utiliser

La page se rafraîchit toutes les 15 secondes. « Actualiser » force une mesure.

Dans l'onglet *Configuration* :

1. Réglez les seuils du processeur, de la mémoire et du disque, en pourcentage.
2. Remplissez le serveur SMTP et cliquez sur « Envoyer un e-mail de test ». Avec Gmail, il faut un mot de passe d'application.
3. Cochez « Activer les alertes e-mail ».
4. Ajoutez les applications à surveiller, avec leur nom et leur adresse.
5. Cliquez sur « Enregistrer ».

Un e-mail part quand un seuil est franchi, quand un conteneur s'arrête ou quand une adresse ne répond plus. Un autre part au retour à la normale. Une réponse 401 ou 403 compte comme « en ligne » : l'application répond, elle demande juste un mot de passe.

### Lire les mesures

| Mesure | Repère |
|---|---|
| Processeur | Un pic est normal. Une valeur haute pendant plusieurs minutes mérite un regard |
| Mémoire | Au-delà de 90 %, le système risque de tuer un conteneur |
| Charge | À comparer au nombre de cœurs. Une charge de 4 sur 2 cœurs veut dire que des tâches attendent |
| Disque | Un disque plein arrête les bases de données. Agissez dès 80 % |
| Redémarrages | Un compteur qui monte seul signale un conteneur qui plante |

Pour libérer de la place, `docker system df` montre ce qui en prend, et `docker image prune` efface les images sans nom. Lisez ce que la commande annonce avant de confirmer.

### Quand part un e-mail

| Situation | E-mail |
|---|---|
| Processeur, mémoire ou disque au seuil ou au-dessus | Alerte, puis retour à la normale |
| Conteneur arrêté ou qui redémarre | Alerte, puis retour à la normale |
| Application injoignable | Alerte, puis retour à la normale |
| Le problème dure | Aucun nouvel e-mail |

L'état est gardé en mémoire. Si Vigil redémarre pendant un problème, l'alerte repart une fois.

## Visite guidée

Les captures montrent des données fictives.

### Tableau de bord

![Tableau de bord : serveur, conteneurs et applications](docs/images/vigil-tableau.jpg)

L'état du serveur en haut, puis les applications surveillées et les conteneurs. La date de la dernière mesure est affichée.

### Conteneurs

![Liste des conteneurs avec leur consommation](docs/images/vigil-conteneurs.jpg)

Pour chaque conteneur : état, processeur, mémoire, redémarrages, et les boutons pour l'arrêter, le démarrer ou le redémarrer.

### Configuration

![Seuils, SMTP et applications à surveiller](docs/images/vigil-configuration.jpg)

Seuils, serveur d'e-mail et adresses à tester. Pensez à enregistrer avant d'envoyer l'e-mail de test.

### Téléphone

![Vigil sur un téléphone](docs/images/vigil-mobile.jpg)

La même page sur un petit écran, pour vérifier un serveur en déplacement.

### Mode sombre

![Le tableau de bord en mode sombre](docs/images/vigil-sombre.jpg)

Le bouton en bas du menu change de thème. Le choix est gardé dans le navigateur.

## Ouvrir l'accès

Après l'installation, Vigil ne répond que sur la machine elle-même. Trois façons de l'ouvrir :

### Tunnel SSH

Rien à changer sur le serveur. Depuis votre poste :

```bash
ssh -L 3000:127.0.0.1:3000 vous@serveur
```

Ouvrez ensuite `http://localhost:3000`.

### Réseau privé

Mettez l'adresse privée du serveur dans `BIND_IP` (fichier `.env`), puis lancez `docker compose up -d`. Le trafic passe en clair : gardez ce mode pour un réseau de confiance.

### Domaine en HTTPS

Faites pointer le domaine vers le serveur, ouvrez les ports 80 et 443, puis :

```bash
DOMAIN=vigil.exemple.fr ./install.sh --https
```

Caddy demande le certificat à Let's Encrypt et le renouvelle. Le port 3000 n'est plus publié. La commande marche aussi sur une installation locale déjà en place : les données restent. Elle enregistre le domaine dans `.env`, sous le nom `DOMAIN`.

Avec ce mode, toute commande Compose lancée à la main prend les deux fichiers :

```bash
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d
```

### Derrière un proxy que vous avez déjà

Proxy installé sur le serveur (nginx, HAProxy, Caddy) : gardez l'installation locale, envoyez le domaine vers `127.0.0.1:3000` et mettez `TRUST_PROXY=true` dans `.env`.

Proxy en conteneur : lancez `./install.sh --proxy`. Vigil rejoint le réseau Docker `edge` sans publier de port. Raccordez votre proxy à ce réseau et envoyez le domaine vers `vigil:3000`. Avec Caddy :

```
vigil.exemple.fr {
    reverse_proxy vigil:3000
}
```

## Configurer

Tous les réglages de démarrage sont dans `.env`. Après un changement, lancez `docker compose up -d`. Ne publiez jamais ce fichier : il contient vos secrets, et `.gitignore` l'exclut de git. « Créé » veut dire qu'`install.sh` tire la valeur au hasard.

### À remplir

| Variable | Valeur de départ | Rôle |
|---|---|---|
| `JWT_SECRET` | créé | Signe les connexions. 32 caractères au moins. Le changer déconnecte tout le monde |
| `SEED_ADMIN_EMAIL` | `admin@vigil.local` | Identifiant du premier administrateur |
| `SEED_ADMIN_PASSWORD` | créé | Son mot de passe. Pour le changer, modifiez cette ligne |
| `ORG_NAME` | `Vigil` | Nom affiché |

### Réseau

| Variable | Valeur de départ | Rôle |
|---|---|---|
| `BIND_IP` | `127.0.0.1` | Adresse d'écoute. IP du réseau local, ou `0.0.0.0` pour toutes |
| `TRUST_PROXY` | `false` | `true` si un proxy est placé devant. Laissez `false` sinon : un client pourrait mentir sur son adresse IP |
| `DOMAIN` | vide | Domaine servi en HTTPS. Rempli par `./install.sh --https` |

### Mesures

| Variable | Valeur de départ | Rôle |
|---|---|---|
| `POLL_SEC` | `20` | Secondes entre deux mesures. 5 au moins |

Les seuils, le SMTP et les adresses surveillées se règlent à l'écran et sont gardés dans le volume `vigil_data`.

Vigil a un seul compte, celui du `.env`.

## Sauvegarder et restaurer

```bash
./backup.sh                    # dans backups/
./backup.sh /mnt/sauvegardes   # dans un autre dossier
```

L'archive contient les réglages et le fichier `.env`. Vigil continue de tourner. Les 14 dernières archives sont gardées, ou un autre nombre avec `KEEP=30 ./backup.sh`.

Pour une sauvegarde chaque nuit à 2 h 17, ajoutez cette ligne avec `crontab -e`, en adaptant les chemins. Choisissez si possible un autre disque :

```
17 2 * * * /chemin/vers/Vigil/backup.sh /mnt/sauvegardes
```

### Chiffrer les archives

Une archive contient des mots de passe. Pour la chiffrer, créez une fois un fichier de clé :

```bash
(umask 077; openssl rand -hex 32 > ~/.vigil-backup.key)
```

Donnez ensuite son chemin à `backup.sh`, `restore.sh` et `update.sh`, y compris dans la ligne `crontab` :

```bash
BACKUP_KEY_FILE=~/.vigil-backup.key ./backup.sh
```

Gardez une copie de la clé hors du serveur. Sans elle, l'archive est perdue.

### Restaurer

```bash
./restore.sh backups/vigil-2027-01-31_021700.tar.gz
```

Le script sauvegarde les données actuelles, puis les remplace. Sur une machine neuve, clonez le dépôt et lancez la même commande : elle installe d'abord Vigil avec le `.env` de l'archive. Si l'ancienne installation était en HTTPS, lancez ensuite `./install.sh --https`.

## Mettre à jour

```bash
./update.sh
```

Le script sauvegarde, récupère la nouvelle version, reconstruit et vérifie que Vigil répond. Sinon, il remet l'ancienne version avec ses données. Il signale aussi les réglages ajoutés à `.env.example`. Vigil s'arrête quelques secondes au redémarrage.

Les changements de chaque version sont dans [CHANGELOG.md](CHANGELOG.md).

## Arrêter ou désinstaller

```bash
docker compose stop       # arrêter, tout garder
docker compose start      # relancer
docker compose down       # supprimer les conteneurs, garder les données
docker compose down -v    # tout supprimer, données comprises
```

La dernière commande est définitive.

## API

L'interface passe par une API JSON que vous pouvez appeler. Les exemples utilisent `curl` et `jq`.

```bash
JETON=$(curl -s http://localhost:3000/api/login -H 'Content-Type: application/json' \
  -d '{"email":"vous@exemple.fr","password":"votre mot de passe"}' | jq -r .token)

curl -s http://localhost:3000/api/snapshot -H "Authorization: Bearer $JETON"
```

| Requête | Effet |
|---|---|
| `GET /api/snapshot` | Dernière mesure |
| `POST /api/refresh` | Mesure tout de suite |
| `GET /api/config`, `PUT /api/config` | Réglages |
| `POST /api/test-mail` | E-mail d'essai |
| `POST /api/container/:id/:action` | `start`, `stop` ou `restart` |
| `GET /api/health` | État du serveur, sans jeton |

## Dépannage

Commencez par le journal :

```bash
docker compose ps
docker compose logs --tail 50 backend
```

| Problème | Cause probable | Que faire |
|---|---|---|
| `JWT_SECRET` refusé au démarrage | Valeur vide, trop courte ou recopiée du modèle | Mettez le résultat de `openssl rand -hex 32` dans `.env`, puis `docker compose up -d` |
| Page inaccessible depuis un autre poste | L'application n'écoute que sur la machine | Voir [Ouvrir l'accès](#ouvrir-laccès) |
| « port is already allocated » | Un autre programme utilise le port 3000 | Arrêtez-le, ou changez le premier `3000` de la ligne `ports` dans `docker-compose.yml` |
| Certificat HTTPS refusé par le navigateur | Le domaine ne pointe pas vers le serveur, ou le port 80 est fermé | Corrigez, puis lisez `docker compose -f docker-compose.yml -f docker-compose.https.yml logs caddy` |
| Un changement dans `.env` ne fait rien | Le conteneur garde les anciennes valeurs | `docker compose up -d` (pas `restart`) |
| Aucun conteneur dans la liste | `vigil-filtre` est arrêté | `docker start vigil-filtre` |
| Pas d'e-mail | Alertes non cochées, ou SMTP refusé | Bouton de test dans *Configuration* |
| Une application est « hors ligne » alors qu'elle marche | `localhost` désigne le conteneur de Vigil | Utilisez le domaine ou l'IP du serveur |
| Mot de passe oublié |  | Changez `SEED_ADMIN_PASSWORD` dans `.env`, puis `docker compose up -d` |

## Questions fréquentes

**Vigil surveille-t-il plusieurs serveurs ?**
Non. Il faut un Vigil par serveur. Vous pouvez quand même tester l'adresse web d'une application située ailleurs.

**Pourquoi un conteneur arrêté exprès déclenche-t-il une alerte ?**
Vigil ne connaît pas votre intention. Supprimez le conteneur s'il ne sert plus.

**Peut-on voir les journaux d'un conteneur ?**
Pas dans Vigil. Utilisez `docker logs` sur le serveur. Le filtre refuse cette lecture.

**Y a-t-il un historique ?**
Non, seulement l'instant présent. Pour des courbes, regardez du côté de Prometheus et Grafana.

**Qui surveille Vigil ?**
Personne, et il tombe avec son serveur. Un test extérieur sur `/api/health` comble ce manque.

## Sécurité et limites

Vigil ne touche pas directement à Docker. Le conteneur `vigil-filtre` n'accepte que ces ordres : lister les conteneurs, lire leur état et leur consommation, les démarrer, les arrêter, les redémarrer. Il refuse de créer un conteneur, d'en supprimer un ou d'y lancer une commande. Les variables d'environnement, où se trouvent souvent des mots de passe, sont retirées des réponses. Du disque du serveur, Vigil ne voit que le fichier `/etc/hostname`, qui suffit à mesurer la place libre.

- Qui ouvre le compte administrateur peut arrêter tous vos conteneurs. Gardez Vigil sur un accès privé.
- Le filtre garde l'accès complet à Docker. Il ne publie aucun port.
- Le mot de passe SMTP est en clair dans le volume `vigil_data` et dans les sauvegardes.
- Pas d'historique ni de courbes : l'écran montre l'instant présent.
- Vigil surveille le serveur où il tourne. Si ce serveur tombe, aucune alerte ne part.
- Vigil n'a pas reçu d'audit de sécurité externe.

## Commandes utiles

À lancer depuis le dossier du dépôt.

| Commande | Effet |
|---|---|
| `./install.sh` | Crée `.env`, construit les images, démarre et affiche les identifiants |
| `DOMAIN=vigil.exemple.fr ./install.sh --https` | Pareil, avec un certificat Let's Encrypt |
| `./install.sh --proxy` | Pareil, derrière un proxy en conteneur |
| `./backup.sh [dossier]` | Fait une archive de la base, des fichiers et du `.env` |
| `./restore.sh <archive>` | Remet une archive, après avoir sauvegardé l'état actuel |
| `./update.sh` | Sauvegarde, installe la nouvelle version, et revient en arrière si elle ne répond pas |
| `docker compose ps` | État des conteneurs |
| `docker compose logs -f backend` | Journal en direct, Ctrl+C pour sortir |
| `docker compose restart backend` | Redémarre sans relire `.env` |
| `docker compose up -d` | Applique un changement du `.env` |
| `curl http://localhost:3000/api/health` | Répond quand l'application tourne |

## Contenu du dépôt

| Chemin | Rôle |
|---|---|
| `backend/src/` | Code du serveur |
| `backend/public/` | Interface web, polices et bibliothèques, servies sans CDN |
| `backend/src/filtre.js` | Ordres Docker permis |
| `docker-compose.yml` | Installation de base |
| `docker-compose.https.yml`, `Caddyfile` | HTTPS automatique avec Caddy |
| `docker-compose.together.yml` | Installation derrière un proxy en conteneur |
| `.env.example` | Modèle de configuration, à copier en `.env` |
| `tests/run.sh` | Vérifications lancées aussi par GitHub |
| `CHANGELOG.md` | Ce qui change à chaque version |

## Glossaire

| Mot | Sens |
|---|---|
| Charge | Nombre moyen de tâches qui tournent ou attendent |
| Conteneur | Application isolée, lancée par Docker |
| Seuil | Valeur à partir de laquelle une alerte part |
| SMTP | Protocole d'envoi des e-mails |
| Volume | Espace où un conteneur garde ses données |

## Travailler sur le code

Le back-end Node.js (Express) sert l'API et une page HTML sans étape de build. `backend/src/filtre.js` contient la liste des ordres Docker permis : une nouvelle fonction qui parle à Docker doit y être ajoutée.

```bash
npm --prefix backend ci
tests/run.sh
```

`tests/run.sh` vérifie les pages, le refus des secrets d'exemple, le filtre Docker, les scripts et les fichiers Compose. Il n'a besoin ni de base ni de conteneur. Sur GitHub, chaque proposition lance ces tests, cherche les failles connues dans les dépendances et construit l'image. Dependabot propose les mises à jour chaque semaine.

Pour publier une version : complétez `CHANGELOG.md`, puis `git tag v2.4.0` et `git push --tags`.

## Licence

[MIT](LICENSE). Le dépôt contient aussi les polices Atkinson Hyperlegible Next et Mono, Cytoscape.js, asciinema-player et les icônes Lucide, avec leur licence dans `backend/public/suite/`.
