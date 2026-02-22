const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function enableUnaccent() {
    try {
        console.log('Attempting to enable unaccent extension...');
        await pool.query('CREATE EXTENSION IF NOT EXISTS unaccent;');
        console.log('Extension unaccent enabled successfully.');

        // Test it
        const res = await pool.query("SELECT unaccent('Nacílio') as result;");
        console.log('Test result:', res.rows[0].result);

    } catch (err) {
        console.error('Error enabling unaccent:', err);
    } finally {
        await pool.end();
    }
}

enableUnaccent();
