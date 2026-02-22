const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function verify() {
    try {
        const res = await pool.query(`
            SELECT table_name, column_name, column_default 
            FROM information_schema.columns 
            WHERE table_schema = 'public' AND column_name = 'id' AND table_name IN ('inventario', 'categories');
        `);
        console.log('Final Verification:', res.rows);
    } catch (err) {
        console.error('Error verifying:', err);
    } finally {
        await pool.end();
    }
}

verify();
