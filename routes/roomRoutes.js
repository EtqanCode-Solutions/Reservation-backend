const express = require('express');
const router = express.Router();
const { createRoom, getAllRooms, getRoomById, updateRoom, deleteRoom } = require('../controllers/roomController');

// إنشاء قاعة جديدة
router.post('/', createRoom);

// عرض جميع القاعات
router.get('/', getAllRooms);

// عرض قاعة معينة
router.get('/:id', getRoomById);

// تحديث قاعة معينة
router.put('/:id', updateRoom);

// حذف قاعة معينة
router.delete('/:id', deleteRoom);

module.exports = router;
