const express = require('express');
const router = express.Router();
const path = require('path');

// Route for health page
router.get('/HealthOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'HealthOffice.html'));
});

// Add more health-related routes here if needed

module.exports = router;