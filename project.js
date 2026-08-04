const express = require('express');
const router = express.Router();
const path = require('path');

// Route for project page
router.get('/project', (req, res) => {
    res.sendFile(path.join(__dirname, 'project.html'));
});

// Add more project-related routes here if needed

module.exports = router;