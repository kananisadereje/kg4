const express = require('express');
const router = express.Router();
const path = require('path');

// Route for gudu page
router.get('/gudu-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, 'gudu-woreda.html'));
});

// Add more gudu-related routes here if needed

module.exports = router;