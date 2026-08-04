const express = require('express');
const router = express.Router();
const path = require('path');

// Route for security page
router.get('/security', (req, res) => {
    res.sendFile(path.join(__dirname, 'security.html'));
});

// Add more security-related routes here if needed

module.exports = router;