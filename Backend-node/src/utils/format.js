function formatFlaskLikeDate(d) {
  if (d == null) return null;
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  const y = date.getUTCFullYear();
  const mo = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  const h = pad(date.getUTCHours());
  const mi = pad(date.getUTCMinutes());
  const s = pad(date.getUTCSeconds());
  const frac = String(date.getUTCMilliseconds()).padStart(3, "0") + "000";
  return `${y}-${mo}-${day}T${h}:${mi}:${s}.${frac}`;
}

function rowToUserDict(row) {
  if (!row) return null;
  const d = { ...row };
  delete d.password;
  d.__class__ = "User";
  d.created_at = formatFlaskLikeDate(row.created_at);
  d.updated_at = formatFlaskLikeDate(row.updated_at);
  return d;
}

function rowToSchoolDict(row) {
  if (!row) return null;
  const d = { ...row };
  delete d.password;
  d.__class__ = "School";
  d.created_at = formatFlaskLikeDate(row.created_at);
  d.updated_at = formatFlaskLikeDate(row.updated_at);
  return d;
}

function rowToAdminDict(row) {
  if (!row) return null;
  const d = { ...row };
  delete d.password;
  d.__class__ = "Admin";
  d.is_superadmin = Boolean(row.is_superadmin);
  d.created_at = formatFlaskLikeDate(row.created_at);
  d.updated_at = formatFlaskLikeDate(row.updated_at);
  return d;
}

function rowToCertificateDict(row) {
  if (!row) return null;
  return {
    __class__: "Certificate",
    id: row.id,
    student_name: row.student_name,
    student_email: row.student_email,
    school_name: row.school_name,
    school_major: row.school_major,
    school_department: row.school_department,
    school_location: row.school_location,
    verified_certificate: Boolean(row.verified_certificate),
    certificate_hash: row.certificate_hash,
    certificate_pdf_url: row.certificate_pdf_url ?? null,
    pdf_extraction_id: row.pdf_extraction_id ?? null,
    completion_data: row.completion_data ? formatFlaskLikeDate(row.completion_data) : null,
    user_id: row.user_id,
    school_id: row.school_id,
    created_at: formatFlaskLikeDate(row.created_at),
    updated_at: formatFlaskLikeDate(row.updated_at),
  };
}

function rowToVerifyDict(row) {
  if (!row) return null;
  return {
    __class__: "VerifyCertificate",
    id: row.id,
    certificate_status: row.certificate_status,
    user_id: row.user_id,
    school_id: row.school_id,
    certificate_id: row.certificate_id,
    created_at: formatFlaskLikeDate(row.created_at),
    updated_at: formatFlaskLikeDate(row.updated_at),
  };
}

module.exports = {
  formatFlaskLikeDate,
  rowToUserDict,
  rowToSchoolDict,
  rowToAdminDict,
  rowToCertificateDict,
  rowToVerifyDict,
};
