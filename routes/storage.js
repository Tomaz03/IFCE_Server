// Storage Routes - Photo upload/download
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const userDir = path.join(uploadsDir, req.user.id);
        if (!fs.existsSync(userDir)) {
            fs.mkdirSync(userDir, { recursive: true });
        }
        cb(null, userDir);
    },
    filename: (req, file, cb) => {
        const timestamp = Date.now();
        const ext = path.extname(file.originalname) || '.jpg';
        cb(null, `${timestamp}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Tipo de arquivo não permitido'));
        }
    }
});

// POST /api/storage/upload - Upload a photo
router.post('/upload', authenticateToken, upload.single('photo'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhuma foto enviada' });
        }

        const publicUrl = `/uploads/${req.user.id}/${req.file.filename}`;
        res.json({
            url: publicUrl,
            filename: req.file.filename
        });
    } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/storage/upload-base64 - Upload a photo from base64
router.post('/upload-base64', authenticateToken, async (req, res) => {
    try {
        const { base64, fileName } = req.body;
        if (!base64) {
            return res.status(400).json({ error: 'Dados da foto não fornecidos' });
        }

        const userDir = path.join(uploadsDir, req.user.id);
        if (!fs.existsSync(userDir)) {
            fs.mkdirSync(userDir, { recursive: true });
        }

        const finalFileName = fileName || `${Date.now()}.jpg`;
        const filePath = path.join(userDir, finalFileName);

        // Remove data:image/jpeg;base64, prefix if present
        const cleanBase64 = base64.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(cleanBase64, 'base64');
        fs.writeFileSync(filePath, buffer);

        const publicUrl = `/uploads/${req.user.id}/${finalFileName}`;
        res.json({ url: publicUrl, filename: finalFileName });
    } catch (err) {
        console.error('Base64 upload error:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
