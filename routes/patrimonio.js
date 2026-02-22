// Patrimônio Routes - Queries for patrimonio_suap table
const express = require('express');
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/patrimonio - Search patrimônio
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { numero, campus, search, limit = 50, offset = 0 } = req.query;

        let query = 'SELECT * FROM patrimonio_suap';
        const params = [];
        const conditions = [];

        if (numero) {
            params.push(numero);
            conditions.push(`numero = $${params.length}`);
        }
        if (campus) {
            params.push(campus);
            conditions.push(`campus = $${params.length}`);
        }
        if (search) {
            params.push(`%${search}%`);
            conditions.push(`(unaccent(numero) ILIKE unaccent($${params.length}) OR unaccent(descricao) ILIKE unaccent($${params.length}) OR unaccent(responsavel) ILIKE unaccent($${params.length}))`);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY numero';
        params.push(parseInt(limit));
        query += ` LIMIT $${params.length}`;
        params.push(parseInt(offset));
        query += ` OFFSET $${params.length}`;

        const result = await pool.query(query, params);
        res.json({ data: result.rows, count: result.rowCount });
    } catch (err) {
        console.error('Search patrimonio error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/patrimonio/by-numero/:numero - Exact match by numero
router.get('/by-numero/:numero', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM patrimonio_suap WHERE numero = $1',
            [req.params.numero]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Patrimônio não encontrado' });
        }
        res.json({ data: result.rows[0] });
    } catch (err) {
        console.error('Get patrimonio error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/patrimonio/count-by-name - Equivalent to rpc('count_patrimonio_by_name')
router.get('/count-by-name', authenticateToken, async (req, res) => {
    try {
        const { search_text } = req.query;
        if (!search_text) return res.json({ count: 0 });

        const words = search_text.trim().split(/\s+/).filter(w => w.length > 2);
        if (words.length === 0) return res.json({ count: 0 });

        const conditions = words.map((_, i) => `unaccent(responsavel) ILIKE unaccent($${i + 1})`);
        const params = words.map(w => `%${w}%`);

        const result = await pool.query(
            `SELECT count(*) FROM patrimonio_suap WHERE ${conditions.join(' AND ')}`,
            params
        );
        res.json({ count: parseInt(result.rows[0].count) });
    } catch (err) {
        console.error('Count by name error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/patrimonio/search-by-name - Equivalent to rpc('search_patrimonio_by_name')
router.get('/search-by-name', authenticateToken, async (req, res) => {
    try {
        const { search_text, limit_count = 6 } = req.query;
        if (!search_text) return res.json({ data: [] });

        const words = search_text.trim().split(/\s+/).filter(w => w.length > 2);
        if (words.length === 0) return res.json({ data: [] });

        const conditions = words.map((_, i) => `unaccent(responsavel) ILIKE unaccent($${i + 1})`);
        const params = words.map(w => `%${w}%`);

        const result = await pool.query(
            `SELECT * FROM patrimonio_suap WHERE ${conditions.join(' AND ')} LIMIT $${params.length + 1}`,
            [...params, parseInt(limit_count)]
        );
        res.json({ data: result.rows });
    } catch (err) {
        console.error('Search by name error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/patrimonio/rooms - Get distinct rooms for a campus
router.get('/rooms', authenticateToken, async (req, res) => {
    try {
        const { campus, search } = req.query;
        let query = 'SELECT DISTINCT sala FROM patrimonio_suap WHERE sala IS NOT NULL';
        const params = [];

        if (campus) {
            params.push(campus);
            query += ` AND campus = $${params.length}`;
        }
        if (search) {
            params.push(`%${search}%`);
            query += ` AND unaccent(sala) ILIKE unaccent($${params.length})`;
        }
        query += ' ORDER BY sala LIMIT 20';

        const result = await pool.query(query, params);
        res.json({ data: result.rows.map(r => r.sala) });
    } catch (err) {
        console.error('Rooms error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/patrimonio/responsaveis - Get distinct responsáveis
router.get('/responsaveis', authenticateToken, async (req, res) => {
    try {
        const { campus, search } = req.query;
        let query = 'SELECT DISTINCT responsavel FROM patrimonio_suap WHERE responsavel IS NOT NULL';
        const params = [];

        if (campus) {
            params.push(campus);
            query += ` AND campus = $${params.length}`;
        }
        if (search) {
            params.push(`%${search}%`);
            query += ` AND unaccent(responsavel) ILIKE unaccent($${params.length})`;
        }
        query += ' ORDER BY responsavel LIMIT 20';

        const result = await pool.query(query, params);
        res.json({ data: result.rows.map(r => r.responsavel) });
    } catch (err) {
        console.error('Responsaveis error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/patrimonio/campus-counts - Counts per campus
router.get('/campus-counts', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT campus as name, count(*) as count FROM patrimonio_suap 
       WHERE campus IS NOT NULL 
       GROUP BY campus 
       ORDER BY campus`
        );
        res.json({ data: result.rows.map(r => ({ name: r.name, count: parseInt(r.count) })) });
    } catch (err) {
        console.error('Campus counts error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/patrimonio/campus-summary/:campus - Items for a specific campus
router.get('/campus-summary/:campus', authenticateToken, async (req, res) => {
    try {
        const { limit = 50, offset = 0, search } = req.query;
        let query = 'SELECT * FROM patrimonio_suap WHERE campus = $1';
        const params = [req.params.campus];

        if (search) {
            params.push(`%${search}%`);
            query += ` AND (unaccent(numero) ILIKE unaccent($${params.length}) OR unaccent(descricao) ILIKE unaccent($${params.length}))`;
        }

        query += ' ORDER BY numero';
        params.push(parseInt(limit));
        query += ` LIMIT $${params.length}`;
        params.push(parseInt(offset));
        query += ` OFFSET $${params.length}`;

        const result = await pool.query(query, params);

        // Get total count
        let countQuery = 'SELECT count(*) FROM patrimonio_suap WHERE campus = $1';
        const countParams = [req.params.campus];
        if (search) {
            countParams.push(`%${search}%`);
            countQuery += ` AND (unaccent(numero) ILIKE unaccent($${countParams.length}) OR unaccent(descricao) ILIKE unaccent($${countParams.length}))`;
        }
        const countResult = await pool.query(countQuery, countParams);

        res.json({
            data: result.rows,
            count: parseInt(countResult.rows[0].count)
        });
    } catch (err) {
        console.error('Campus summary error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
