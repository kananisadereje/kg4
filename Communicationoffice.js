const express = require('express');
const router = express.Router();
const path = require('path');

// Route for communication page
router.get('/Communicationoffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'Communicationoffice.html'));
});

// Add more communication-related routes here if needed

module.exports = router;