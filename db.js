// Database connection pool for PostgreSQL
const { Pool } = require('pg');

// Use DATABASE_URL env var (for Render deploy) or fallback to Neon connection string
const connectionString = process.env.DATABASE_URL ||
    'postgresql://neondb_owner:npg_TcnyQDx36FNi@ep-curly-surf-aii0llix-pooler.c-4.us-east-1.aws.neon.tech/neondb?sslmode=require';

const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
});

// Verify connection and unaccent extension
pool.query("SELECT unaccent('test')")
    .then(() => console.log('✅ Database connected to Neon and unaccent extension verified.'))
    .catch(err => {
        console.error('❌ Database connection or unaccent extension error:', err.message);
        if (err.message.includes('unaccent')) {
            console.log('Attempting to enable unaccent extension...');
            pool.query('CREATE EXTENSION IF NOT EXISTS unaccent;')
                .then(() => console.log('✅ Extension unaccent enabled.'))
                .catch(e => console.error('❌ Failed to enable unaccent:', e.message));
        }
    });

module.exports = pool;
