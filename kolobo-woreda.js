const express = require('express');
const router = express.Router();
const path = require('path');

// Route for kolobo page
router.get('/kolobo-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, 'kolobo-woreda.html'));
});

// Add more kolobo-related routes here if needed

module.exports = router;