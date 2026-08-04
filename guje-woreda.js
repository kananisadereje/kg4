const express = require('express');
const router = express.Router();
const path = require('path');

// Route for guje page
router.get('/guje-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, 'guje-woreda.html'));
});

// Add more guje-related routes here if needed

module.exports = router;