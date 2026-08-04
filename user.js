const express = require('express');
const router = express.Router();
const path = require('path');

// Route for user page
router.get('/user', (req, res) => {
    res.sendFile(path.join(__dirname, 'user.html'));
});

// Add more user-related routes here if needed

module.exports = router;