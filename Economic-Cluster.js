const express = require('express');
const router = express.Router();
const path = require('path');

// Route for economical page
router.get('/Economic-Cluster', (req, res) => {
    res.sendFile(path.join(__dirname, 'Economic-Cluster.html'));
});

// Add more economical-related routes here if needed

module.exports = router;