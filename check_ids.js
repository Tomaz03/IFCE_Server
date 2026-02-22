const { Pool } = require('pg');
const pool = new Pool({
    host: '127.0.0.1', port: 5434, database: 'app_ifce_db', user: 'user_admin', password: 'password123',
});

async function checkIds() {
    try {
        console.log('--- Profiles & Emails ---');
        const res = await pool.query("SELECT id, full_name, email FROM profiles;");
        console.log(JSON.stringify(res.rows, null, 2));

        // Let's also check if there are any users in auth.users that don't have profiles
        // We need to know the schema for auth. It's usually 'auth'.
        try {
            const authUsers = await pool.query("SELECT id, email FROM auth.users;");
            console.log('\n--- Auth Users ---');
            console.log(JSON.stringify(authUsers.rows, null, 2));
        } catch (e) {
            console.log('Cannot access auth.users (likely schema permissions)');
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

checkIds();
