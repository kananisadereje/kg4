const express = require('express');
const router = express.Router();
const path = require('path');

// Route for finance page
router.get('/financeOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'financeOffice.html'));
});

// Add more finance-related routes here if needed

module.exports = router;