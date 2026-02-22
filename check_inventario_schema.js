const { Pool } = require('pg');

const pool = new Pool({
    host: '127.0.0.1',
    port: 5434,
    database: 'app_ifce_db',
    user: 'user_admin',
    password: 'password123',
});

async function checkSchema() {
    try {
        console.log('--- Table Schema: inventario ---');
        const res = await pool.query(`
            SELECT 
                column_name, 
                data_type, 
                column_default, 
                is_nullable,
                is_identity,
                identity_generation
            FROM 
                information_schema.columns 
            WHERE 
                table_name = 'inventario'
            ORDER BY ordinal_position;
        `);
        console.log(JSON.stringify(res.rows, null, 2));

        console.log('\n--- Constraints: inventario ---');
        const constraints = await pool.query(`
            SELECT
                tc.constraint_name, tc.table_name, kcu.column_name, 
                tc.constraint_type
            FROM 
                information_schema.table_constraints AS tc 
                JOIN information_schema.key_column_usage AS kcu
                  ON tc.constraint_name = kcu.constraint_name
                  AND tc.table_schema = kcu.table_schema
            WHERE tc.table_name = 'inventario';
        `);
        console.log(JSON.stringify(constraints.rows, null, 2));

    } catch (err) {
        console.error('Error checking schema:', err);
    } finally {
        await pool.end();
    }
}

checkSchema();
