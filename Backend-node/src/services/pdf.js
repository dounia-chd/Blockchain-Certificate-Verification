const axios = require("axios");
const pdfParse = require("pdf-parse");

/**
 * Extraction de champs type Flask / PyPDF2 (lignes préfixées).
 */
async function extractPdfFieldsFromUrl(pdfUrl) {
  const res = await axios.get(pdfUrl, {
    responseType: "arraybuffer",
    timeout: 60000,
    maxContentLength: 50 * 1024 * 1024,
  });
  if (res.status !== 200) {
    throw new Error(`HTTP ${res.status}`);
  }
  const buf = Buffer.from(res.data);
  const parsed = await pdfParse(buf);
  const text = parsed.text || "";
  const lines = text.split(/\r?\n/);
  const data = {};
  for (const line of lines) {
    if (line.startsWith("Name:")) data.name = line.slice(5).trim();
    else if (line.startsWith("Email:")) data.email = line.slice(6).trim();
    else if (line.startsWith("School id:")) data.school_id = line.slice(10).trim();
    else if (line.startsWith("School :")) data.school = line.slice(8).trim();
    else if (line.startsWith("School major:")) data.school_major = line.slice(13).trim();
    else if (line.startsWith("School department:")) data.school_department = line.slice(18).trim();
    else if (line.startsWith("School location:")) data.school_location = line.slice(16).trim();
  }
  return data;
}

module.exports = { extractPdfFieldsFromUrl };
