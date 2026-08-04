const express = require('express');
const router = express.Router();
const path = require('path');

// Route for gallery page
router.get('/gallery', (req, res) => {
    res.sendFile(path.join(__dirname, 'gallery.htm'));
});

// Add more gallery-related routes here if needed

module.exports = router;