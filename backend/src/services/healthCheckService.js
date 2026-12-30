import pool from "../config/db.js";
import dns from "dns";

const isPrivateIP = (rawIp) => {
  const ip = String(rawIp || "").toLowerCase().replace(/^\[|\]$/g, "");
  const normalized = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  if (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "0.0.0.0" ||
    normalized === "::1" ||
    normalized.startsWith("10.") ||
    normalized.startsWith("192.168.") ||
    normalized.startsWith("169.254.") ||
    normalized.startsWith("127.") ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80:") ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(normalized)
  ) {
    return true;
  }
  return false;
};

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

    if (isPrivateIP(parsedUrl.hostname)) {
      throw new Error("Requests to private, internal, or loopback network addresses are prohibited (SSRF prevention)");
    }

    // Resolve DNS to verify IP is not private
    const dnsLookup = await dns.promises.lookup(parsedUrl.hostname);
    if (isPrivateIP(dnsLookup.address)) {
      throw new Error("Resolved IP address points to a private or internal network (SSRF prevention)");
    }

    const response = await fetch(url, {
      method: method || "GET",
      signal: controller.signal,
      redirect: 'error', // Block redirects to prevent SSRF redirect bypasses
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
