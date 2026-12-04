const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const db = require("./db");
const { createWeb3Contract } = require("./contract");
const { generateCertificateHashBytes32Hex } = require("./hash");
const { extractPdfFieldsFromUrl } = require("./services/pdf");
const {
  rowToUserDict,
  rowToSchoolDict,
  rowToAdminDict,
  rowToCertificateDict,
  rowToVerifyDict,
} = require("./utils/format");

function createApp() {
  const app = express();
  app.use(cors({ origin: "*" }));
  app.use(express.json({ limit: "10mb" }));

  const r = express.Router();

  function handleDbError(res, err) {
    if (err && err.code === "MYSQL_NOT_CONFIGURED") {
      return res.status(503).json({
        error:
          "MySQL non configuré : créez un fichier Backend-node/.env avec BCV_MYSQL_HOST, BCV_MYSQL_USER, BCV_MYSQL_DB (et BCV_MYSQL_PWD). Copiez env.example vers .env puis adaptez les valeurs. La base « certificat » doit exister (voir database/init_certificat.sql).",
      });
    }
    console.error(err);
    return res.status(500).json({ error: String(err.message || err) });
  }

  let contractSingleton;
  function getContract() {
    if (!contractSingleton) contractSingleton = createWeb3Contract();
    return contractSingleton;
  }

  function normalizeHashParam(hex) {
    if (!hex || typeof hex !== "string") return null;
    let h = hex.trim();
    if (h.startsWith("0x") || h.startsWith("0X")) h = h.slice(2);
    if (h.length !== 64) return null;
    if (!/^[0-9a-fA-F]+$/.test(h)) return null;
    return "0x" + h.toLowerCase();
  }

  function readTuple6(certificate_info) {
    if (Array.isArray(certificate_info)) return certificate_info;
    const out = [];
    for (let i = 0; i < 6; i++) {
      out.push(certificate_info[i]);
    }
    return out;
  }

  function getClientIp(req) {
    const forwarded = req.headers["x-forwarded-for"];
    if (forwarded) return String(forwarded).split(",")[0].trim();
    return req.socket?.remoteAddress || null;
  }

  async function logLoginAttempt(req, { email, roleAttempted, success, accountId, message }) {
    try {
      await db.insertLoginLog({
        email,
        roleAttempted,
        success,
        accountId,
        ipAddress: getClientIp(req),
        userAgent: req.headers["user-agent"],
        message,
      });
    } catch (logErr) {
      console.error("login_logs insert failed:", logErr);
    }
  }

  // --- status / stats ---
  r.get("/status", (req, res) => {
    res.json({ status: "OK" });
  });

  r.get("/stats", async (req, res) => {
    try {
      const [users, schools, certificate, usersInc, schoolsInc, certInc, verified_certificate] =
        await Promise.all([
          db.countTable("users"),
          db.countTable("schools"),
          db.countTable("certificates"),
          db.countSince("users"),
          db.countSince("schools"),
          db.countSince("certificates"),
          db.countVerifiedCertificates(),
        ]);
      res.json({
        users,
        schools,
        certificate,
        users_increase: usersInc,
        schools_increase: schoolsInc,
        certificate_increase: certInc,
        verified_certificate,
      });
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  // --- auth ---
  r.post("/login", async (req, res) => {
    try {
      const data = req.body || {};
      if (!data.password) return res.status(400).json({ message: "Password field is required" });
      if (!data.userMail) return res.status(400).json({ message: "Email field is required" });
      const user = await db.getUserByEmail(data.userMail);
      const school = await db.getSchoolByEmail(data.userMail);
      if (!user && !school) {
        await logLoginAttempt(req, {
          email: data.userMail,
          roleAttempted: "user_or_school",
          success: false,
          message: "account_not_found",
        });
        return res.status(401).json({ message: "Invalid password and name" });
      }

      const secret = process.env.SECRET_KEY;
      if (!secret) return res.status(500).json({ message: "SECRET_KEY manquant" });

      const exp = Math.floor(Date.now() / 1000) + 86400;

      if (user) {
        const ok = await db.checkPassword(data.password, user.password);
        if (!ok) {
          await logLoginAttempt(req, {
            email: data.userMail,
            roleAttempted: user.role || "user",
            success: false,
            accountId: user.id,
            message: "invalid_password",
          });
          return res.status(401).json({ message: "Invalid password" });
        }
        await logLoginAttempt(req, {
          email: data.userMail,
          roleAttempted: user.role || "user",
          success: true,
          accountId: user.id,
          message: "login_ok",
        });
        const token = jwt.sign(
          {
            first_name: user.first_name,
            user_email: user.email,
            user_id: user.id,
            last_name: user.last_name,
            exp,
            role: user.role,
          },
          secret,
          { algorithm: "HS256" }
        );
        return res.json({ token });
      }

      const okS = await db.checkPassword(data.password, school.password);
      if (!okS) {
        await logLoginAttempt(req, {
          email: data.userMail,
          roleAttempted: school.role || "school",
          success: false,
          accountId: school.id,
          message: "invalid_password",
        });
        return res.status(401).json({ message: "Invalid password" });
      }
      await logLoginAttempt(req, {
        email: data.userMail,
        roleAttempted: school.role || "school",
        success: true,
        accountId: school.id,
        message: "login_ok",
      });
      const token = jwt.sign(
        {
          first_name: school.school_name,
          user_email: school.email,
          user_id: school.id,
          exp,
          role: school.role,
        },
        secret,
        { algorithm: "HS256" }
      );
      return res.json({ token });
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.post("/login-admin", async (req, res) => {
    try {
      const data = req.body || {};
      if (!data.password) return res.status(400).json({ message: "Password field is required" });
      if (!data.userMail) return res.status(400).json({ message: "Email field is required" });
      const admin = await db.getAdminByEmail(data.userMail);
      if (!admin) {
        await logLoginAttempt(req, {
          email: data.userMail,
          roleAttempted: "admin",
          success: false,
          message: "account_not_found",
        });
        return res.status(401).json({ message: "Invalid email or password" });
      }
      const ok = await db.checkPassword(data.password, admin.password);
      if (!ok) {
        await logLoginAttempt(req, {
          email: data.userMail,
          roleAttempted: admin.role || "admin",
          success: false,
          accountId: admin.id,
          message: "invalid_password",
        });
        return res.status(401).json({ message: "Invalid email or password" });
      }
      await logLoginAttempt(req, {
        email: data.userMail,
        roleAttempted: admin.role || "admin",
        success: true,
        accountId: admin.id,
        message: "login_ok",
      });
      const secret = process.env.SECRET_KEY;
      if (!secret) return res.status(500).json({ message: "SECRET_KEY manquant" });
      const exp = Math.floor(Date.now() / 1000) + 86400;
      const token = jwt.sign(
        {
          user_name: admin.username,
          user_email: admin.email,
          user_id: admin.id,
          is_superadmin: Boolean(admin.is_superadmin),
          exp,
          role: admin.role,
        },
        secret,
        { algorithm: "HS256" }
      );
      return res.json({ token });
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  // --- users ---
  r.get("/users", async (req, res) => {
    try {
      const rows = await db.listUsers();
      res.json(rows.map(rowToUserDict));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.get("/users/:user_id", async (req, res) => {
    try {
      const row = await db.getUserById(req.params.user_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      res.json(rowToUserDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.delete("/users/:user_id", async (req, res) => {
    try {
      const row = await db.getUserById(req.params.user_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      await db.deleteUser(req.params.user_id);
      res.status(200).json({});
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.post("/users", async (req, res) => {
    try {
      const data = req.body;
      if (!data) return res.status(400).json({ error: "Not a JSON" });
      if (!data.email) return res.status(400).json({ error: "Missing email" });
      if (!data.password) return res.status(400).json({ error: "Missing password" });
      const row = await db.createUser(data);
      res.status(201).json(rowToUserDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.put("/users/:user_id", async (req, res) => {
    try {
      const row = await db.getUserById(req.params.user_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      if (!req.body) return res.status(400).json({ error: "Not a JSON" });
      const updated = await db.updateUser(req.params.user_id, req.body);
      res.status(200).json(rowToUserDict(updated));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  // --- schools ---
  r.get("/schools", async (req, res) => {
    try {
      const rows = await db.listSchools();
      res.json(rows.map(rowToSchoolDict));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.get("/schools/:school_id", async (req, res) => {
    try {
      const row = await db.getSchoolById(req.params.school_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      res.json(rowToSchoolDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.delete("/schools/:school_id", async (req, res) => {
    try {
      const row = await db.getSchoolById(req.params.school_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      await db.deleteSchool(req.params.school_id);
      res.status(200).json({});
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.post("/schools", async (req, res) => {
    try {
      if (!req.body) return res.status(400).json({ error: "Not a JSON" });
      if (!req.body.email) return res.status(400).json({ error: "Missing email" });
      if (!req.body.password) return res.status(400).json({ error: "Missing password" });
      const row = await db.createSchool(req.body);
      res.status(201).json(rowToSchoolDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.put("/schools/:school_id", async (req, res) => {
    try {
      const row = await db.getSchoolById(req.params.school_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      if (!req.body) return res.status(400).json({ error: "Not a JSON" });
      const updated = await db.updateSchool(req.params.school_id, req.body);
      res.status(200).json(rowToSchoolDict(updated));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  // --- admins ---
  r.get("/admins", async (req, res) => {
    try {
      const rows = await db.listAdmins();
      res.json(rows.map(rowToAdminDict));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.get("/admins/:admin_id", async (req, res) => {
    try {
      const row = await db.getAdminById(req.params.admin_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      res.json(rowToAdminDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.delete("/admins/:admin_id", async (req, res) => {
    try {
      const row = await db.getAdminById(req.params.admin_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      await db.deleteAdmin(req.params.admin_id);
      res.status(200).json({});
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.post("/admins", async (req, res) => {
    try {
      let data = req.body;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch (_) {
          return res.status(400).json({ error: "Invalid JSON body" });
        }
      }
      if (!data) return res.status(400).json({ error: "Not a JSON" });
      if (!data.email) return res.status(400).json({ error: "Missing email" });
      if (!data.password) return res.status(400).json({ error: "Missing password" });
      const row = await db.createAdmin(data);
      res.status(201).json(rowToAdminDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.put("/admins/:admin_id", async (req, res) => {
    try {
      const row = await db.getAdminById(req.params.admin_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      if (!req.body) return res.status(400).json({ error: "Not a JSON" });
      const updated = await db.updateAdmin(req.params.admin_id, req.body);
      res.status(200).json(rowToAdminDict(updated));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  // --- certificates CRUD ---
  r.get("/certificate", async (req, res) => {
    try {
      const rows = await db.listCertificates();
      res.json(rows.map(rowToCertificateDict));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.get("/certificate/:certificate_id", async (req, res) => {
    try {
      const row = await db.getCertificateById(req.params.certificate_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      res.json(rowToCertificateDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.get("/users/:user_id/certificate", async (req, res) => {
    try {
      const rows = await db.getCertificatesForUserOrSchool(req.params.user_id);
      if (!rows.length) return res.status(404).json({ error: "No certificate was found" });
      const out = rows.map((row) => {
        const d = rowToCertificateDict(row);
        d.certificate_status = row.certificate_status || "unverified";
        return d;
      });
      res.json(out);
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.delete("/users/:user_id/certificates/:certificate_id", async (req, res) => {
    try {
      const row = await db.getCertificateById(req.params.certificate_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      await db.deleteCertificate(req.params.certificate_id);
      res.status(200).json({});
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.post("/users/:user_id/certificates", async (req, res) => {
    try {
      const data = req.body;
      if (!data) return res.status(400).json({ error: "Not a JSON" });
      const need = [
        "student_name",
        "student_email",
        "school_id",
        "school_name",
        "school_major",
        "school_department",
        "school_location",
      ];
      for (const k of need) {
        if (!(k in data)) return res.status(400).json({ error: k });
      }
      const { row, status } = await db.createCertificate(req.params.user_id, data);
      const cert = rowToCertificateDict(row);
      cert.certificate_status = status;
      res.status(201).json(cert);
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.put("/users/:user_id/certificates/:certificate_id", async (req, res) => {
    try {
      const row = await db.getCertificateById(req.params.certificate_id);
      if (!row) return res.status(404).json({ error: "Not found" });
      if (!req.body) return res.status(400).json({ error: "Not a JSON" });
      const updated = await db.updateCertificate(req.params.certificate_id, req.body);
      res.status(200).json(rowToCertificateDict(updated));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  r.post("/certificate/:certificate_id/request/verify", async (req, res) => {
    try {
      const data = req.body || {};
      const certificate = await db.getCertificateById(req.params.certificate_id);
      if (!certificate) return res.status(400).json({ error: "Certificate not found" });
      const row = await db.insertVerifyRequest({
        userId: certificate.user_id,
        schoolId: certificate.school_id,
        certificateId: req.params.certificate_id,
        certificateStatus: data.certificate_status,
      });
      res.status(201).json(rowToVerifyDict(row));
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  // --- PDF ---
  r.post("/pdf-data", async (req, res) => {
    try {
      const data = req.body || {};
      const pdfUrl = data.pdfURL;
      if (!pdfUrl) return res.status(400).json({ error: "pdfURL requis" });
      const fields = await extractPdfFieldsFromUrl(pdfUrl);
      const row = await db.insertPdfExtraction({
        pdfUrl,
        userId: data.user_id || null,
        extractedData: fields,
      });
      res.json({
        ...fields,
        pdf_url: row.pdf_url,
        pdf_extraction_id: row.id,
      });
    } catch (e) {
      return handleDbError(res, e);
    }
  });

  // --- blockchain ---
  r.get("/get-certificate/:certificate_hash", async (req, res) => {
    const hashParam = req.params.certificate_hash;
    const hash = normalizeHashParam(hashParam);
    if (!hash) {
      try {
        await db.insertBlockchainCertificateRead({
          certificateHash: hashParam || "",
          success: false,
          errorMessage: "Invalid hash",
        });
      } catch (_) {
        /* ignore log failure */
      }
      return res.status(400).json({ success: false, message: "Invalid hash" });
    }
    try {
      const { contract } = getContract();
      const certificate_info = await contract.methods.getCertificateInfo(hash).call();
      const tuple = readTuple6(certificate_info);
      const h = tuple[0];
      const hashHex = typeof h === "string" ? h : "0x" + Buffer.from(h).toString("hex");
      const response = {
        certificate_hash: hashHex.startsWith("0x") ? hashHex.slice(2) : hashHex,
        student_name: tuple[1],
        school_name: tuple[2],
        school_major: tuple[3],
        school_department: tuple[4],
        certificate_verify: Boolean(tuple[5]),
      };
      try {
        await db.insertBlockchainCertificateRead({
          certificateHash: response.certificate_hash,
          studentName: response.student_name,
          schoolName: response.school_name,
          schoolMajor: response.school_major,
          schoolDepartment: response.school_department,
          certificateVerify: response.certificate_verify,
          success: true,
        });
      } catch (logErr) {
        console.error("blockchain_certificate_reads insert failed:", logErr);
      }
      res.json({ success: true, certificate_data: response });
    } catch (e) {
      const msg = String(e.message || e);
      try {
        await db.insertBlockchainCertificateRead({
          certificateHash: hash.slice(2),
          success: false,
          errorMessage: msg,
        });
      } catch (_) {
        /* ignore log failure */
      }
      res.status(400).json({ success: false, message: msg });
    }
  });

  r.post("/add-certificate/:certificate_id", async (req, res) => {
    try {
      const secret = process.env.SECRET_KEY;
      if (!secret) return res.status(500).json({ success: false, message: "SECRET_KEY manquant" });
      const body = req.body || {};
      if (!body.account) return res.status(400).json({ success: false, message: "account requis (adresse MetaMask)" });
      const certificateId = req.params.certificate_id;
      const row = await db.getCertificateById(certificateId);
      if (!row) return res.status(404).json({ success: false, message: "Certificate not found" });

      const certificateHash = generateCertificateHashBytes32Hex({
        name: row.student_name,
        schoolName: row.school_name,
        schoolMajor: row.school_major,
        schoolDepartment: row.school_department,
        certificateId,
        secretKey: secret,
      });

      const { contract } = getContract();
      const from = String(body.account).trim();
      await contract.methods
        .addCertificate(
          row.student_name,
          row.school_name,
          row.school_major,
          row.school_department,
          certificateHash
        )
        .send({ from });

      const certificate_info = await contract.methods.getCertificateInfo(certificateHash).call();
      const tuple = readTuple6(certificate_info);
      const h = tuple[0];
      const hashHexWith0x = typeof h === "string" ? h : "0x" + Buffer.from(h).toString("hex");
      const hashForDb = hashHexWith0x.startsWith("0x") ? hashHexWith0x.slice(2) : hashHexWith0x;

      await db.updateCertificateHash(certificateId, hashForDb);
      await db.updateVerifyStatusPending(certificateId);

      const updated = await db.getCertificateById(certificateId);
      res.json({ success: true, certificate_data: rowToCertificateDict(updated) });
    } catch (e) {
      const msg = String(e.message || e);
      if (msg.includes("CONTRACT_ADDRESS") || msg.includes("Artifact")) {
        return res.status(503).json({ success: false, message: msg });
      }
      res.status(500).json({ success: false, message: msg });
    }
  });

  r.put("/verify-certificate/:certificate_hash", async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.account || !body.certificate_id) {
        return res.status(400).json({ success: false, message: "account et certificate_id requis" });
      }
      const hash = normalizeHashParam(req.params.certificate_hash);
      if (!hash) return res.status(400).json({ success: false, message: "Invalid hash" });

      const row = await db.getCertificateById(body.certificate_id);
      if (!row) return res.status(404).json({ success: false, message: "Certificate not found" });

      const { contract } = getContract();
      const from = String(body.account).trim();
      await contract.methods.verifyCertificate(hash).send({ from });

      const certificate_info = await contract.methods.getCertificateInfo(hash).call();
      const tuple = readTuple6(certificate_info);
      const h = tuple[0];
      const hashHex = typeof h === "string" ? h : "0x" + Buffer.from(h).toString("hex");
      const response = {
        certificate_hash: hashHex.startsWith("0x") ? hashHex.slice(2) : hashHex,
        student_name: tuple[1],
        school_name: tuple[2],
        school_major: tuple[3],
        school_department: tuple[4],
        certificate_verify: Boolean(tuple[5]),
      };

      await db.setVerifiedCertificate(body.certificate_id, tuple[5]);
      await db.updateVerifyStatusVerified(body.certificate_id);

      res.json({ success: true, verified: response });
    } catch (e) {
      res.status(400).json({ success: false, message: String(e.message || e) });
    }
  });

  app.use("/api/v1", r);

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}

module.exports = { createApp };
