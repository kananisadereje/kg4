const express = require('express');
const router = express.Router();
const path = require('path');

// Route for land page
router.get('/landOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'landOffice.html'));
});

// Add more land-related routes here if needed

module.exports = router;