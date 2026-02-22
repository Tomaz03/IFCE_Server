// Express Server - Main Entry Point
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const inventarioRoutes = require('./routes/inventario');
const patrimonioRoutes = require('./routes/patrimonio');
const profilesRoutes = require('./routes/profiles');
const storageRoutes = require('./routes/storage');
const queryRoutes = require('./routes/query');
const rpcRoutes = require('./routes/rpc');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/patrimonio', patrimonioRoutes);
app.use('/api/profiles', profilesRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api/query', queryRoutes);
app.use('/api/rpc', rpcRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
    console.log(`📁 Uploads at: ${path.join(__dirname, 'uploads')}`);
});
