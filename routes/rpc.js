// RPC Route - Replaces supabase.rpc() calls
const express = require('express');
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/rpc/:functionName - Execute an RPC function
router.get('/:functionName', authenticateToken, async (req, res) => {
    try {
        const { functionName } = req.params;

        switch (functionName) {
            case 'count_patrimonio_by_name': {
                const { search_text } = req.query;
                if (!search_text) return res.json({ result: 0 });

                // Robust word-based search
                const words = search_text.trim().split(/\s+/).filter(w => w.length > 2);
                if (words.length === 0) return res.json({ result: 0 });

                const conditions = words.map((_, i) => `unaccent(responsavel) ILIKE unaccent($${i + 1})`);
                const params = words.map(w => `%${w}%`);

                console.log(`RPC count_patrimonio_by_name: words=[${words.join(', ')}]`);
                const result = await pool.query(
                    `SELECT count(*) FROM patrimonio_suap WHERE ${conditions.join(' AND ')}`,
                    params
                );
                console.log(`Result count: ${result.rows[0].count}`);
                return res.json({ result: parseInt(result.rows[0].count) });
            }

            case 'search_patrimonio_by_name': {
                const { search_text, limit_count = 6 } = req.query;
                if (!search_text) return res.json({ result: [] });

                const words = search_text.trim().split(/\s+/).filter(w => w.length > 2);
                if (words.length === 0) return res.json({ result: [] });

                const conditions = words.map((_, i) => `unaccent(responsavel) ILIKE unaccent($${i + 1})`);
                const params = words.map(w => `%${w}%`);

                const result = await pool.query(
                    `SELECT * FROM patrimonio_suap WHERE ${conditions.join(' AND ')} ORDER BY numero LIMIT $${params.length + 1}`,
                    [...params, parseInt(limit_count)]
                );
                return res.json({ result: result.rows });
            }

            default:
                return res.status(404).json({ error: `Função '${functionName}' não encontrada` });
        }
    } catch (err) {
        console.error('RPC error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
