# Blockchain Demo · XRPL Commons

Une démonstration interactive pour comprendre, étape par étape, comment fonctionne une blockchain : du cahier de comptes au registre distribué, et comment la cryptographie le protège. Tout se passe dans le navigateur. On modifie une donnée, et on voit aussitôt ce que cela change.

**[Essayer la démo en ligne](https://dbcabc.github.io/blockchain-demo/)**

Ce projet s'appuie sur la démo open source d'[Anders Brownworth](https://github.com/anders94/blockchain-demo).

![Page d'accueil de la démo, avec la liste des six étapes](docs/captures/accueil.png)

## Le parcours

### 1. Registre

Qu'est-ce qu'un registre, et que se passe-t-il quand une seule personne le tient ? La page se termine par une animation, à faire avancer clic par clic : un cahier papier se transforme en chaîne de blocs.

![Trois pages du cahier devenues trois blocs reliés par des chaînes](docs/captures/registre.png)

### 2. Hash

On tape un texte et on regarde son empreinte SHA-256 changer à chaque lettre. Un mode d'emploi en cinq dessins résume ce qu'il faut retenir.

![Un texte et son empreinte SHA-256](docs/captures/hash.png)

### 3. Block

Un bloc contient un numéro, un nonce et des données. Le miner, c'est chercher le nonce qui donne un hash commençant par `0000`.

![Un bloc miné, dont le hash commence par quatre zéros](docs/captures/block.png)

### 4. Blockchain

Chaque bloc recopie le hash du bloc précédent. Si on en modifie un, sa chaîne se rompt et tous les blocs suivants passent au rouge. Il faut alors les miner à nouveau, un par un. Le petit motif coloré est dessiné à partir du hash, pour voir d'un coup d'œil qu'il a changé.

![Une chaîne rompue à partir du troisième bloc](docs/captures/blockchain.png)

### 5. Distributed

Quatre ordinateurs gardent chacun leur copie de la chaîne. Celle qui est falsifiée ressort en rouge. Même minée à nouveau, elle reste rejetée, car elle est différente des autres.

![Quatre copies côte à côte, celle de l'ordinateur B est rejetée](docs/captures/distributed.png)

### 6. Cryptographie

Des méthodes historiques, de la scytale à Enigma, puis la clé publique et la clé privée en animation. Des formulaires permettent de chiffrer un message et de signer une transaction avec de vraies clés, créées dans le navigateur. La page se termine par les enjeux post-quantiques.

![Bob ouvre le coffre avec sa clé privée](docs/captures/cryptographie.png)

## Lancer la démo

Il faut [Node.js](https://nodejs.org/).

```bash
git clone https://github.com/dbcabc/blockchain-demo.git
cd blockchain-demo
npm install
npm start
```

La démo s'ouvre ensuite sur <http://localhost:3000>. Si ce port est déjà pris, on peut en choisir un autre :

```bash
PORT=3101 npm start
```

### Avec Docker

```bash
docker compose up -d
```

## Régler la difficulté du minage

Le nombre de zéros demandés se règle avec `difficultyMajor`, au début de `public/javascripts/blockchain.js`. Chaque zéro ajouté rend le minage 16 fois plus long.

Les blocs d'exemple sont minés pour quatre zéros. Avec une difficulté plus élevée, ils s'affichent donc en rouge à l'ouverture de la page.

## Licence

Ce projet est distribué sous licence MIT. Voir le fichier [LICENSE](LICENSE).

## Contact

Une question ou une idée ? Retrouvez-nous sur le site d'XRPL Commons : [xrpl-commons.org](https://www.xrpl-commons.org/).
