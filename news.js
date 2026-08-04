const express = require('express');
const router = express.Router();
const path = require('path');

// Route for news page
router.get('/news', (req, res) => {
    res.sendFile(path.join(__dirname, 'news.html'));
});

// Add more news-related routes here if needed

module.exports = router;