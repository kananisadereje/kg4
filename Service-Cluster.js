const express = require('express');
const router = express.Router();
const path = require('path');

// Route for service cluster page
router.get('/Service-Cluster', (req, res) => {
    res.sendFile(path.join(__dirname, 'Service-Cluster.html'));
});

// Add more service cluster-related routes here if needed

module.exports = router;