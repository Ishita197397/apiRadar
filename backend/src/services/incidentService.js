import pool from '../config/db.js';
import { notificationQueue } from '../queues/notificationQueue.js';

export const handleIncidentDetection = async (endpoint, checkResult) => {
  const { id: endpointId, failure_threshold, latency_threshold_ms, latency_failure_threshold } = endpoint;
  const { status, response_time_ms, error } = checkResult;

  const client = await pool.connect();
  let eventsToNotify = []; // Queue notification events to emit after transaction commit

  try {
    await client.query('BEGIN');

    const epRes = await client.query(
      'SELECT consecutive_failures, consecutive_slow_checks FROM endpoints WHERE id = $1 FOR UPDATE',
      [endpointId]
    );
    if (epRes.rows.length === 0) {
      await client.query('ROLLBACK');
      console.warn(`[IncidentEngine] Endpoint ${endpointId} was deleted during check; skipping.`);
      return;
    }
    let { consecutive_failures, consecutive_slow_checks } = epRes.rows[0];

    const failureThreshold = failure_threshold || 3;
    const latencyThreshold = latency_threshold_ms || 1000;
    const latencyFailureThreshold = latency_failure_threshold || 2;

    // ==========================================
    // OUTAGE DETECTION & RECOVERY
    // ==========================================
    if (status === 'down') {
      consecutive_failures += 1;
      consecutive_slow_checks = 0;

      await client.query(
        'UPDATE endpoints SET consecutive_failures = $1, consecutive_slow_checks = $2 WHERE id = $3',
        [consecutive_failures, consecutive_slow_checks, endpointId]
      );

      if (consecutive_failures >= failureThreshold) {
        const incRes = await client.query(
          "SELECT id FROM incidents WHERE endpoint_id = $1 AND incident_type = 'OUTAGE' AND status = 'ONGOING'",
          [endpointId]
        );

        if (incRes.rows.length === 0) {
          const newInc = await client.query(
            `INSERT INTO incidents (endpoint_id, incident_type, status, last_observed_at, details)
             VALUES ($1, 'OUTAGE', 'ONGOING', NOW(), $2)
             RETURNING id, incident_type`,
            [endpointId, error || 'Endpoint is down']
          );
          eventsToNotify.push({
            eventType: 'INCIDENT_CREATED',
            incidentId: newInc.rows[0].id,
            endpointId,
            incidentType: 'OUTAGE',
            timestamp: new Date().toISOString(),
          });
        } else {
          await client.query(
            "UPDATE incidents SET last_observed_at = NOW(), details = $1 WHERE id = $2",
            [error || 'Endpoint is down', incRes.rows[0].id]
          );
        }
      }
    } else {
      consecutive_failures = 0;
      await client.query(
        'UPDATE endpoints SET consecutive_failures = $1 WHERE id = $2',
        [consecutive_failures, endpointId]
      );

      const resolvedInc = await client.query(
        `UPDATE incidents 
         SET status = 'RESOLVED', resolved_at = NOW() 
         WHERE endpoint_id = $1 AND incident_type = 'OUTAGE' AND status = 'ONGOING'
         RETURNING id, incident_type`,
        [endpointId]
      );
      if (resolvedInc.rows.length > 0) {
        eventsToNotify.push({
          eventType: 'INCIDENT_RESOLVED',
          incidentId: resolvedInc.rows[0].id,
          endpointId,
          incidentType: 'OUTAGE',
          timestamp: new Date().toISOString(),
        });
      }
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
            const newLatInc = await client.query(
              `INSERT INTO incidents (endpoint_id, incident_type, status, last_observed_at, details)
               VALUES ($1, 'HIGH_LATENCY', 'ONGOING', NOW(), $2)
               RETURNING id, incident_type`,
              [endpointId, `High latency: ${response_time_ms}ms (threshold: ${latencyThreshold}ms)`]
            );
            eventsToNotify.push({
              eventType: 'INCIDENT_CREATED',
              incidentId: newLatInc.rows[0].id,
              endpointId,
              incidentType: 'HIGH_LATENCY',
              timestamp: new Date().toISOString(),
            });
          } else {
            await client.query(
              "UPDATE incidents SET last_observed_at = NOW(), details = $1 WHERE id = $2",
              [`High latency: ${response_time_ms}ms`, latIncRes.rows[0].id]
            );
          }
        }
      } else {
        consecutive_slow_checks = 0;
        await client.query(
          'UPDATE endpoints SET consecutive_slow_checks = $1 WHERE id = $2',
          [consecutive_slow_checks, endpointId]
        );

        const resolvedLatInc = await client.query(
          `UPDATE incidents 
           SET status = 'RESOLVED', resolved_at = NOW() 
           WHERE endpoint_id = $1 AND incident_type = 'HIGH_LATENCY' AND status = 'ONGOING'
           RETURNING id, incident_type`,
          [endpointId]
        );
        if (resolvedLatInc.rows.length > 0) {
          eventsToNotify.push({
            eventType: 'INCIDENT_RESOLVED',
            incidentId: resolvedLatInc.rows[0].id,
            endpointId,
            incidentType: 'HIGH_LATENCY',
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    await client.query('COMMIT');

    // Enqueue notification jobs AFTER successful commit to prevent phantom events
    for (const evt of eventsToNotify) {
      await notificationQueue.add(evt.eventType, evt, {
        jobId: `${evt.eventType.toLowerCase()}-${evt.incidentId}-${Date.now()}`
      });
    }

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error in incident detection engine:', err);
  } finally {
    client.release();
  }
};
