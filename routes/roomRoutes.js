// routes/roomRoutes.js
const express = require('express');
const router = express.Router();

const {
  getAllRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
} = require('../controllers/roomController');

const { requireAuth, authorizeAdmin } = require('../middleware/auth');

// عرض كل القاعات (يتطلب لوجين على الأقل)
router.get('/', requireAuth, getAllRooms);

// عرض قاعة واحدة
router.get('/:id', requireAuth, getRoomById);

// إنشاء/تعديل/حذف (أدمن فقط)
router.post('/', requireAuth, authorizeAdmin, createRoom);
router.put('/:id', requireAuth, authorizeAdmin, updateRoom);
router.delete('/:id', requireAuth, authorizeAdmin, deleteRoom);

module.exports = router;
