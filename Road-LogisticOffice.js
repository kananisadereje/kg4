const express = require('express');
const router = express.Router();
const path = require('path');

// Route for road page
router.get('/Road-LogisticOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'Road-LogisticOffice.html'));
});

// Add more road-related routes here if needed

module.exports = router;