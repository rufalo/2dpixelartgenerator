const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, '../../data');

// Ensure data directory exists
async function ensureDataDir() {
    try {
        await fs.mkdir(DATA_DIR, { recursive: true });
    } catch (error) {
        console.error('Error creating data directory:', error);
    }
}

// Initialize data directory on module load
ensureDataDir();

// Save art
router.post('/save', async (req, res) => {
    try {
        await ensureDataDir();
        
        const { name, width, height, pixels, timestamp } = req.body;
        
        if (!name || !width || !height || !pixels) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        const id = uuidv4();
        const artData = {
            id,
            name,
            width,
            height,
            pixels,
            timestamp: timestamp || new Date().toISOString()
        };
        
        const filePath = path.join(DATA_DIR, `${id}.json`);
        await fs.writeFile(filePath, JSON.stringify(artData, null, 2));
        
        res.json({ id, message: 'Art saved successfully' });
    } catch (error) {
        console.error('Error saving art:', error);
        res.status(500).json({ error: 'Failed to save art' });
    }
});

// Load art by ID
router.get('/load/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const filePath = path.join(DATA_DIR, `${id}.json`);
        
        const fileContent = await fs.readFile(filePath, 'utf8');
        const artData = JSON.parse(fileContent);
        
        res.json(artData);
    } catch (error) {
        if (error.code === 'ENOENT') {
            res.status(404).json({ error: 'Art not found' });
        } else {
            console.error('Error loading art:', error);
            res.status(500).json({ error: 'Failed to load art' });
        }
    }
});

// List all art
router.get('/list', async (req, res) => {
    try {
        await ensureDataDir();
        
        const files = await fs.readdir(DATA_DIR);
        const jsonFiles = files.filter(file => file.endsWith('.json'));
        
        const artList = [];
        
        for (const file of jsonFiles) {
            try {
                const filePath = path.join(DATA_DIR, file);
                const fileContent = await fs.readFile(filePath, 'utf8');
                const artData = JSON.parse(fileContent);
                artList.push({
                    id: artData.id,
                    name: artData.name,
                    width: artData.width,
                    height: artData.height,
                    timestamp: artData.timestamp
                });
            } catch (error) {
                console.error(`Error reading file ${file}:`, error);
            }
        }
        
        // Sort by timestamp, newest first
        artList.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        res.json(artList);
    } catch (error) {
        console.error('Error listing art:', error);
        res.status(500).json({ error: 'Failed to list art' });
    }
});

module.exports = router;

