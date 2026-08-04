const express = require('express');
const router = express.Router();
const path = require('path');

// Route for house page
router.get('/house', (req, res) => {
    res.sendFile(path.join(__dirname, 'house.html'));
});

// Add more house-related routes here if needed

module.exports = router;