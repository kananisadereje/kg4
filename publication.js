const express = require('express');
const router = express.Router();
const path = require('path');

// Route for publication page
router.get('/publication', (req, res) => {
    res.sendFile(path.join(__dirname, 'publication.html'));
});

// Add more publication-related routes here if needed

module.exports = router;