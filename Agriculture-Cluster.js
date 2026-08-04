const express = require('express');
const router = express.Router();
const path = require('path');

// Route for agricultural page
router.get('/Agriculture-Cluster', (req, res) => {
    res.sendFile(path.join(__dirname, 'Agriculture-Cluster.html'));
});

// Add more agricultural-related routes here if needed

module.exports = router;