/**
 * Crée .env à partir de env.example si .env est absent (après npm install).
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const envPath = path.join(root, ".env");
const examplePath = path.join(root, "env.example");

if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
  fs.copyFileSync(examplePath, envPath);
  console.log("[Backend-node] Fichier .env créé à partir de env.example — éditez SECRET_KEY si besoin.");
}
