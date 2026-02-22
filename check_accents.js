const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function checkAccents() {
    try {
        console.log('--- Checking for names with accents in patrimonio_suap ---');
        // Simple regex-based check for common accented characters
        const res = await pool.query(`
            SELECT responsavel, COUNT(*) 
            FROM patrimonio_suap 
            WHERE responsavel ~ '[áéíóúâêîôûãõàèìòùçÁÉÍÓÚÂÊÎÔÛÃÕÀÈÌÒÙÇ]'
            GROUP BY responsavel
            LIMIT 10;
        `);
        console.log('Sample accented names found:', JSON.stringify(res.rows, null, 2));

    } catch (err) {
        console.error('Error checking accents:', err);
    } finally {
        await pool.end();
    }
}

checkAccents();
