const express = require('express');
const router = express.Router();
const path = require('path');

// Route for militia page
router.get('/militiaOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'militiaOffice.html'));
});

// Add more militia-related routes here if needed

module.exports = router;