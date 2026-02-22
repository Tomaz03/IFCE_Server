const { Pool } = require('pg');
const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function hexDump(str) {
    return Array.from(str).map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join(' ');
}

async function analyzeEncoding() {
    try {
        console.log('--- Analyzing Encoding for Nacílio ---');

        const profileRes = await pool.query("SELECT full_name FROM profiles WHERE full_name ILIKE '%nacilio%';");
        if (profileRes.rows.length > 0) {
            const name = profileRes.rows[0].full_name;
            console.log(`Profile Name: "${name}"`);
            console.log(`Hex: ${await hexDump(name)}`);
        } else {
            console.log('Profile for Nacilio not found!');
        }

        const suapRes = await pool.query("SELECT DISTINCT responsavel FROM patrimonio_suap WHERE responsavel ILIKE '%nacilio%';");
        for (const row of suapRes.rows) {
            console.log(`SUAP Responsável: "${row.responsavel}"`);
            console.log(`Hex: ${await hexDump(row.responsavel)}`);
        }

        console.log('\n--- Analyzing Encoding for Ângelo ---');

        const profileResA = await pool.query("SELECT full_name FROM profiles WHERE full_name ILIKE '%angelo%';");
        if (profileResA.rows.length > 0) {
            const name = profileResA.rows[0].full_name;
            console.log(`Profile Name: "${name}"`);
            console.log(`Hex: ${await hexDump(name)}`);
        }

        const suapResA = await pool.query("SELECT DISTINCT responsavel FROM patrimonio_suap WHERE responsavel ILIKE '%angelo%';");
        for (const row of suapResA.rows) {
            console.log(`SUAP Responsável: "${row.responsavel}"`);
            console.log(`Hex: ${await hexDump(row.responsavel)}`);
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

analyzeEncoding();
