const express = require('express');
const router = express.Router();
const path = require('path');

// Route for culture page
router.get('/Culture-tourismOffice.', (req, res) => {
    res.sendFile(path.join(__dirname, 'Culture-tourismOffice.html'));
});

// Add more culture-related routes here if needed

module.exports = router;