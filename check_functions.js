const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function checkFunctions() {
    try {
        console.log('--- Database Functions ---');
        const res = await pool.query(`
            SELECT proname, prosrc 
            FROM pg_proc 
            WHERE proname IN ('count_patrimonio_by_name', 'search_patrimonio_by_name');
        `);
        console.log(JSON.stringify(res.rows, null, 2));

    } catch (err) {
        console.error('Error checking functions:', err);
    } finally {
        await pool.end();
    }
}

checkFunctions();
