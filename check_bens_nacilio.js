const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function checkBens() {
    try {
        const searchName = 'Nacilio';
        console.log(`--- Checking items for: ${searchName} ---`);
        const res = await pool.query(`
            SELECT numero, descricao, responsavel 
            FROM patrimonio_suap 
            WHERE responsavel ILIKE $1 
            LIMIT 10;
        `, [`%${searchName}%`]);
        console.log(JSON.stringify(res.rows, null, 2));

    } catch (err) {
        console.error('Error checking bens:', err);
    } finally {
        await pool.end();
    }
}

checkBens();
