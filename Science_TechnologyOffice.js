const express = require('express');
const router = express.Router();
const path = require('path');

// Route for technology page
router.get('/Science_TechnologyOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'Science_TechnologyOffice.html'));
});

// Add more technology-related routes here if needed

module.exports = router;