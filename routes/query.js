// Generic Query Route - Supports the from() builder in the API client
const express = require('express');
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Allowed tables for security
const ALLOWED_TABLES = ['inventario', 'patrimonio_suap', 'profiles', 'categories', 'relatorio_estruturado', 'locations'];

function parseFilters(query) {
    const filters = [];
    for (const [key, val] of Object.entries(query)) {
        const match = key.match(/^filter_(eq|neq|ilike|in|is|gt|lt|gte|lte)_(.+)$/);
        if (match) {
            filters.push({ type: match[1], col: match[2], val });
        }
    }
    return filters;
}

function buildWhereClause(filters, startIdx = 1) {
    if (filters.length === 0) return { clause: '', params: [] };

    const conditions = [];
    const params = [];
    let idx = startIdx;

    for (const f of filters) {
        switch (f.type) {
            case 'eq':
                conditions.push(`"${f.col}" = $${idx}`);
                params.push(f.val);
                idx++;
                break;
            case 'neq':
                conditions.push(`"${f.col}" != $${idx}`);
                params.push(f.val);
                idx++;
                break;
            case 'ilike':
                conditions.push(`unaccent("${f.col}") ILIKE unaccent($${idx})`);
                params.push(f.val);
                idx++;
                break;
            case 'in':
                const vals = JSON.parse(f.val);
                const placeholders = vals.map((_, i) => `$${idx + i}`).join(',');
                conditions.push(`"${f.col}" IN (${placeholders})`);
                params.push(...vals);
                idx += vals.length;
                break;
            case 'is':
                if (f.val === 'null') {
                    conditions.push(`"${f.col}" IS NULL`);
                } else {
                    conditions.push(`"${f.col}" IS NOT NULL`);
                }
                break;
            case 'gt':
                conditions.push(`"${f.col}" > $${idx}`);
                params.push(f.val);
                idx++;
                break;
            case 'lt':
                conditions.push(`"${f.col}" < $${idx}`);
                params.push(f.val);
                idx++;
                break;
            case 'gte':
                conditions.push(`"${f.col}" >= $${idx}`);
                params.push(f.val);
                idx++;
                break;
            case 'lte':
                conditions.push(`"${f.col}" <= $${idx}`);
                params.push(f.val);
                idx++;
                break;
        }
    }

    return { clause: 'WHERE ' + conditions.join(' AND '), params };
}

