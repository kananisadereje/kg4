const express = require('express');
const router = express.Router();
const path = require('path');

// Route for upload page
router.get('/upload', (req, res) => {
    res.sendFile(path.join(__dirname, 'upload.html'));
});

// Add more upload-related routes here if needed

module.exports = router;