// controllers/logController.js
const { Op } = require('sequelize');
const Log = require('../models/Log');
const Employee = require('../models/Employee');

exports.listLogs = async (req, res) => {
  try {
    const {
      page = 1,
      pageSize = 20,
      q = '',
      userId,
      action,
      entityType,
      dateFrom,
      dateTo,
    } = req.query;

    const where = {};

    if (q) {
      const like = `%${q}%`;
      where[Op.or] = [
        { message: { [Op.like]: like } },
        { action:  { [Op.like]: like } },
        { entityType: { [Op.like]: like } },
      ];
    }

    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt[Op.gte] = new Date(`${dateFrom}T00:00:00Z`);
      if (dateTo)   where.createdAt[Op.lte] = new Date(`${dateTo}T23:59:59Z`);
    }

    const limit = Math.min(Math.max(parseInt(pageSize), 1), 200);
    const offset = (Math.max(parseInt(page), 1) - 1) * limit;

    const { rows, count } = await Log.findAndCountAll({
      where,
      include: [{ model: Employee, as: 'user', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    res.json({
      rows: rows.map(r => ({
        id: r.id,
        createdAt: r.createdAt,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        message: r.message,
        meta: r.meta,
        userId: r.userId,
        userName: r.user?.name || null,
        ip: r.ip,
        userAgent: r.userAgent,
      })),
      count,
      page: Math.max(parseInt(page), 1),
      pageSize: limit,
      totalPages: Math.ceil(count / limit),
    });
  } catch (e) {
    res.status(500).json({ message: 'Error fetching logs', error: e.message });
  }
};
