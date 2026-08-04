const express = require('express');
const router = express.Router();
const path = require('path');

// Route for history page
router.get('/history', (req, res) => {
    res.sendFile(path.join(__dirname, 'history.html'));
});

// Add more history-related routes here if needed

module.exports = router;