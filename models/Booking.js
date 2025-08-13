// models/Booking.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Room = require('./Room');
const Customer = require('./Customer');
const Employee = require('./Employee');

const Booking = sequelize.define('Booking', {
  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  endDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'cancelled'),
    defaultValue: 'pending',
  },
  totalPrice: {
    type: DataTypes.DECIMAL(10, 2), // تكلفة الحجز
    allowNull: false,
  },
});

// Establishing Relationships
Booking.belongsTo(Room, { foreignKey: 'roomId' });
Booking.belongsTo(Customer, { foreignKey: 'customerId' });
Booking.belongsTo(Employee, { foreignKey: 'employeeId' });

module.exports = Booking;
