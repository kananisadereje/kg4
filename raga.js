const express = require('express');
const router = express.Router();
const path = require('path');

// Route for raga page
router.get('/raga', (req, res) => {
    res.sendFile(path.join(__dirname, 'raga.html'));
});

// Add more raga-related routes here if needed

module.exports = router;