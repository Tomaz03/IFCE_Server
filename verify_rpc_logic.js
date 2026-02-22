async function testRPC() {
    const API_BASE = 'http://localhost:3001/api';

    // We need a token. Let's assume we can get one or the server allows a test bypass
    // But better yet, I'll just check the DB logs or use the DB directly to simulate the query exactly as it is in the route.

    console.log('Testing RPC-like queries directly in DB to verify unaccent behavior...');
}

const { Pool } = require('pg');
const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function verifyQueryLogic() {
    try {
        const testNames = [
            { profile: 'Nacílio Fernandes do Carmo', search: 'Nacílio Fernandes do Carmo' },
            { profile: 'Ângelo Ernani Freitas Maia', search: 'Ângelo Ernani Freitas Maia' }
        ];

        for (const test of testNames) {
            console.log(`\n--- Testing for ${test.profile} ---`);

            // This is what count_patrimonio_by_name does:
            const countRes = await pool.query(
                `SELECT count(*) FROM patrimonio_suap WHERE unaccent(responsavel) ILIKE unaccent($1)`,
                [`%${test.search}%`]
            );
            console.log(`Count with unaccent: ${countRes.rows[0].count}`);

            // This is what search_patrimonio_by_name does:
            const searchRes = await pool.query(
                `SELECT responsavel, count(*) FROM patrimonio_suap WHERE unaccent(responsavel) ILIKE unaccent($1) GROUP BY responsavel`,
                [`%${test.search}%`]
            );
            console.log('Matches found:', JSON.stringify(searchRes.rows, null, 2));
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

verifyQueryLogic();
