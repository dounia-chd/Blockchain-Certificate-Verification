const mysql = require("mysql2/promise");
const crypto = require("crypto");
const bcrypt = require("bcrypt");

let pool;

function getPool() {
  if (pool) return pool;
  const host = process.env.BCV_MYSQL_HOST;
  const user = process.env.BCV_MYSQL_USER;
  const password = process.env.BCV_MYSQL_PWD;
  const database = process.env.BCV_MYSQL_DB;
  if (!host || !user || !database) return null;
  pool = mysql.createPool({
    host,
    user,
    password: password || "",
    database,
    waitForConnections: true,
    connectionLimit: 10,
    timezone: "Z",
  });
  return pool;
}

function requirePool() {
  const p = getPool();
  if (!p) {
    const err = new Error("MYSQL_NOT_CONFIGURED");
    err.code = "MYSQL_NOT_CONFIGURED";
    throw err;
  }
  return p;
}

function newId() {
  return crypto.randomUUID();
}

async function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}

async function checkPassword(plain, hashBcrypt) {
  return bcrypt.compare(plain, hashBcrypt);
}

async function listUsers() {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, email, first_name, last_name, profile_url, phone_number, about_profile, role, created_at, updated_at FROM users ORDER BY created_at DESC"
  );
  return rows;
}

async function getUserById(id) {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, email, password, first_name, last_name, profile_url, phone_number, about_profile, role, created_at, updated_at FROM users WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
}

async function getUserByEmail(email) {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, email, password, first_name, last_name, profile_url, phone_number, about_profile, role, created_at, updated_at FROM users WHERE email = ? LIMIT 1",
    [email]
  );
  return rows[0] || null;
}

async function createUser(body) {
  const p = requirePool();
  const id = newId();
  const pwd = await hashPassword(body.password);
  await p.query(
    `INSERT INTO users (id, email, password, first_name, last_name, profile_url, phone_number, about_profile, role, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
    [
      id,
      body.email,
      pwd,
      body.first_name ?? null,
      body.last_name ?? null,
      body.profile_url ?? null,
      body.phone_number ?? null,
      body.about_profile ?? null,
      body.role ?? "user",
    ]
  );
  return getUserById(id);
}

async function updateUser(id, body) {
  const p = requirePool();
  const allowed = ["email", "first_name", "last_name", "profile_url", "phone_number", "about_profile", "role"];
  const sets = [];
  const vals = [];
  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, k)) {
      sets.push(`${k} = ?`);
      vals.push(body[k]);
    }
  }
  if (body.password) {
    sets.push("password = ?");
    vals.push(await hashPassword(body.password));
  }
  if (!sets.length) return getUserById(id);
  sets.push("updated_at = UTC_TIMESTAMP()");
  vals.push(id);
  await p.query(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, vals);
  return getUserById(id);
}

async function deleteUser(id) {
  const p = requirePool();
  await p.query("DELETE FROM users WHERE id = ?", [id]);
}

async function listSchools() {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, email, school_name, school_location, role, profile_url, about_profile, phone_number, user_id, created_at, updated_at FROM schools ORDER BY created_at DESC"
  );
  return rows;
}

async function getSchoolById(id) {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, email, password, school_name, school_location, role, profile_url, about_profile, phone_number, user_id, created_at, updated_at FROM schools WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
}

async function getSchoolByEmail(email) {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, email, password, school_name, school_location, role, profile_url, about_profile, phone_number, user_id, created_at, updated_at FROM schools WHERE email = ? LIMIT 1",
    [email]
  );
  return rows[0] || null;
}

async function createSchool(body) {
  const p = requirePool();
  const id = newId();
  const pwd = await hashPassword(body.password);
  await p.query(
    `INSERT INTO schools (id, email, password, school_name, school_location, role, profile_url, about_profile, phone_number, user_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
    [
      id,
      body.email,
      pwd,
      body.school_name ?? null,
      body.school_location ?? null,
      body.role ?? "school",
      body.profile_url ?? null,
      body.about_profile ?? null,
      body.phone_number ?? null,
      body.user_id ?? null,
    ]
  );
  return getSchoolById(id);
}

async function updateSchool(id, body) {
  const p = requirePool();
  const allowed = ["email", "school_name", "school_location", "role", "profile_url", "about_profile", "phone_number", "user_id"];
  const sets = [];
  const vals = [];
  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, k)) {
      sets.push(`${k} = ?`);
      vals.push(body[k]);
    }
  }
  if (body.password) {
    sets.push("password = ?");
    vals.push(await hashPassword(body.password));
  }
  if (!sets.length) return getSchoolById(id);
  sets.push("updated_at = UTC_TIMESTAMP()");
  vals.push(id);
  await p.query(`UPDATE schools SET ${sets.join(", ")} WHERE id = ?`, vals);
  return getSchoolById(id);
}

async function deleteSchool(id) {
  const p = requirePool();
  await p.query("DELETE FROM schools WHERE id = ?", [id]);
}

async function listAdmins() {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, username, email, is_superadmin, role, created_at, updated_at FROM admins ORDER BY created_at DESC"
  );
  return rows;
}

