const express = require('express');
const router = express.Router();
const path = require('path');

// Route for admis page
router.get('/admis', (req, res) => {
    res.sendFile(path.join(__dirname, 'admis.html'));
});

// Add more admis-related routes here if needed

module.exports = router;