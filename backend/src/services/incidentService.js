import pool from '../config/db.js';

export const handleIncidentDetection = async (endpoint, checkResult) => {
  const { id: endpointId, failure_threshold, latency_threshold_ms, latency_failure_threshold } = endpoint;
  const { status, response_time_ms, error } = checkResult;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Fetch current endpoint failure and slow check state with row lock
    const epRes = await client.query(
      'SELECT consecutive_failures, consecutive_slow_checks FROM endpoints WHERE id = $1 FOR UPDATE',
      [endpointId]
    );
    let { consecutive_failures, consecutive_slow_checks } = epRes.rows[0];

    const failureThreshold = failure_threshold || 3;
    const latencyThreshold = latency_threshold_ms || 1000;
    const latencyFailureThreshold = latency_failure_threshold || 2;

    // ==========================================
    // OUTAGE DETECTION & RECOVERY
    // ==========================================
    if (status === 'down') {
      consecutive_failures += 1;
      consecutive_slow_checks = 0; // Reset slow checks on outage

      await client.query(
        'UPDATE endpoints SET consecutive_failures = $1, consecutive_slow_checks = $2 WHERE id = $3',
        [consecutive_failures, consecutive_slow_checks, endpointId]
      );

      if (consecutive_failures >= failureThreshold) {
        // Check if ongoing OUTAGE incident already exists
        const incRes = await client.query(
          "SELECT id FROM incidents WHERE endpoint_id = $1 AND incident_type = 'OUTAGE' AND status = 'ONGOING'",
          [endpointId]
        );

        if (incRes.rows.length === 0) {
          // Create new OUTAGE incident
          await client.query(
            `INSERT INTO incidents (endpoint_id, incident_type, status, last_observed_at, details)
             VALUES ($1, 'OUTAGE', 'ONGOING', NOW(), $2)`,
            [endpointId, error || 'Endpoint is down']
          );
        } else {
          // Update existing ongoing incident timestamp
          await client.query(
            "UPDATE incidents SET last_observed_at = NOW(), details = $1 WHERE id = $2",
            [error || 'Endpoint is down', incRes.rows[0].id]
          );
        }
      }
    } else {
      // Recovery from Outage
      consecutive_failures = 0;
      await client.query(
        'UPDATE endpoints SET consecutive_failures = $1 WHERE id = $2',
        [consecutive_failures, endpointId]
      );

      // Resolve ongoing OUTAGE incident
      await client.query(
        "UPDATE incidents SET status = 'RESOLVED', resolved_at = NOW() WHERE endpoint_id = $1 AND incident_type = 'OUTAGE' AND status = 'ONGOING'",
        [endpointId]
      );
    }

    // ==========================================
    // LATENCY DETECTION & RECOVERY
    // ==========================================
    if (status === 'up') {
      if (response_time_ms > latencyThreshold) {
        consecutive_slow_checks += 1;
        await client.query(
          'UPDATE endpoints SET consecutive_slow_checks = $1 WHERE id = $2',
          [consecutive_slow_checks, endpointId]
        );

        if (consecutive_slow_checks >= latencyFailureThreshold) {
          const latIncRes = await client.query(
            "SELECT id FROM incidents WHERE endpoint_id = $1 AND incident_type = 'HIGH_LATENCY' AND status = 'ONGOING'",
            [endpointId]
          );

          if (latIncRes.rows.length === 0) {
            await client.query(
              `INSERT INTO incidents (endpoint_id, incident_type, status, last_observed_at, details)
               VALUES ($1, 'HIGH_LATENCY', 'ONGOING', NOW(), $2)`,
              [endpointId, `High latency: ${response_time_ms}ms (threshold: ${latencyThreshold}ms)`]
            );
          } else {
            await client.query(
              "UPDATE incidents SET last_observed_at = NOW(), details = $1 WHERE id = $2",
              [`High latency: ${response_time_ms}ms`, latIncRes.rows[0].id]
            );
          }
        }
      } else {
        // Recovery from High Latency
        consecutive_slow_checks = 0;
        await client.query(
          'UPDATE endpoints SET consecutive_slow_checks = $1 WHERE id = $2',
          [consecutive_slow_checks, endpointId]
        );

        await client.query(
          "UPDATE incidents SET status = 'RESOLVED', resolved_at = NOW() WHERE endpoint_id = $1 AND incident_type = 'HIGH_LATENCY' AND status = 'ONGOING'",
          [endpointId]
        );
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error in incident detection engine:', err);
  } finally {
    client.release();
  }
};
