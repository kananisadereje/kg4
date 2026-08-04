const express = require('express');
const router = express.Router();
const path = require('path');

// Route for feed page
router.get('/feed', (req, res) => {
    res.sendFile(path.join(__dirname, 'feed.html'));
});

// Add more feed-related routes here if needed

module.exports = router;