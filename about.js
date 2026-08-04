const express = require('express');
const router = express.Router();
const path = require('path');

// Route for about page
router.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'about.html'));
});

// Add more about-related routes here if needed

module.exports = router;