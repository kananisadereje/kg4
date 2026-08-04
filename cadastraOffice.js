const express = require('express');
const router = express.Router();
const path = require('path');

// Route for cadastral page
router.get('/cadastraOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'cadastraOffice.html'));
});

// Add more cadastral-related routes here if needed

module.exports = router;