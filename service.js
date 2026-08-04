const express = require('express');
const router = express.Router();
const path = require('path');

// Route for service page
router.get('/service', (req, res) => {
    res.sendFile(path.join(__dirname, 'service.html'));
});

// Add more service-related routes here if needed

module.exports = router;