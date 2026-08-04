const express = require('express');
const router = express.Router();
const path = require('path');

// Route for transportation page
router.get('/TransportOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'TransportOffice.html'));
});

// Add more transportation-related routes here if needed

module.exports = router;