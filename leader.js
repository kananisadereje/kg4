const express = require('express');
const router = express.Router();
const path = require('path');

// Route for leader page
router.get('/leader', (req, res) => {
    res.sendFile(path.join(__dirname, 'leader.html'));
});

// Add more leader-related routes here if needed

module.exports = router;