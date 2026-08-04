const express = require('express');
const router = express.Router();
const path = require('path');

// Route for vision page
router.get('/vision', (req, res) => {
    res.sendFile(path.join(__dirname, 'vision.html'));
});

// Add more vision-related routes here if needed

module.exports = router;