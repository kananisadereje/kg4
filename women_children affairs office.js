const express = require('express');
const router = express.Router();
const path = require('path');

// Route for women page
router.get('/women_childrenaffairsoffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'women_childrenaffairsoffice.html'));
});

// Add more women-related routes here if needed

module.exports = router;