const express = require('express');
const router = express.Router();
const path = require('path');

// Route for environment page
router.get('/atenoOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'atenoOffice.html'));
});

// Add more environment-related routes here if needed

module.exports = router;