const express = require('express');
const router = express.Router();
const path = require('path');

// Route for revenue page
router.get('/Revenueoffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'Revenueoffice.html'));
});

// Add more revenue-related routes here if needed

module.exports = router;