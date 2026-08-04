const express = require('express');
const router = express.Router();
const path = require('path');

// Route for busa page
router.get('/BusagonofaOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'BusagonofaOffice.html'));
});

// Add more busa-related routes here if needed

module.exports = router;