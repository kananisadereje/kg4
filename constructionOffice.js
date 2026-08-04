const express = require('express');
const router = express.Router();
const path = require('path');

// Route for construction page
router.get('/constructionOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'constructionOffice.html'));
});

// Add more construction-related routes here if needed

module.exports = router;