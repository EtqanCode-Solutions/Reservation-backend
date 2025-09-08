const express = require('express');
const router = express.Router();

const {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
  checkConflicts,
  getAvailability,
} = require('../controllers/bookingController');

// 👇 استخدم requireAuth و authorizeRoles
const { requireAuth, authorizeRoles } = require('../middleware/auth');

// حماية كل مسارات الحجوزات
router.use(requireAuth);

// مسارات خدمية
router.post('/check', checkConflicts);
router.post('/availability', getAvailability);

// قراءة
router.get('/', getAllBookings);
router.get('/:id', getBookingById);

// إنشاء/تعديل (admin & user)
router.post('/', authorizeRoles('admin', 'user'), createBooking);
router.put('/:id', authorizeRoles('admin', 'user'), updateBooking);

// حذف (admin فقط)
router.delete('/:id', authorizeRoles('admin'), deleteBooking);

module.exports = router;
