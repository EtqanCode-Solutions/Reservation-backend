// seed/adminSeed.js
const bcrypt = require('bcryptjs');
const Employee = require('../models/Employee');

async function seedAdmin() {
  const count = await Employee.count();
  if (count > 0) return;

  const name = process.env.ADMIN_NAME || 'admin';
  const phone = process.env.ADMIN_PHONE || '01000000000';
  const password = process.env.ADMIN_PASSWORD || '123456';

  const hash = await bcrypt.hash(password, 10);
  await Employee.create({
    name, phone, password: hash, role: 'admin', mustChangePassword: true
  });

  console.log('✅ Default admin created:', { phone, password, note: 'Change this password after first login!' });
}

module.exports = { seedAdmin };
