import pool from "../config/db.js";

export const createEndpoint = async (req, res) => {
  try {
    const {
      user_id,
      name,
      url,
      interval_seconds,
      method,
      expected_status_code,
      timeout_ms,
    } = req.body;

    const result = await pool.query(
      `INSERT INTO endpoints
      (user_id, name, url, interval_seconds, method, expected_status_code, timeout_ms)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        user_id,
        name,
        url,
        interval_seconds ?? 60,
        method ?? "GET",
        expected_status_code ?? 200,
        timeout_ms ?? 10000,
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
    const result = await pool.query("SELECT * FROM endpoints");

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
    const id = req.params.id;

    const result = await pool.query(
      "SELECT * FROM endpoints WHERE id = $1",
      [id]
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
    const { id } = req.params;

    const {
      name,
      url,
      interval_seconds,
      method,
      expected_status_code,
      timeout_ms,
    } = req.body;

    const result = await pool.query(
      `UPDATE endpoints
       SET name = COALESCE($1, name),
           url = COALESCE($2, url),
           interval_seconds = COALESCE($3, interval_seconds),
           method = COALESCE($4, method),
           expected_status_code = COALESCE($5, expected_status_code),
           timeout_ms = COALESCE($6, timeout_ms),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [
        name ?? null,
        url ?? null,
        interval_seconds ?? null,
        method ?? null,
        expected_status_code ?? null,
        timeout_ms ?? null,
        id,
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
    const id = req.params.id;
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
       WHERE id = $2`,
      [status, id]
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
    const id = req.params.id;

    const result = await pool.query(
      "DELETE FROM endpoints WHERE id = $1",
      [id]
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