// GET /api/query/:table - Select with filters
router.get('/:table', authenticateToken, async (req, res) => {
    try {
        const table = req.params.table;
        if (!ALLOWED_TABLES.includes(table)) {
            return res.status(400).json({ error: `Tabela '${table}' não permitida` });
        }

        const filters = parseFilters(req.query);
        let { clause, params } = buildWhereClause(filters);

        // Handle 'or' filters (support both single string and array of strings)
        const orParams = Array.isArray(req.query.or) ? req.query.or : (req.query.or ? [req.query.or] : []);
        if (orParams.length > 0) {
            const allOrConditions = [];
            orParams.forEach(orStr => {
                const orMatch = orStr.match(/^\((.+)\)$/);
                if (orMatch) {
                    const parts = orMatch[1].split(',');
                    const currentOrConditions = [];
                    parts.forEach(p => {
                        const [col, op, val] = p.split('.');
                        if (col && op && val) {
                            params.push(val);
                            if (op === 'ilike') {
                                currentOrConditions.push(`unaccent("${col}") ILIKE unaccent($${params.length})`);
                            } else {
                                const operator = op === 'eq' ? '=' : 'ILIKE';
                                currentOrConditions.push(`"${col}" ${operator} $${params.length}`);
                            }
                        }
                    });
                    if (currentOrConditions.length > 0) {
                        allOrConditions.push(`(${currentOrConditions.join(' OR ')})`);
                    }
                }
            });
            if (allOrConditions.length > 0) {
                const orFullClause = allOrConditions.join(' AND ');
                clause = clause ? `${clause} AND ${orFullClause}` : `WHERE ${orFullClause}`;
            }
        }

        const select = req.query.select || '*';
        const isCount = req.query.count === 'exact';
        const isHead = req.query.head === 'true';

        // Build query
        let sql;
        let joinClause = '';
        if (isHead && isCount) {
            sql = `SELECT count(*) FROM "${table}" ${clause}`;
        } else {
            // Normalize select string (remove newlines and extra spaces)
            let selectClause = select.replace(/\s+/g, ' ').trim();
            if (table === 'profiles' && selectClause === '*') {
                selectClause = 'id, full_name, email, role, campus, updated_at';
            }

            // Handle basic JOINs (e.g. *, profiles:user_id(full_name))
            // Regex handles optional alias before colon
            const joinMatch = selectClause.match(/(.+),\s*(\w+):?(\w+)?\s*\((.+)\)/);

            if (joinMatch) {
                const baseSelect = joinMatch[1].trim();
                const joinedTable = joinMatch[2].trim();
                const foreignKey = joinMatch[3] ? joinMatch[3].trim() : 'user_id';
                const joinedCols = joinMatch[4].replace(/\)/g, '').split(',').map(c => c.trim());

                // For relational lookups
                if (joinedTable === 'profiles') {
                    // Prefix columns in baseSelect with i. unless they already have a prefix
                    const aliasedBaseSelect = baseSelect === '*' ? 'i.*' : baseSelect.split(',').map(c => {
                        const col = c.trim();
                        if (col.includes('.') || col.includes('"')) return col;
                        return `i."${col}"`;
                    }).join(', ');

                    const jsonObject = joinedCols.map(c => `'${c}', p."${c}"`).join(', ');
                    selectClause = `${aliasedBaseSelect}, json_build_object(${jsonObject}) as "${joinedTable}"`;
                    joinClause = ` LEFT JOIN profiles p ON i."${foreignKey}" = p.id`;

                    // Prefix columns in WHERE/OR clause with 'i.' to avoid ambiguity
                    const aliasedClause = clause.replace(/"(\w+)"\s?(=|ILIKE|IS|NOT|IN|<|>|<=|>=)/g, 'i."$1" $2');
                    sql = `SELECT ${selectClause} FROM "${table}" i ${joinClause} ${aliasedClause}`;
                } else {
                    sql = `SELECT ${selectClause} FROM "${table}" ${clause}`;
                }
            } else {
                sql = `SELECT ${selectClause} FROM "${table}" ${clause}`;
            }
        }

        // Order
        if (req.query.order) {
            const tablePrefix = joinClause ? 'i.' : '';
            const [col, dir] = req.query.order.split('.');
            sql += ` ORDER BY ${tablePrefix}"${col}" ${dir === 'desc' ? 'DESC' : 'ASC'}`;
        }

        // Limit & Offset
        if (req.query.limit) {
            params.push(parseInt(req.query.limit));
            sql += ` LIMIT $${params.length}`;
        }
        if (req.query.offset) {
            params.push(parseInt(req.query.offset));
            sql += ` OFFSET $${params.length}`;
        }

        const result = await pool.query(sql, params);

        if (isHead && isCount) {
            return res.json({ data: null, count: parseInt(result.rows[0].count) });
        }

        // If count requested with data, run count query too
        let count = result.rowCount;
        if (isCount) {
            const countResult = await pool.query(`SELECT count(*) FROM "${table}" ${clause}`,
                buildWhereClause(filters).params);
            count = parseInt(countResult.rows[0].count);
        }

        res.json({ data: result.rows, count });
    } catch (err) {
        console.error('Query error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/query/:table - Insert
router.post('/:table', authenticateToken, async (req, res) => {
    try {
        const table = req.params.table;
        if (!ALLOWED_TABLES.includes(table)) {
            return res.status(400).json({ error: `Tabela '${table}' não permitida` });
        }

        const { record, upsert } = req.body;
        const columns = Object.keys(record);
        // Stringify objects/arrays for JSONB columns
        const values = Object.values(record).map(val =>
            (val !== null && typeof val === 'object') ? JSON.stringify(val) : val
        );
        const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');

        let sql;
        if (upsert) {
            // Use ON CONFLICT for upsert (assumes id as primary key)
            const updateClause = columns
                .filter(c => c !== 'id')
                .map((col, i) => `"${col}" = EXCLUDED."${col}"`)
                .join(', ');

            // If table is relatorio_estruturado, use chave as conflict target
            if (table === 'relatorio_estruturado') {
                sql = `INSERT INTO "${table}" (${columns.map(c => `"${c}"`).join(', ')}) 
                 VALUES (${placeholders}) 
                 ON CONFLICT (chave) DO UPDATE SET ${updateClause}
                 RETURNING *`;
            } else {
                sql = `INSERT INTO "${table}" (${columns.map(c => `"${c}"`).join(', ')}) 
                VALUES (${placeholders}) 
                ON CONFLICT (id) DO UPDATE SET ${updateClause}
                RETURNING *`;
            }
        } else {
            sql = `INSERT INTO "${table}" (${columns.map(c => `"${c}"`).join(', ')}) 
             VALUES (${placeholders}) 
             RETURNING *`;
        }

        const result = await pool.query(sql, values);
        res.status(201).json({ data: result.rows[0] });
    } catch (err) {
        console.error('Insert error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/query/:table - Update
router.put('/:table', authenticateToken, async (req, res) => {
    try {
        const table = req.params.table;
        if (!ALLOWED_TABLES.includes(table)) {
            return res.status(400).json({ error: `Tabela '${table}' não permitida` });
        }

        const { record } = req.body;
        const filters = parseFilters(req.query);
        if (filters.length === 0) {
            return res.status(400).json({ error: 'Filtros são obrigatórios para update' });
        }

        const columns = Object.keys(record);
        // Stringify objects/arrays for JSONB columns
        const values = Object.values(record).map(val =>
            (val !== null && typeof val === 'object') ? JSON.stringify(val) : val
        );
        const setClause = columns.map((col, i) => `"${col}" = $${i + 1}`).join(', ');

        const { clause, params: whereParams } = buildWhereClause(filters, values.length + 1);

        const result = await pool.query(
            `UPDATE "${table}" SET ${setClause} ${clause} RETURNING *`,
            [...values, ...whereParams]
        );
        res.json({ data: result.rows[0] || null });
    } catch (err) {
        console.error('Update error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/query/:table - Delete
router.delete('/:table', authenticateToken, async (req, res) => {
    try {
        const table = req.params.table;
        if (!ALLOWED_TABLES.includes(table)) {
            return res.status(400).json({ error: `Tabela '${table}' não permitida` });
        }

        const filters = parseFilters(req.query);
        if (filters.length === 0) {
            return res.status(400).json({ error: 'Filtros são obrigatórios para delete' });
        }

        const { clause, params } = buildWhereClause(filters);
        await pool.query(`DELETE FROM "${table}" ${clause}`, params);
        res.json({ message: 'Deleted' });
    } catch (err) {
        console.error('Delete error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
