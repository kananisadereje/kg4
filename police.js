const express = require('express');
const router = express.Router();
const path = require('path');

// Route for police page
router.get('/police', (req, res) => {
    res.sendFile(path.join(__dirname, 'police.html'));
});

// Add more police-related routes here if needed

module.exports = router;