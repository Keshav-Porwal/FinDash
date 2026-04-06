const express = require('express');
const {
  createRecord,
  getRecords,
  updateRecord,
  deleteRecord,
} = require('../controllers/recordController');
const { verifyToken, checkRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, checkRole(['Viewer', 'Analyst', 'Admin']), getRecords);
router.post('/', verifyToken, checkRole(['Admin']), createRecord);
router.put('/:id', verifyToken, checkRole(['Admin']), updateRecord);
router.delete('/:id', verifyToken, checkRole(['Admin']), deleteRecord);

module.exports = router;
