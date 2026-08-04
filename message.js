const express = require('express');
const router = express.Router();
const path = require('path');

// Route for message page
router.get('/message', (req, res) => {
    res.sendFile(path.join(__dirname, 'message.html'));
});

// Add more message-related routes here if needed

module.exports = router;