const fs = require("fs");
const path = require("path");
const { Web3 } = require("web3");

function loadArtifact() {
  const explicit = process.env.CONTRACT_ARTIFACT_PATH;
  const candidates = [
    explicit,
    path.join(
      __dirname,
      "../../contracts/artifacts/contracts/Certificate.sol/CertificateVerifier.json"
    ),
    path.join(
      __dirname,
      "../../contracts/build/contracts/CertificateVerifier.json"
    ),
  ].filter(Boolean);

  for (const p of candidates) {
    const resolved = path.resolve(p);
    if (fs.existsSync(resolved)) {
      const raw = JSON.parse(fs.readFileSync(resolved, "utf8"));
      return { abi: raw.abi, bytecode: raw.bytecode };
    }
  }
  throw new Error(
    "Artifact introuvable. Compilez le contrat (npx hardhat compile ou truffle compile) " +
      "ou définissez CONTRACT_ARTIFACT_PATH vers CertificateVerifier.json"
  );
}

function createWeb3Contract() {
  const rpc = process.env.RPC_URL || "http://127.0.0.1:8545";
  const address = process.env.CONTRACT_ADDRESS;
  if (!address) {
    throw new Error("CONTRACT_ADDRESS manquant dans .env");
  }
  const { abi } = loadArtifact();
  const web3 = new Web3(rpc);
  const contract = new web3.eth.Contract(abi, address);
  return { web3, contract };
}

module.exports = { loadArtifact, createWeb3Contract };
