const express = require('express');
const { getAllUsers, updateUserRole } = require('../controllers/authController');
const { verifyToken, checkRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, checkRole(['Admin']), getAllUsers);
router.put('/:id/role', verifyToken, checkRole(['Admin']), updateUserRole);

module.exports = router;
