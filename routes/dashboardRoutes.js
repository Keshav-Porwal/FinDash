const express = require('express');
const { getSummary } = require('../controllers/dashboardController');
const { verifyToken, checkRole } = require('../middleware/auth');

const router = express.Router();

router.get('/summary', verifyToken, checkRole(['Analyst', 'Admin']), getSummary);

module.exports = router;
