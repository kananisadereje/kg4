const express = require('express');
const router = express.Router();
const path = require('path');

// Route for admin page
router.get('/Administration-Cluster', (req, res) => {
    res.sendFile(path.join(__dirname, 'Administration-Cluster.html'));
});

// Add more admin-related routes here if needed

module.exports = router;