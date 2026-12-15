// Small helper to call the StudyNook server.
// "/api/..." is sent to the Express server by next.config.mjs (rewrites).
export async function apiRequest(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    method: options.method || "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // send the HTTP-only token cookie
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  // Some responses may not have a JSON body
  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }

  return data;
}

export default apiRequest;
