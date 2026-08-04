const express = require('express');
const router = express.Router();
const path = require('path');

// Route for agri page
router.get('/agricultureOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'agricultureOffice.html'));
});

// Add more agri-related routes here if needed

module.exports = router;