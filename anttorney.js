const express = require('express');
const router = express.Router();
const path = require('path');

// Route for anttorney page
router.get('/anttorney', (req, res) => {
    res.sendFile(path.join(__dirname, 'anttorney.html'));
});

// Add more anttorney-related routes here if needed

module.exports = router;