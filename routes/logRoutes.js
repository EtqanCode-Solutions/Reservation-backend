const express = require('express');
const router = express.Router();

const { listLogs } = require('../controllers/logController');
const { requireAuth, authorizeAdmin } = require('../middleware/auth');

// سجلات النظام — أدمن فقط
router.use(requireAuth, authorizeAdmin);
router.get('/', listLogs);

module.exports = router;
