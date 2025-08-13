const express = require('express');
const router = express.Router();
const { createCustomer, getAllCustomers, getCustomerById, updateCustomer, deleteCustomer } = require('../controllers/customerController');

// إنشاء عميل جديد
router.post('/', createCustomer);

// عرض جميع العملاء
router.get('/', getAllCustomers);

// عرض عميل معين
router.get('/:id', getCustomerById);

// تحديث عميل معين
router.put('/:id', updateCustomer);

// حذف عميل معين
router.delete('/:id', deleteCustomer);

module.exports = router;
