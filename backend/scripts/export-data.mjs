import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../src/config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function exportData() {
  try {
    console.log('Exporting database records for frontend dashboard...');

    // Fetch endpoints
    const endpointsRes = await pool.query('SELECT id, name, url, interval_seconds, method, expected_status_code, timeout_ms, is_active FROM endpoints');
    const endpoints = endpointsRes.rows;

    // Fetch monitoring history (strip raw error text, keep only error_type/status)
    const historyRes = await pool.query(`
      SELECT id, endpoint_id, status, status_code, response_time_ms, checked_at, error_type 
      FROM monitoring_history 
      ORDER BY checked_at ASC
    `);
    const history = historyRes.rows.map(row => ({
      id: row.id,
      endpoint_id: row.endpoint_id,
      status: row.status,
      status_code: row.status_code,
      response_time_ms: row.response_time_ms,
      checked_at: row.checked_at,
      error_type: row.error_type
    }));

    // Fetch incidents (leave out sensitive metadata)
    const incidentsRes = await pool.query(`
      SELECT id, endpoint_id, incident_type, status, started_at, resolved_at, last_observed_at
      FROM incidents 
      ORDER BY started_at ASC
    `);
    const incidents = incidentsRes.rows;

    const exportPayload = {
      exported_at: new Date().toISOString(),
      endpoints,
      monitoring_history: history,
      incidents
    };

    const targetDir = path.join(__dirname, '../../frontend/src');
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const targetPath = path.join(targetDir, 'data.json');
    fs.writeFileSync(targetPath, JSON.stringify(exportPayload, null, 2), 'utf8');

    console.log(`Successfully exported data to ${targetPath}`);
    console.log(`Endpoints: ${endpoints.length}, History records: ${history.length}, Incidents: ${incidents.length}`);
  } catch (err) {
    console.error('Data export failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

exportData();
