const express = require('express');
const router = express.Router();
const path = require('path');

// Route for social page
router.get('/socialOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'socialOffice.html'));
});

// Add more social-related routes here if needed

module.exports = router;