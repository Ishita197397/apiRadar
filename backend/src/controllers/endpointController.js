import pool from "../config/db.js";

const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"]);

const parseEndpointId = (raw) => {
  if (!/^\d+$/.test(String(raw))) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
};

const validateEndpointInput = ({ name, url, interval_seconds, method, expected_status_code, timeout_ms }, isCreate) => {
  if (isCreate && (!name || typeof name !== "string" || !name.trim())) {
    return "Endpoint name is required.";
  }
  if (name !== undefined && (typeof name !== "string" || !name.trim())) {
    return "Endpoint name cannot be empty.";
  }
  if (isCreate && (!url || typeof url !== "string")) {
    return "A valid HTTP/HTTPS URL is required.";
  }
  if (url !== undefined) {
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        return "Only http:// and https:// URLs are supported.";
      }
    } catch {
      return "Invalid URL format. Include http:// or https://.";
    }
  }
  if (method !== undefined && !ALLOWED_METHODS.has(String(method).toUpperCase())) {
    return `HTTP method must be one of: ${Array.from(ALLOWED_METHODS).join(", ")}.`;
  }
  if (
    interval_seconds !== undefined &&
    (!Number.isFinite(interval_seconds) || !Number.isInteger(interval_seconds) || interval_seconds < 60)
  ) {
    return "Check interval must be an integer of at least 60 seconds.";
  }
  if (
    expected_status_code !== undefined &&
    (!Number.isInteger(expected_status_code) || expected_status_code < 100 || expected_status_code > 599)
  ) {
    return "Expected status code must be an integer between 100 and 599.";
  }
  if (
    timeout_ms !== undefined &&
    (!Number.isInteger(timeout_ms) || timeout_ms < 1000 || timeout_ms > 30000)
  ) {
    return "Timeout must be an integer between 1000ms and 30000ms.";
  }
  return null;
};

export const createEndpoint = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      name,
      url,
      interval_seconds,
      method,
      expected_status_code,
      timeout_ms,
    } = req.body;

    const validationError = validateEndpointInput(
      {
        name,
        url,
        interval_seconds: interval_seconds !== undefined ? Number(interval_seconds) : undefined,
        method,
        expected_status_code: expected_status_code !== undefined ? Number(expected_status_code) : undefined,
        timeout_ms: timeout_ms !== undefined ? Number(timeout_ms) : undefined,
      },
      true
    );
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    // Check per-user limit (Max 5 monitors)
    const countRes = await pool.query('SELECT COUNT(*) FROM endpoints WHERE user_id = $1', [userId]);
    if (parseInt(countRes.rows[0].count, 10) >= 5) {
      return res.status(400).json({ message: 'Monitor limit reached: Maximum 5 endpoints allowed per user.' });
    }

    const interval = interval_seconds !== undefined ? Number(interval_seconds) : 60;
    const normalizedMethod = method ? String(method).toUpperCase() : "GET";

    const result = await pool.query(
      `INSERT INTO endpoints
      (user_id, name, url, interval_seconds, method, expected_status_code, timeout_ms)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        userId,
        name.trim(),
        url.trim(),
        interval,
        normalizedMethod,
        expected_status_code !== undefined ? Number(expected_status_code) : 200,
        timeout_ms !== undefined ? Number(timeout_ms) : 10000,
      ]
    );

    res.status(201).json({
      message: "Endpoint created successfully",
      endpoint: result.rows[0],
    });
  } catch (err) {
    console.error("Error creating endpoint:", err);
    res.status(500).json({
      message: "Failed to create endpoint",
    });
  }
};

export const getEndpoints = async (req, res) => {
  try {
    const userId = req.user.userId;
    const result = await pool.query("SELECT * FROM endpoints WHERE user_id = $1 ORDER BY id DESC", [userId]);

    res.status(200).json({
      endpoints: result.rows,
    });
  } catch (err) {
    console.error("Error fetching endpoints:", err);
    res.status(500).json({
      message: "Failed to fetch endpoints",
    });
  }
};

export const getEndpointById = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id = parseEndpointId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid endpoint ID" });
    }

    const result = await pool.query(
      "SELECT * FROM endpoints WHERE id = $1 AND user_id = $2",
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Endpoint not found",
      });
    }

    res.status(200).json({
      endpoint: result.rows[0],
    });
  } catch (error) {
    console.error("Error fetching endpoint by ID:", error);
    res.status(500).json({
      message: "Failed to fetch endpoint by ID",
    });
  }
};

export const updateEndpoint = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id = parseEndpointId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid endpoint ID" });
    }

    const {
      name,
      url,
      interval_seconds,
      method,
      expected_status_code,
      timeout_ms,
    } = req.body;

    const validationError = validateEndpointInput(
      {
        name,
        url,
        interval_seconds: interval_seconds !== undefined ? Number(interval_seconds) : undefined,
        method,
        expected_status_code: expected_status_code !== undefined ? Number(expected_status_code) : undefined,
        timeout_ms: timeout_ms !== undefined ? Number(timeout_ms) : undefined,
      },
      false
    );
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const result = await pool.query(
      `UPDATE endpoints
       SET name = COALESCE($1, name),
           url = COALESCE($2, url),
           interval_seconds = COALESCE($3, interval_seconds),
           method = COALESCE($4, method),
           expected_status_code = COALESCE($5, expected_status_code),
           timeout_ms = COALESCE($6, timeout_ms),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [
        name !== undefined ? name.trim() : null,
        url !== undefined ? url.trim() : null,
        interval_seconds !== undefined ? Number(interval_seconds) : null,
        method !== undefined ? String(method).toUpperCase() : null,
        expected_status_code !== undefined ? Number(expected_status_code) : null,
        timeout_ms !== undefined ? Number(timeout_ms) : null,
        id,
        userId,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Endpoint not found",
      });
    }

    res.status(200).json({
      message: "Endpoint updated successfully",
      endpoint: result.rows[0],
    });
  } catch (error) {
    console.error("Error updating endpoint:", error);
    res.status(500).json({
      message: "Failed to update endpoint",
    });
  }
};

