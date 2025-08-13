const Room = require('../models/Room');

// إنشاء قاعة جديدة
const createRoom = async (req, res) => {
  const { name, description, price } = req.body;

  try {
    const newRoom = await Room.create({
      name,
      description,
      price,
    });

    res.status(201).json({ message: 'Room created successfully', room: newRoom });
  } catch (error) {
    res.status(500).json({ message: 'Error creating room', error });
  }
};

// عرض جميع القاعات
const getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.findAll();
    res.status(200).json(rooms);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching rooms', error });
  }
};

// عرض قاعة معينة
const getRoomById = async (req, res) => {
  const { id } = req.params;

  try {
    const room = await Room.findByPk(id);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.status(200).json(room);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching room', error });
  }
};

// تحديث قاعة معينة
const updateRoom = async (req, res) => {
  const { id } = req.params;
  const { name, description, price, isAvailable } = req.body;

  try {
    const room = await Room.findByPk(id);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    room.name = name || room.name;
    room.description = description || room.description;
    room.price = price || room.price;
    room.isAvailable = isAvailable !== undefined ? isAvailable : room.isAvailable;

    await room.save();

    res.status(200).json({ message: 'Room updated successfully', room });
  } catch (error) {
    res.status(500).json({ message: 'Error updating room', error });
  }
};

// حذف قاعة معينة
const deleteRoom = async (req, res) => {
  const { id } = req.params;

  try {
    const room = await Room.findByPk(id);

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    await room.destroy();

    res.status(200).json({ message: 'Room deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting room', error });
  }
};

module.exports = { createRoom, getAllRooms, getRoomById, updateRoom, deleteRoom };