async function getAdminById(id) {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, username, password, email, is_superadmin, role, created_at, updated_at FROM admins WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
}

async function getAdminByEmail(email) {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT id, username, password, email, is_superadmin, role, created_at, updated_at FROM admins WHERE email = ? LIMIT 1",
    [email]
  );
  return rows[0] || null;
}

async function createAdmin(body) {
  const p = requirePool();
  const id = newId();
  const pwd = await hashPassword(body.password);
  await p.query(
    `INSERT INTO admins (id, username, password, email, is_superadmin, role, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
    [id, body.username, pwd, body.email, body.is_superadmin ? 1 : 0, body.role ?? "admin"]
  );
  return getAdminById(id);
}

async function updateAdmin(id, body) {
  const p = requirePool();
  const allowed = ["username", "email", "is_superadmin", "role"];
  const sets = [];
  const vals = [];
  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, k)) {
      sets.push(`${k} = ?`);
      vals.push(k === "is_superadmin" ? (body[k] ? 1 : 0) : body[k]);
    }
  }
  if (body.password) {
    sets.push("password = ?");
    vals.push(await hashPassword(body.password));
  }
  if (!sets.length) return getAdminById(id);
  sets.push("updated_at = UTC_TIMESTAMP()");
  vals.push(id);
  await p.query(`UPDATE admins SET ${sets.join(", ")} WHERE id = ?`, vals);
  return getAdminById(id);
}

async function deleteAdmin(id) {
  const p = requirePool();
  await p.query("DELETE FROM admins WHERE id = ?", [id]);
}

const CERTIFICATE_COLUMNS =
  "id, student_name, student_email, school_name, school_major, school_department, school_location, verified_certificate, certificate_hash, certificate_pdf_url, pdf_extraction_id, completion_data, user_id, school_id, created_at, updated_at";

async function insertPdfExtraction({ pdfUrl, userId, extractedData }) {
  const p = requirePool();
  const id = newId();
  await p.query(
    `INSERT INTO pdf_extractions (id, pdf_url, user_id, extracted_data, created_at)
     VALUES (?, ?, ?, ?, UTC_TIMESTAMP())`,
    [id, pdfUrl, userId || null, JSON.stringify(extractedData || {})]
  );
  const [rows] = await p.query(
    "SELECT id, pdf_url, user_id, extracted_data, created_at FROM pdf_extractions WHERE id = ?",
    [id]
  );
  return rows[0];
}

async function insertLoginLog({ email, roleAttempted, success, accountId, ipAddress, userAgent, message }) {
  const p = requirePool();
  const id = newId();
  await p.query(
    `INSERT INTO login_logs (id, email, role_attempted, success, account_id, ip_address, user_agent, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [
      id,
      email,
      roleAttempted,
      success ? 1 : 0,
      accountId || null,
      ipAddress || null,
      userAgent ? String(userAgent).slice(0, 255) : null,
      message ? String(message).slice(0, 255) : null,
    ]
  );
  return id;
}

async function insertBlockchainCertificateRead({
  certificateHash,
  studentName,
  schoolName,
  schoolMajor,
  schoolDepartment,
  certificateVerify,
  success,
  errorMessage,
}) {
  const p = requirePool();
  const id = newId();
  const hashNoPrefix = certificateHash.startsWith("0x")
    ? certificateHash.slice(2)
    : certificateHash;
  await p.query(
    `INSERT INTO blockchain_certificate_reads (
       id, certificate_hash, student_name, school_name, school_major, school_department,
       certificate_verify, success, error_message, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [
      id,
      hashNoPrefix,
      studentName || null,
      schoolName || null,
      schoolMajor || null,
      schoolDepartment || null,
      certificateVerify == null ? null : certificateVerify ? 1 : 0,
      success ? 1 : 0,
      errorMessage ? String(errorMessage).slice(0, 512) : null,
    ]
  );
  return id;
}

async function listCertificates() {
  const p = requirePool();
  const [rows] = await p.query(
    `SELECT ${CERTIFICATE_COLUMNS} FROM certificates ORDER BY created_at DESC`
  );
  return rows;
}

async function getCertificateById(certificateId) {
  const p = requirePool();
  const [rows] = await p.query(`SELECT ${CERTIFICATE_COLUMNS} FROM certificates WHERE id = ? LIMIT 1`, [
    certificateId,
  ]);
  return rows[0] || null;
}

async function getCertificatesForUserOrSchool(userId) {
  const p = requirePool();
  const [rows] = await p.query(
    `SELECT c.*, (
        SELECT v2.certificate_status FROM verify_certificate v2
        WHERE v2.certificate_id = c.id
        ORDER BY v2.updated_at DESC, v2.created_at DESC
        LIMIT 1
      ) AS certificate_status
     FROM certificates c
     WHERE c.user_id = ? OR c.school_id = ?
     ORDER BY c.created_at DESC`,
    [userId, userId]
  );
  return rows;
}

async function createCertificate(userId, body) {
  const p = requirePool();
  const id = newId();
  const vid = newId();
  await p.query(
    `INSERT INTO certificates (
       id, student_name, student_email, school_name, school_major, school_department, school_location,
       verified_certificate, certificate_hash, certificate_pdf_url, pdf_extraction_id,
       completion_data, user_id, school_id, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
    [
      id,
      body.student_name,
      body.student_email,
      body.school_name,
      body.school_major,
      body.school_department,
      body.school_location,
      body.certificate_pdf_url ?? null,
      body.pdf_extraction_id ?? null,
      body.completion_data ?? null,
      userId,
      body.school_id,
    ]
  );
  await p.query(
    `INSERT INTO verify_certificate (id, certificate_status, user_id, school_id, certificate_id, created_at, updated_at)
     VALUES (?, 'unverified', ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
    [vid, userId, body.school_id, id]
  );
  const row = await getCertificateById(id);
  const [st] = await p.query(
    "SELECT certificate_status FROM verify_certificate WHERE certificate_id = ? ORDER BY created_at DESC LIMIT 1",
    [id]
  );
  return { row, status: st[0]?.certificate_status || "unverified" };
}

async function updateCertificate(certificateId, body) {
  const p = requirePool();
  const allowed = [
    "student_name",
    "student_email",
    "school_name",
    "school_major",
    "school_department",
    "school_location",
    "certificate_hash",
    "certificate_pdf_url",
    "pdf_extraction_id",
    "verified_certificate",
    "completion_data",
    "user_id",
    "school_id",
  ];
  const sets = [];
  const vals = [];
  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, k)) {
      sets.push(`${k} = ?`);
      vals.push(body[k]);
    }
  }
  if (!sets.length) return getCertificateById(certificateId);
  sets.push("updated_at = UTC_TIMESTAMP()");
  vals.push(certificateId);
  await p.query(`UPDATE certificates SET ${sets.join(", ")} WHERE id = ?`, vals);
  return getCertificateById(certificateId);
}

async function deleteCertificate(certificateId) {
  const p = requirePool();
  await p.query("DELETE FROM verify_certificate WHERE certificate_id = ?", [certificateId]);
  await p.query("DELETE FROM certificates WHERE id = ?", [certificateId]);
}

async function updateCertificateHash(certificateId, hashHexNoPrefix) {
  const p = requirePool();
  await p.query(
    "UPDATE certificates SET certificate_hash = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?",
    [hashHexNoPrefix, certificateId]
  );
}

async function setVerifiedCertificate(certificateId, verified) {
  const p = requirePool();
  await p.query(
    "UPDATE certificates SET verified_certificate = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?",
    [verified ? 1 : 0, certificateId]
  );
}

async function updateVerifyStatusPending(certificateId) {
  const p = requirePool();
  await p.query(
    "UPDATE verify_certificate SET certificate_status = 'pending', updated_at = UTC_TIMESTAMP() WHERE certificate_id = ?",
    [certificateId]
  );
}

async function updateVerifyStatusVerified(certificateId) {
  const p = requirePool();
  await p.query(
    "UPDATE verify_certificate SET certificate_status = 'verified', updated_at = UTC_TIMESTAMP() WHERE certificate_id = ?",
    [certificateId]
  );
}

async function insertVerifyRequest({ userId, schoolId, certificateId, certificateStatus }) {
  const p = requirePool();
  const id = newId();
  await p.query(
    `INSERT INTO verify_certificate (id, certificate_status, user_id, school_id, certificate_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
    [id, certificateStatus || "pending", userId, schoolId, certificateId]
  );
  const [rows] = await p.query(
    "SELECT id, certificate_status, user_id, school_id, certificate_id, created_at, updated_at FROM verify_certificate WHERE id = ?",
    [id]
  );
  return rows[0];
}

async function countTable(table) {
  const p = requirePool();
  const [rows] = await p.query(`SELECT COUNT(*) AS c FROM ${table}`);
  return rows[0].c;
}

async function countSince(table) {
  const p = requirePool();
  const [rows] = await p.query(
    `SELECT COUNT(*) AS c FROM ${table} WHERE created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY)`
  );
  return rows[0].c;
}

async function countVerifiedCertificates() {
  const p = requirePool();
  const [rows] = await p.query(
    "SELECT COUNT(*) AS c FROM certificates WHERE verified_certificate = 1"
  );
  return rows[0].c;
}

module.exports = {
  getPool,
  requirePool,
  newId,
  hashPassword,
  checkPassword,
  insertPdfExtraction,
  insertLoginLog,
  insertBlockchainCertificateRead,
  listUsers,
  getUserById,
  getUserByEmail,
  createUser,
  updateUser,
  deleteUser,
  listSchools,
  getSchoolById,
  getSchoolByEmail,
  createSchool,
  updateSchool,
  deleteSchool,
  listAdmins,
  getAdminById,
  getAdminByEmail,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  listCertificates,
  getCertificateById,
  getCertificatesForUserOrSchool,
  createCertificate,
  updateCertificate,
  deleteCertificate,
  updateCertificateHash,
  setVerifiedCertificate,
  updateVerifyStatusPending,
  updateVerifyStatusVerified,
  insertVerifyRequest,
  countTable,
  countSince,
  countVerifiedCertificates,
};
