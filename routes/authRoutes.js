const express = require('express');
const router = express.Router();

const {
  login, register, getAllUsersAndAdmins, updateUser, deleteUser, changeOwnPassword
} = require('../controllers/authController');

const { requireAuth, authorizeAdmin } = require('../middleware/auth');

// تسجيل الدخول
router.post('/login', login);

// إنشاء مستخدم (أدمن فقط)
router.post('/register', requireAuth, authorizeAdmin, register);

// قراءة/بحث المستخدمين، وتعديل/حذف (أدمن فقط)
router.get('/users', requireAuth, authorizeAdmin, getAllUsersAndAdmins);
router.put('/users/:id', requireAuth, authorizeAdmin, updateUser);
router.delete('/users/:id', requireAuth, authorizeAdmin, deleteUser);
router.post('/change-password', requireAuth, changeOwnPassword);


module.exports = router;
  