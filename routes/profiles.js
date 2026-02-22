// Profiles Routes
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/profiles - List all profiles
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { campus } = req.query;
        let query = 'SELECT id, full_name, email, role, campus, updated_at FROM profiles';
        const params = [];
        if (campus) {
            params.push(campus);
            query += ` WHERE campus = $${params.length}`;
        }
        query += ' ORDER BY full_name';
        const result = await pool.query(query, params);
        res.json({ data: result.rows });
    } catch (err) {
        console.error('List profiles error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/profiles/:id - Get single profile
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, full_name, email, role, campus, updated_at FROM profiles WHERE id = $1',
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Perfil não encontrado' });
        }
        res.json({ data: result.rows[0] });
    } catch (err) {
        console.error('Get profile error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/profiles/:id - Update profile
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { full_name, role, campus } = req.body;
        const result = await pool.query(
            `UPDATE profiles SET full_name = COALESCE($1, full_name), role = COALESCE($2, role), campus = COALESCE($3, campus), updated_at = NOW()
       WHERE id = $4 RETURNING id, full_name, email, role, campus, updated_at`,
            [full_name, role, campus, req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Perfil não encontrado' });
        }
        res.json({ data: result.rows[0] });
    } catch (err) {
        console.error('Update profile error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/profiles/:id/password - Reset password
router.put('/:id/password', authenticateToken, async (req, res) => {
    try {
        // Only admin or self can reset password
        if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
            return res.status(403).json({ error: 'Sem permissão' });
        }
        const { password } = req.body;
        if (!password) return res.status(400).json({ error: 'Senha é obrigatória' });

        const hash = await bcrypt.hash(password, 10);
        await pool.query('UPDATE profiles SET password_hash = $1 WHERE id = $2', [hash, req.params.id]);
        res.json({ message: 'Senha atualizada' });
    } catch (err) {
        console.error('Reset password error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/profiles/:id - Delete profile
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Sem permissão' });
        }
        await pool.query('DELETE FROM profiles WHERE id = $1', [req.params.id]);
        res.json({ message: 'Deleted' });
    } catch (err) {
        console.error('Delete profile error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
