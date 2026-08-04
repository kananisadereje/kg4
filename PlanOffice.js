const express = require('express');
const router = express.Router();
const path = require('path');

// Route for planning page
router.get('/PlanOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'PlanOffice.html'));
});

// Add more planning-related routes here if needed

module.exports = router;