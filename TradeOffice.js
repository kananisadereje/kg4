const express = require('express');
const router = express.Router();
const path = require('path');

// Route for trade office page
router.get('/TradeOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'TradeOffice.html'));
});

// Add more trade-related routes here if needed

module.exports = router;