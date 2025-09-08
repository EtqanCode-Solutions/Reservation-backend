// models/Booking.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Room = require('./Room');
const Customer = require('./Customer');
const Employee = require('./Employee');

const Booking = sequelize.define('Booking', {
  date:      { type: DataTypes.DATEONLY, allowNull: false }, // 'YYYY-MM-DD'
  startTime: { type: DataTypes.STRING,   allowNull: false }, // 'HH:mm'
  endTime:   { type: DataTypes.STRING,   allowNull: false }, // 'HH:mm'
  status:    { type: DataTypes.ENUM('confirmed','cancelled'), allowNull: false, defaultValue: 'confirmed' }, // ✅
  totalPrice:{ type: DataTypes.DECIMAL(10,2), allowNull: true },
}, { tableName: 'bookings' });

Booking.belongsTo(Room, { foreignKey: 'roomId' });
Booking.belongsTo(Customer, { foreignKey: 'customerId' });
Booking.belongsTo(Employee, { as: 'createdBy', foreignKey: 'employeeId' });

module.exports = Booking;
