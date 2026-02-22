// Inventário CRUD Routes
const express = require('express');
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/inventario - List inventários (with filters)
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { user_id, campus, limit = 100, offset = 0 } = req.query;
        let query = 'SELECT * FROM inventario';
        const params = [];
        const conditions = [];

        if (user_id) {
            params.push(user_id);
            conditions.push(`user_id = $${params.length}`);
        }
        if (campus) {
            params.push(campus);
            conditions.push(`campus_inventariado = $${params.length}`);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY created_at DESC';
        params.push(parseInt(limit));
        query += ` LIMIT $${params.length}`;
        params.push(parseInt(offset));
        query += ` OFFSET $${params.length}`;

        const result = await pool.query(query, params);
        res.json({ data: result.rows, count: result.rowCount });
    } catch (err) {
        console.error('List inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/inventario/count - Count inventários
router.get('/count', authenticateToken, async (req, res) => {
    try {
        const { user_id, campus } = req.query;
        let query = 'SELECT count(*) FROM inventario';
        const params = [];
        const conditions = [];

        if (user_id) {
            params.push(user_id);
            conditions.push(`user_id = $${params.length}`);
        }
        if (campus) {
            params.push(campus);
            conditions.push(`campus_inventariado = $${params.length}`);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        const result = await pool.query(query, params);
        res.json({ count: parseInt(result.rows[0].count) });
    } catch (err) {
        console.error('Count inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/inventario/by-tombo - Search by tombo values
router.get('/by-tombo', authenticateToken, async (req, res) => {
    try {
        const { tombos } = req.query; // comma-separated
        if (!tombos) return res.json({ data: [] });
        const tomboList = tombos.split(',');
        const placeholders = tomboList.map((_, i) => `$${i + 1}`).join(',');
        const result = await pool.query(
            `SELECT tombo FROM inventario WHERE tombo IN (${placeholders})`,
            tomboList
        );
        res.json({ data: result.rows });
    } catch (err) {
        console.error('By-tombo error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/inventario/search - Search inventários with ilike
router.get('/search', authenticateToken, async (req, res) => {
    try {
        const { field, value, limit = 10 } = req.query;
        const allowedFields = ['responsavel_novo', 'descricao_suap', 'descricao_nova', 'tombo', 'campus_inventariado'];
        if (!allowedFields.includes(field)) {
            return res.status(400).json({ error: 'Campo não permitido' });
        }
        const result = await pool.query(
            `SELECT id, tombo, descricao_suap, descricao_nova, responsavel_novo FROM inventario WHERE unaccent(${field}) ILIKE unaccent($1) LIMIT $2`,
            [`%${value}%`, parseInt(limit)]
        );
        res.json({ data: result.rows });
    } catch (err) {
        console.error('Search inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/inventario/all - Get ALL inventários for exports (no limit)
router.get('/all', authenticateToken, async (req, res) => {
    try {
        const { campus } = req.query;
        let query = 'SELECT * FROM inventario';
        const params = [];
        if (campus) {
            params.push(campus);
            query += ` WHERE campus_inventariado = $${params.length}`;
        }
        query += ' ORDER BY created_at DESC';
        const result = await pool.query(query, params);
        res.json({ data: result.rows, count: result.rowCount });
    } catch (err) {
        console.error('All inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/inventario/stats - Statistics for campus
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        const { campus } = req.query;
        const params = [];
        let whereClause = '';
        if (campus) {
            params.push(campus);
            whereClause = ` WHERE campus_inventariado = $${params.length}`;
        }

        const totalResult = await pool.query(`SELECT count(*) FROM inventario${whereClause}`, params);

        // Group by user
        const byUserResult = await pool.query(
            `SELECT p.full_name, count(*) as count 
       FROM inventario i 
       LEFT JOIN profiles p ON i.user_id = p.id 
       ${whereClause ? whereClause.replace('campus_inventariado', 'i.campus_inventariado') : ''}
       GROUP BY p.full_name 
       ORDER BY count DESC`,
            params
        );

        res.json({
            total: parseInt(totalResult.rows[0].count),
            by_user: byUserResult.rows
        });
    } catch (err) {
        console.error('Stats error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/inventario/:id - Get single inventário
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM inventario WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Inventário não encontrado' });
        }
        res.json({ data: result.rows[0] });
    } catch (err) {
        console.error('Get inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/inventario - Create inventário
router.post('/', authenticateToken, async (req, res) => {
    try {
        const record = req.body;
        const columns = Object.keys(record);
        const values = Object.values(record);
        const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');

        const result = await pool.query(
            `INSERT INTO inventario (${columns.join(', ')}) 
       VALUES (${placeholders}) 
       RETURNING *`,
            values
        );
        res.status(201).json({ data: result.rows[0] });
    } catch (err) {
        console.error('Create inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/inventario/:id - Update inventário
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const record = req.body;
        const columns = Object.keys(record);
        const values = Object.values(record);
        const setClause = columns.map((col, i) => `${col} = $${i + 1}`).join(', ');
        values.push(req.params.id);

        const result = await pool.query(
            `UPDATE inventario SET ${setClause} WHERE id = $${values.length} RETURNING *`,
            values
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Inventário não encontrado' });
        }
        res.json({ data: result.rows[0] });
    } catch (err) {
        console.error('Update inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/inventario/:id - Delete inventário
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM inventario WHERE id = $1 RETURNING id', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Inventário não encontrado' });
        }
        res.json({ message: 'Deleted' });
    } catch (err) {
        console.error('Delete inventario error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
