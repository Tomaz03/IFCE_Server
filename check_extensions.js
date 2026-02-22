const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function checkExtensions() {
    try {
        console.log('--- Database Extensions ---');
        const res = await pool.query('SELECT extname FROM pg_extension;');
        console.log(JSON.stringify(res.rows, null, 2));

    } catch (err) {
        console.error('Error checking extensions:', err);
    } finally {
        await pool.end();
    }
}

checkExtensions();
