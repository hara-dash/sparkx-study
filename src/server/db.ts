import { Pool } from 'pg';

// Simple DB helper using environment DATABASE_URL
// Adjust to your project's DB client if you're using a different pattern.

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function query(text: string, params?: any[]) {
  const res = await pool.query(text, params);
  return res;
}

export default { query };
