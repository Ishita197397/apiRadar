import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './src/config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
	try {
		const schemaPath = path.join(__dirname, 'schema.sql');
		const sql = fs.readFileSync(schemaPath, 'utf8');

		console.log('Running database migration...');
		await pool.query(sql);
		console.log('Database migration completed successfully!');
	} catch (err) {
		console.error('Migration failed:', err);
		process.exitCode = 1;
	} finally {
		await pool.end();
	}
}

runMigration();
