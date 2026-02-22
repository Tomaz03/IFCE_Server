const { Pool } = require('pg');
const pool = new Pool({
    host: '127.0.0.1', port: 5434, database: 'app_ifce_db', user: 'user_admin', password: 'password123',
});

async function testCharacters() {
    try {
        const tests = [
            { raw: 'Conceição', expected: 'Conceicao' },
            { raw: 'Nacílio', expected: 'Nacilio' },
            { raw: 'Ângelo', expected: 'Angelo' },
            { raw: 'Timbó', expected: 'Timbo' },
            { raw: 'Ação', expected: 'Acao' }
        ];

        console.log('--- Database Character Normalization Test ---');
        for (const t of tests) {
            const res = await pool.query("SELECT unaccent($1) as val", [t.raw]);
            const actual = res.rows[0].val;
            console.log(`Input: "${t.raw}" -> Output: "${actual}" [${actual === t.expected ? 'OK' : 'FAIL'}]`);
        }
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

testCharacters();
