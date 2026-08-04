const express = require('express');
const router = express.Router();
const path = require('path');

// Route for egdu page
router.get('/egdu-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, 'egdu-woreda.html'));
});

// Add more egdu-related routes here if needed

module.exports = router;