export const toggleEndpoint = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id = parseEndpointId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid endpoint ID" });
    }
    const status = req.body.is_active;

    if (typeof status !== "boolean") {
      return res.status(400).json({
        message: "is_active must be true or false",
      });
    }

    const result = await pool.query(
      `UPDATE endpoints
       SET is_active = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND user_id = $3`,
      [status, id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Endpoint not found",
      });
    }

    res.status(200).json({
      message: "Endpoint status updated successfully",
    });
  } catch (error) {
    console.error("Error toggling endpoint status:", error);
    res.status(500).json({
      message: "Failed to toggle endpoint",
    });
  }
};

export const deleteEndpoint = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id = parseEndpointId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid endpoint ID" });
    }

    const result = await pool.query(
      "DELETE FROM endpoints WHERE id = $1 AND user_id = $2",
      [id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Endpoint not found",
      });
    }

    res.status(200).json({
      message: "Endpoint deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting endpoint:", error);
    res.status(500).json({
      message: "Failed to delete endpoint",
    });
  }
};

export const getEndpointHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id = parseEndpointId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid endpoint ID" });
    }

    // Verify ownership
    const epCheck = await pool.query("SELECT id FROM endpoints WHERE id = $1 AND user_id = $2", [id, userId]);
    if (epCheck.rows.length === 0) {
      return res.status(404).json({ message: "Endpoint not found" });
    }

    const history = await pool.query(
      "SELECT * FROM monitoring_history WHERE endpoint_id = $1 ORDER BY checked_at DESC LIMIT 100",
      [id]
    );

    res.status(200).json({ history: history.rows });
  } catch (error) {
    console.error("Error fetching history:", error);
    res.status(500).json({ message: "Failed to fetch history" });
  }
};

export const getEndpointIncidents = async (req, res) => {
  try {
    const userId = req.user.userId;
    const id = parseEndpointId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid endpoint ID" });
    }

    // Verify ownership
    const epCheck = await pool.query("SELECT id FROM endpoints WHERE id = $1 AND user_id = $2", [id, userId]);
    if (epCheck.rows.length === 0) {
      return res.status(404).json({ message: "Endpoint not found" });
    }

    const incidents = await pool.query(
      "SELECT * FROM incidents WHERE endpoint_id = $1 ORDER BY started_at DESC",
      [id]
    );

    res.status(200).json({ incidents: incidents.rows });
  } catch (error) {
    console.error("Error fetching incidents:", error);
    res.status(500).json({ message: "Failed to fetch incidents" });
  }
};
