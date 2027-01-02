# Applic

Lanceur local de projets web pour Windows. Démarrez le frontend et le backend d’une application en un clic, sans ouvrir d’éditeur ni de terminal. Idéal pour les démos devant un client ou pour vos soutenances.

![Aperçu d’Applic](capture.png)

## Fonctionnalités

- Démarrage et arrêt du frontend et du backend en un clic
- Plusieurs commandes par service, lancées en parallèle
- Logs en direct dans un panneau latéral
- Détection des URLs dans les logs, avec bouton de copie
- Logo personnalisé pour chaque application
- Vue en cartes ou en liste, et recherche instantanée
- Aucune dépendance `npm`, interface utilisable hors ligne

## Prérequis

- Windows 10 ou 11
- [Node.js](https://nodejs.org) 18 ou plus récent
- Les outils nécessaires à vos propres projets (npm, PHP, Python, etc.)

## Installation

```bash
git clone https://github.com/Nward-N/Lanceur-Applic.git
cd Lanceur-Applic
```

Aucun `npm install` n’est nécessaire.

## Démarrage

Double-cliquez sur `Lancer-Dashboard.vbs`. Le tableau de bord s’ouvre sur <http://localhost:4545>.

Pour un accès depuis le Bureau : clic droit sur le fichier, puis **Envoyer vers → Bureau (créer un raccourci)**.

Vous pouvez aussi lancer le serveur à la main avec `node server.js`.

## Utilisation

1. Cliquez sur **Nouvelle Application**.
2. Renseignez le nom, les dossiers, les commandes (une par ligne) et l’URL.
3. Cliquez sur **Start**, puis sur **Ouvrir l’app**.
4. En fin de démo, cliquez sur **Quitter** pour arrêter tous les projets.

Exemple :

| Champ | Valeur |
|---|---|
| Dossier Frontend | `C:\Projets\boutique\front` |
| Commandes Frontend | `npm run dev` |
| Dossier Backend | `C:\Projets\boutique\api` |
| Commandes Backend | `php artisan serve` |
| URL | `http://localhost:5173` |

Les commandes d’un même service démarrent en même temps. Pour les enchaîner, écrivez-les sur une seule ligne avec `&&`.

## Accès depuis le réseau local

Vos serveurs doivent écouter sur le réseau, par exemple `npm run dev -- --host` (Vite) ou `php artisan serve --host=0.0.0.0` (Laravel). Utilisez ensuite l’adresse IP du PC (`ipconfig`). Le tableau de bord lui-même reste accessible uniquement depuis ce PC.

## Structure

```
server.js              Serveur Node.js et gestion des processus
index.html             Interface
Lancer-Dashboard.vbs   Démarrage sans fenêtre
projects.json          Vos applications (créé automatiquement)
```

## Sécurité

- Applic exécute les commandes que vous saisissez : n’ajoutez que des commandes de confiance.
- Le serveur écoute uniquement sur `127.0.0.1`.
- Ne publiez pas `projects.json`, qui peut contenir des chemins ou des noms de clients. Ajoutez au `.gitignore` :

```
projects.json
projects.json.tmp
lanceur.log
```

## Dépannage

| Problème | Solution |
|---|---|
| Rien ne s’ouvre | Consultez `lanceur.log` et vérifiez `node -v`. |
| Le script `.vbs` ne se lance pas | VBScript est peut-être désactivé sur votre Windows : utilisez `node server.js`. |
| Un port reste occupé | `netstat -ano \| findstr :PORT`, puis `taskkill /PID numero /T /F`. |
| Un projet ne démarre pas | Vérifiez le dossier, la commande et les logs. |

## Licence

Distribué sous licence MIT. Voir le fichier `LICENSE`.
