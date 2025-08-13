const express = require('express');
const router = express.Router();
const { createBooking, getAllBookings, getBookingById, updateBooking, deleteBooking } = require('../controllers/bookingController');

// إنشاء حجز جديد
router.post('/', createBooking);

// عرض جميع الحجوزات
router.get('/', getAllBookings);

// عرض حجز معين
router.get('/:id', getBookingById);

// تحديث حجز معين
router.put('/:id', updateBooking);

// حذف حجز معين
router.delete('/:id', deleteBooking);

module.exports = router;
