const express = require('express');
const router = express.Router();
const path = require('path');

// Route for development page
router.get('/MBDM', (req, res) => {
    res.sendFile(path.join(__dirname, 'MBDM.html'));
});

// Add more development-related routes here if needed

module.exports = router;