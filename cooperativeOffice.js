const express = require('express');
const router = express.Router();
const path = require('path');

// Route for cooperative page
router.get('/cooperativeOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'CooperativeOffice.html'));
});

// Add more cooperative-related routes here if needed

module.exports = router;