const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function checkProfiles() {
    try {
        console.log('--- Profiles ---');
        const res = await pool.query(`
            SELECT id, full_name, email FROM profiles 
            WHERE full_name ILIKE '%nacilio%' OR full_name ILIKE '%angelo%';
        `);
        console.log(JSON.stringify(res.rows, null, 2));

    } catch (err) {
        console.error('Error checking profiles:', err);
    } finally {
        await pool.end();
    }
}

checkProfiles();
