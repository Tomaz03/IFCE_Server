const { Pool } = require('pg');
const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function verifyUnaccent() {
    try {
        console.log('--- Verifying unaccent extension ---');
        const res = await pool.query("SELECT unaccent('Ângelo') as test1, unaccent('Nacílio') as test2;");
        console.log('Results:', JSON.stringify(res.rows[0], null, 2));

        if (res.rows[0].test1 === 'Angelo' && res.rows[0].test2 === 'Nacilio') {
            console.log('SUCCESS: unaccent is working correctly in the database.');
        } else {
            console.log('FAILURE: unaccent is NOT stripping accents.');
        }

        console.log('\n--- Testing Search Pattern ---');
        const pattern = '%Ângelo%';
        const resPattern = await pool.query("SELECT unaccent($1) as pattern", [pattern]);
        console.log(`Pattern "${pattern}" becomes "${resPattern.rows[0].pattern}"`);

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

verifyUnaccent();
