import pool from "../config/db.js";
export const checkEndpoint = async (endpoint) => {
  const { id, url, method, expected_status_code, timeout_ms } = endpoint;

  const checkedAt = new Date();
  const startTime = Date.now();

  const timeoutMs = timeout_ms || 10000;
  const expectedStatusCode = expected_status_code || 200;

  let status = "down";
  let statusCode = null;
  let errorMessage = null;
  let errorType = null;

  const controller = new AbortController();

  let timedOut = false;

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const parsedUrl = new URL(url);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Only HTTP and HTTPS URLs are supported");
    }

    const hostname = parsedUrl.hostname.toLowerCase();
    const isPrivateIP = (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("169.254.") ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname)
    );

    if (isPrivateIP) {
      throw new Error("Requests to private, internal, or loopback network addresses are prohibited (SSRF prevention)");
    }

    const response = await fetch(url, {
      method: method || "GET",
      signal: controller.signal,
    });

    statusCode = response.status;

    status = statusCode === expectedStatusCode ? "up" : "down";

    if (status === "down") {
      errorType = "http_error";
      errorMessage = `Expected HTTP ${expectedStatusCode}, received HTTP ${statusCode}`;
    }
  } catch (error) {
    status = "down";

    if (timedOut) {
      errorType = "timeout";
      errorMessage = `Request timed out after ${timeoutMs}ms`;
    } else {
      errorType = "network_error";
      errorMessage = error.message;
    }
  } finally {
    clearTimeout(timeout);
  }

  const responseTimeMs = Date.now() - startTime;
  await pool.query(
    `INSERT INTO monitoring_history
   (endpoint_id, status, status_code, response_time_ms, checked_at, error_type, error)
   VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      status,
      statusCode,
      responseTimeMs,
      checkedAt,
      errorType,
      errorMessage,
    ],
  );
  return {
    endpoint_id: id,
    status,
    status_code: statusCode,
    response_time_ms: responseTimeMs,
    checked_at: checkedAt,
    error_type: errorType,
    error: errorMessage,
  };
};
