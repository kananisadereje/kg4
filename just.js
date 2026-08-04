const express = require('express');
const router = express.Router();
const path = require('path');

// Route for just page
router.get('/just', (req, res) => {
    res.sendFile(path.join(__dirname, 'just.html'));
});

// Add more just-related routes here if needed

module.exports = router;