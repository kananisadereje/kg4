const express = require('express');
const router = express.Router();
const path = require('path');

// Route for sport page
router.get('/sportsoffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'sportsoffice.html'));
});

// Add more sport-related routes here if needed

module.exports = router;