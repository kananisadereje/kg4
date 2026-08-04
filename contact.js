const express = require('express');
const router = express.Router();
const path = require('path');

// Route for contact page
router.get('/contact', (req, res) => {
    res.sendFile(path.join(__dirname, 'contact.html'));
});




module.exports = router;
