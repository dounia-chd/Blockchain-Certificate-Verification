# Blockchain Certificate Verification System

API **Node.js (Express)** + **MySQL** + contrat **Ethereum** (Hardhat / Ganache). Le frontend React parle à `http://localhost:5000/api/v1` par défaut.

## Getting Started

## Prerequisites

- Node.js 18+
- MySQL (même schéma que l’ancien projet SQLAlchemy : tables `users`, `schools`, `certificates`, `verify_certificate`, `admins`)
- Réseau local Ethereum (Hardhat `8545` ou Ganache `7545`) pour les routes blockchain

## Installing

Clone the repository:

```
git clone https://github.com/dounia-chd/Blockchain-Certificate-Verification.git
```

## start the frontend

```
cd frontend
```

install the react dependencies

```
npm i
```

start development server

```
npm start
```

## start backend application (Node.js)

```
cd Backend-node
```

```
npm install
```

Copiez `Backend-node/env.example` vers `Backend-node/.env` : `SECRET_KEY`, MySQL (`BCV_MYSQL_*` — voir base **`certificat`** via `database/init_certificat.sql`), puis `RPC_URL` et `CONTRACT_ADDRESS` après déploiement du contrat.

```
npm start
```

API : http://127.0.0.1:5000/api/v1/status

## Base de données « certificat »

Création du schéma (base + utilisateur MySQL + tables) :

```
mysql -u root -p < database/init_certificat.sql
```

Sous Windows (PowerShell) :

```
powershell -ExecutionPolicy Bypass -File database/setup-certificat.ps1
```

Identifiants par défaut dans le script : base **`certificat`**, utilisateur **`certificat`** / mot de passe **`certificat_pwd`** — à changer en production.

Sous Linux / macOS : `bash database/setup-certificat.sh` (utilisateur MySQL en argument, défaut `root`).

**Base déjà créée** (ajout PDF, journaux connexion, lectures blockchain) :

```
mysql -u root -p certificat < database/migrate_pdf_and_audit.sql
```

> **Reliquat `Backend/`** : si un dossier `Backend/contracts` est encore présent (fichiers verrouillés sous Windows), fermez les terminaux / l’IDE qui pointent dessus puis supprimez manuellement tout le dossier `Backend`. Les contrats et Hardhat sont désormais dans **`contracts/`** à la racine du projet.

## Configuration

Variables principales (fichier `.env` dans `Backend-node`) :

```
BCV_MYSQL_USER, BCV_MYSQL_PWD, BCV_MYSQL_HOST, BCV_MYSQL_DB
BCV_API_HOST, BCV_API_PORT
SECRET_KEY (JWT + hash des certificats on-chain)
RPC_URL, CONTRACT_ADDRESS
BCV_CONTRACT_ARTIFACT (optionnel, chemin vers CertificateVerifier.json)
```

Côté frontend, optionnel : `REACT_APP_API_URL=http://localhost:5000/api/v1`

## Blockchain Integration

Contrats Solidity dans **`contracts/`** (Hardhat).

```
cd contracts
npm install
npx hardhat compile
npx hardhat node
```

Déploiement (autre terminal, nœud local sur le port 8545) :

```
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

Copiez l’adresse du contrat dans `Backend-node/.env` : `CONTRACT_ADDRESS=...`

## Contributing

Contributions are welcome! Please read the CONTRIBUTING.md file for more information.

## License

This project is licensed under the MIT License - see the LICENSE.md file for details.
