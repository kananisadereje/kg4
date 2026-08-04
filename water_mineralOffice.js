const express = require('express');
const router = express.Router();
const path = require('path');

// Route for mineral page
router.get('/water_mineralOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'water_mineralOffice.html'));
});

// Add more mineral-related routes here if needed

module.exports = router;