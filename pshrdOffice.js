const express = require('express');
const router = express.Router();
const path = require('path');

// Route for pshrd page
router.get('/pshrdOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'pshrdOffice.html'));
});

// Add more pshrd-related routes here if needed

module.exports = router;