const express = require('express');
const router = express.Router();
const path = require('path');

// Route for education page
router.get('/EducationOffice', (req, res) => {
    res.sendFile(path.join(__dirname, 'EducationOffice.html'));
});

// Add more education-related routes here if needed

module.exports = router;