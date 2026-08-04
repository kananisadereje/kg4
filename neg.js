const express = require('express');
const router = express.Router();
const path = require('path');

// Route for neg page
router.get('/neg', (req, res) => {
    res.sendFile(path.join(__dirname, 'neg.html'));
});

// Add more neg-related routes here if needed

module.exports = router;