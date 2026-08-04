const express = require('express');
const router = express.Router();
const path = require('path');

// Route for privacy page
router.get('/privacy', (req, res) => {
    res.sendFile(path.join(__dirname, 'privacy.html'));
});

// Add more privacy-related routes here if needed

module.exports = router;