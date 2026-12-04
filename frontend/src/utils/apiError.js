/**
 * Message lisible à partir d'une erreur Axios (réponse API Node / ancienne API).
 */
export function getApiErrorMessage(error, fallback) {
  if (!error?.response) {
    return "Unable to reach the server. Check that the API is running and your network connection.";
  }
  const { status, data } = error.response;
  if (status === 500) {
    return "Server error. Please try again later.";
  }
  if (typeof data === "string" && data.trim()) {
    return data;
  }
  if (data?.description) {
    return String(data.description);
  }
  if (data?.error) {
    const e = data.error;
    return typeof e === "string" ? e : JSON.stringify(e);
  }
  if (data?.message) {
    return String(data.message);
  }
  if (status === 400) {
    return "Invalid data. Check all fields (the email may already be in use).";
  }
  return fallback;
}
