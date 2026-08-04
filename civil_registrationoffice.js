const express = require('express');
const router = express.Router();
const path = require('path');

// Route for civil page
router.get('/civil_registrationoffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'civil_registrationoffice.html'));
});

// Add more civil-related routes here if needed

module.exports = router;