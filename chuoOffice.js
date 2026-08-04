const express = require('express');
const router = express.Router();
const path = require('path');

// Route for job page
router.get('/chuoOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'chuoOffice.html'));
});

// Add more job-related routes here if needed

module.exports = router;