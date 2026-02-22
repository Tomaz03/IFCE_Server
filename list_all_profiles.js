const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function listAllProfiles() {
    try {
        console.log('--- All Profiles ---');
        const res = await pool.query(`
            SELECT id, full_name, email FROM profiles;
        `);
        console.log(JSON.stringify(res.rows, null, 2));

    } catch (err) {
        console.error('Error listing profiles:', err);
    } finally {
        await pool.end();
    }
}

listAllProfiles();
