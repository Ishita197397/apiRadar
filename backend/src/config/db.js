import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const useSsl =
	process.env.DATABASE_SSL === 'true' ||
	(process.env.NODE_ENV === 'production' && process.env.DATABASE_SSL !== 'false');

const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
	...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});

pool.on('error', (err) => {
	console.error('Unexpected error on idle PostgreSQL client', err);
	process.exit(-1);
});

export default pool;
