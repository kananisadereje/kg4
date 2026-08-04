const express = require('express');
const router = express.Router();
const path = require('path');

// Route for admin page
router.get('/administrationoffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'administrationoffice.html'));
});

// Add more admin-related routes here if needed

module.exports = router;