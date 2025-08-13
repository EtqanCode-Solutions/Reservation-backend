const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Customer = require('../models/Customer');
const Employee = require('../models/Employee');

// إنشاء حجز جديد
const createBooking = async (req, res) => {
  const { roomId, customerId, employeeId, startDate, endDate, totalPrice } = req.body;

  try {
    // تحقق من وجود القاعة
    const room = await Room.findByPk(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    // تحقق من وجود العميل
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    // تحقق من وجود الموظف
    const employee = await Employee.findByPk(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // إنشاء الحجز
    const newBooking = await Booking.create({
      roomId,
      customerId,
      employeeId,
      startDate,
      endDate,
      totalPrice,
      status: 'pending',
    });

    res.status(201).json({ message: 'Booking created successfully', booking: newBooking });
  } catch (error) {
    res.status(500).json({ message: 'Error creating booking', error });
  }
};

// عرض جميع الحجوزات
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      include: [Room, Customer, Employee],  // إظهار تفاصيل القاعة والعميل والموظف مع الحجز
    });
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings', error });
  }
};

// عرض حجز معين
const getBookingById = async (req, res) => {
  const { id } = req.params;

  try {
    const booking = await Booking.findByPk(id, {
      include: [Room, Customer, Employee],  // إظهار تفاصيل القاعة والعميل والموظف
    });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.status(200).json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching booking', error });
  }
};

// تحديث حجز معين
const updateBooking = async (req, res) => {
  const { id } = req.params;
  const { roomId, customerId, employeeId, startDate, endDate, totalPrice, status } = req.body;

  try {
    const booking = await Booking.findByPk(id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    booking.roomId = roomId || booking.roomId;
    booking.customerId = customerId || booking.customerId;
    booking.employeeId = employeeId || booking.employeeId;
    booking.startDate = startDate || booking.startDate;
    booking.endDate = endDate || booking.endDate;
    booking.totalPrice = totalPrice || booking.totalPrice;
    booking.status = status || booking.status;

    await booking.save();

    res.status(200).json({ message: 'Booking updated successfully', booking });
  } catch (error) {
    res.status(500).json({ message: 'Error updating booking', error });
  }
};

// حذف حجز معين
const deleteBooking = async (req, res) => {
  const { id } = req.params;

  try {
    const booking = await Booking.findByPk(id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    await booking.destroy();

    res.status(200).json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting booking', error });
  }
};

module.exports = { createBooking, getAllBookings, getBookingById, updateBooking, deleteBooking };
