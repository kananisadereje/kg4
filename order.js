const express = require('express');
const router = express.Router();
const path = require('path');

// Route for order page
router.get('/order', (req, res) => {
    res.sendFile(path.join(__dirname, 'order.html'));
});

// Add more order-related routes here if needed

module.exports = router;