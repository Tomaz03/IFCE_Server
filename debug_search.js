const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function debugSearch() {
    try {
        console.log('--- Testing Search for Nacilio ---');
        // Test with and without unaccent
        const resNacilioRaw = await pool.query("SELECT responsavel, count(*) FROM patrimonio_suap WHERE responsavel ILIKE '%Nacílio%' GROUP BY responsavel;");
        console.log('Nacilio Raw:', JSON.stringify(resNacilioRaw.rows, null, 2));

        const resNacilioUnaccent = await pool.query("SELECT responsavel, count(*) FROM patrimonio_suap WHERE unaccent(responsavel) ILIKE unaccent('%Nacílio%') GROUP BY responsavel;");
        console.log('Nacilio Unaccent:', JSON.stringify(resNacilioUnaccent.rows, null, 2));

        console.log('\n--- Testing Search for Angelo ---');
        const resAngeloRaw = await pool.query("SELECT responsavel, count(*) FROM patrimonio_suap WHERE responsavel ILIKE '%Angelo%' GROUP BY responsavel;");
        console.log('Angelo Raw:', JSON.stringify(resAngeloRaw.rows, null, 2));

        const resAngeloUnaccent = await pool.query("SELECT responsavel, count(*) FROM patrimonio_suap WHERE unaccent(responsavel) ILIKE unaccent('%Ângelo%') GROUP BY responsavel;");
        console.log('Angelo Unaccent:', JSON.stringify(resAngeloUnaccent.rows, null, 2));

        // Let's see if there are partial matches that are being missed
        const resSimilarNacilio = await pool.query("SELECT responsavel, count(*) FROM patrimonio_suap WHERE responsavel ILIKE '%Fernandes do Carmo%' GROUP BY responsavel;");
        console.log('\nSimilar Nacilio (by surname):', JSON.stringify(resSimilarNacilio.rows, null, 2));

        const resSimilarAngelo = await pool.query("SELECT responsavel, count(*) FROM patrimonio_suap WHERE responsavel ILIKE '%Freitas Maia%' GROUP BY responsavel;");
        console.log('\nSimilar Angelo (by surname):', JSON.stringify(resSimilarAngelo.rows, null, 2));

    } catch (err) {
        console.error('Error debugging search:', err);
    } finally {
        await pool.end();
    }
}

debugSearch();
