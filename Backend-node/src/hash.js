const crypto = require("crypto");

/**
 * Approximation de str(datetime.utcnow()) en Python pour la même chaîne que Flask.
 */
function pythonUtcNowStr(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const y = date.getUTCFullYear();
  const mo = pad(date.getUTCMonth() + 1);
  const d = pad(date.getUTCDate());
  const h = pad(date.getUTCHours());
  const mi = pad(date.getUTCMinutes());
  const s = pad(date.getUTCSeconds());
  const micros = String(date.getUTCMilliseconds() * 1000).padStart(6, "0");
  return `${y}-${mo}-${d} ${h}:${mi}:${s}.${micros}`;
}

/**
 * Reproduit la logique Flask (hashlib.sha3_256 + chaîne UTF-8).
 */
function generateCertificateHashBytes32Hex({
  name,
  schoolName,
  schoolMajor,
  schoolDepartment,
  certificateId,
  secretKey,
}) {
  const utcNow = pythonUtcNowStr();
  const str = `${name}${schoolName}${schoolMajor}${schoolDepartment}${certificateId}${utcNow}${secretKey}`;
  const digest = crypto.createHash("sha3-256").update(str, "utf8").digest();
  return "0x" + digest.toString("hex");
}

module.exports = { generateCertificateHashBytes32Hex, pythonUtcNowStr };
