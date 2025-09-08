// controllers/bookingController.js
const Booking = require("../models/Booking");
const Room = require("../models/Room");
const Customer = require("../models/Customer");
const Employee = require("../models/Employee");
const { logEvent } = require("../helpers/logger");
const { Op } = require("sequelize");

// === Helpers ===
const timeToMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const overlaps = (aS, aE, bS, bE) => {
  const A1 = timeToMinutes(aS),
    A2 = timeToMinutes(aE);
  const B1 = timeToMinutes(bS),
    B2 = timeToMinutes(bE);
  return !(A2 <= B1 || A1 >= B2);
};

// Slots كل 30 دقيقة (08:00 → 16:30) لاقتراح بدائل
const SLOT_START = "08:00",
  SLOT_END = "16:30";
const allSlots = (() => {
  const out = [];
  let m = timeToMinutes(SLOT_START),
    end = timeToMinutes(SLOT_END);
  while (m <= end) {
    const h = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    out.push(`${h}:${mm}`);
    m += 30;
  }
  return out;
})();

// ماب للواجهة (نصدر حقول teacher/teacherPhone عشان UI الحالي)
const mapToFrontendRow = (b) => ({
  id: b.id,
  date: b.date, // YYYY-MM-DD
  time: `${b.startTime} - ${b.endTime}`, // HH:mm - HH:mm
  room: b.Room?.name || "",
  teacher: b.Customer?.name || "", // UI بيعرض "teacher" لكن من Customer
  teacherPhone: b.Customer?.phone || "",
  status: b.status,
  teacherId: b.customerId, // (teacherId = customerId) توافق مع UI
  createdById: b.employeeId,
  createdByName: b.createdBy?.name || null, // alias ثابت
});

// === GET /api/bookings ===
exports.getAllBookings = async (req, res) => {
  try {
    const where = {};
    if (req.query.date) where.date = req.query.date;
    if (
      req.query.status &&
      ["confirmed", "cancelled"].includes(req.query.status)
    ) {
      where.status = req.query.status;
    }
    if (req.query.roomId) where.roomId = req.query.roomId;

    const rows = await Booking.findAll({
      where,
      include: [
        { model: Room },
        { model: Customer },
        { model: Employee, as: "createdBy", attributes: ["id", "name"] },
      ],
      order: [
        ["date", "ASC"],
        ["startTime", "ASC"],
      ],
    });

    res.json(rows.map(mapToFrontendRow));
  } catch (e) {
    res
      .status(500)
      .json({ message: "Error fetching bookings", error: e.message });
  }
};

// === GET /api/bookings/:id ===
exports.getBookingById = async (req, res) => {
  try {
    const b = await Booking.findByPk(req.params.id, {
      include: [
        { model: Room },
        { model: Customer },
        { model: Employee, as: "createdBy", attributes: ["id", "name"] },
      ],
    });
    if (!b) return res.status(404).json({ message: "Booking not found" });
    res.json(mapToFrontendRow(b));
  } catch (e) {
    res
      .status(500)
      .json({ message: "Error fetching booking", error: e.message });
  }
};

// === POST /api/bookings/check ===  فحص تعارض + اقتراحات
exports.checkConflicts = async (req, res) => {
  try {
    const { date, startTime, endTime, roomId } = req.body;
    if (!date || !startTime || !endTime)
      return res
        .status(400)
        .json({ message: "date/startTime/endTime required" });

    const where = { date };
    if (roomId) where.roomId = roomId;
    where.status = { [Op.ne]: "cancelled" }; // استبعاد الملغى

    const sameDay = await Booking.findAll({ where });

    const conflicts = sameDay.filter((b) =>
      overlaps(startTime, endTime, b.startTime, b.endTime)
    );

    // اقتراحات
    const duration = timeToMinutes(endTime) - timeToMinutes(startTime);
    const rooms = await Room.findAll();
    const suggestions = [];

    for (const s of allSlots) {
      const sM = timeToMinutes(s),
        eM = sM + duration;
      const e = allSlots.find((t) => timeToMinutes(t) >= eM);
      if (!e) continue;

      const availableRooms = [];
      for (const r of rooms) {
        const dayRoom = sameDay.filter((b) => b.roomId === r.id);
        const blocked = dayRoom.some((b) =>
          overlaps(s, e, b.startTime, b.endTime)
        );
        if (!blocked) availableRooms.push(r.name);
      }
      if (availableRooms.length)
        suggestions.push({ startTime: s, endTime: e, availableRooms });
      if (suggestions.length >= 3) break;
    }

    res.json({
      hasConflict: conflicts.length > 0,
      conflicts: conflicts.map((b) => ({
        id: b.id,
        roomId: b.roomId,
        startTime: b.startTime,
        endTime: b.endTime,
      })),
      suggestions,
    });
  } catch (e) {
    res
      .status(500)
      .json({ message: "Error checking conflicts", error: e.message });
  }
};

// === POST /api/bookings ===  إنشاء (يدعم تكرار weeks)
exports.createBooking = async (req, res) => {
  try {
    const {
      date,
      startTime,
      endTime,
      roomId,
      totalPrice,
      weeks = 1,
    } = req.body;
    const customerId = req.body.customerId ?? req.body.teacherId;

    if (!date || !startTime || !endTime || !roomId || !customerId) {
      return res
        .status(400)
        .json({ message: "date/startTime/endTime/roomId/customerId required" });
    }

    const employeeId = req.user?.id ?? req.body.employeeId ?? null;

    const room = await Room.findByPk(roomId);
    if (!room) return res.status(404).json({ message: "Room not found" });

    const customer = await Customer.findByPk(customerId);
    if (!customer)
      return res.status(404).json({ message: "Customer not found" });

    const occurrences = Math.max(1, Number(weeks));
    const toISO = (d) => d.toISOString().split("T")[0];
    const addWeeks = (d, w) => {
      const x = new Date(d);
      x.setDate(x.getDate() + w * 7);
      return x;
    };

    // حاله الإنشاء: confirmed دائمًا (إلا لو صرّحت ملغي)
    const normalizedStatus =
      req.body.status === "cancelled" ? "cancelled" : "confirmed";

    const created = [];
    for (let i = 0; i < occurrences; i++) {
      const d = i === 0 ? new Date(date) : addWeeks(new Date(date), i);
      const dateStr = toISO(d);

      const sameDay = await Booking.findAll({
        where: { date: dateStr, roomId, status: { [Op.ne]: "cancelled" } },
      });
      const conflict = sameDay.some((b) =>
        overlaps(startTime, endTime, b.startTime, b.endTime)
      );
      if (conflict)
        return res
          .status(409)
          .json({ message: "Conflict detected", at: dateStr });

      const row = await Booking.create({
        date: dateStr,
        startTime,
        endTime,
        roomId,
        customerId,
        totalPrice,
        status: normalizedStatus,
        employeeId,
      });
      created.push(row);

      // ⬅️ لوج الإنشاء
      await logEvent(req, {
        action: "booking.create",
        entityType: "Booking",
        entityId: row.id,
        message: `حجز جديد للمعلم ${customer.name} في ${room.name} يوم ${dateStr} من ${startTime} إلى ${endTime}`,
        meta: {
          date: dateStr,
          startTime,
          endTime,
          roomId,
          customerId,
          status: normalizedStatus,
          employeeId,
        },
      });
    }

    const rows = await Booking.findAll({
      where: { id: created.map((x) => x.id) },
      include: [
        { model: Room },
        { model: Customer },
        { model: Employee, as: "createdBy", attributes: ["id", "name"] },
      ],
      order: [
        ["date", "ASC"],
        ["startTime", "ASC"],
      ],
    });

    res.status(201).json({
      message: "Booking(s) created",
      bookings: rows.map(mapToFrontendRow),
    });
  } catch (e) {
    res
      .status(500)
      .json({ message: "Error creating booking", error: e.message });
  }
};

// === PUT /api/bookings/:id ===
exports.updateBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const b = await Booking.findByPk(id);
    if (!b) return res.status(404).json({ message: "Booking not found" });

    const date = req.body.date ?? b.date;
    const startTime = req.body.startTime ?? b.startTime;
    const endTime = req.body.endTime ?? b.endTime;
    const roomId = req.body.roomId ?? b.roomId;
    const customerId =
      req.body.customerId ?? req.body.teacherId ?? b.customerId;
    const totalPrice = req.body.totalPrice ?? b.totalPrice;

    // الحالة: confirmed أو cancelled فقط
    const status =
      req.body.status === "cancelled"
        ? "cancelled"
        : req.body.status === "confirmed"
        ? "confirmed"
        : b.status;

    const sameDay = await Booking.findAll({
      where: { date, roomId, status: { [Op.ne]: "cancelled" } },
    });
    const conflict = sameDay.some(
      (x) =>
        x.id !== b.id && overlaps(startTime, endTime, x.startTime, x.endTime)
    );
    if (conflict) return res.status(409).json({ message: "Conflict detected" });

    // ⬅️ لقطة قبل التعديل للّوج
    const beforeSnapshot = {
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      roomId: b.roomId,
      customerId: b.customerId,
      status: b.status,
      totalPrice: b.totalPrice,
    };

    await b.update({
      date,
      startTime,
      endTime,
      roomId,
      customerId,
      totalPrice,
      status,
    });

    // ⬅️ لوج التعديل
    await logEvent(req, {
      action: "booking.update",
      entityType: "Booking",
      entityId: b.id,
      message: `تعديل حجز #${b.id}`,
      meta: {
        before: beforeSnapshot,
        after: {
          date,
          startTime,
          endTime,
          roomId,
          customerId,
          status,
          totalPrice,
        },
      },
    });

    const withRefs = await Booking.findByPk(b.id, {
      include: [
        { model: Room },
        { model: Customer },
        { model: Employee, as: "createdBy", attributes: ["id", "name"] },
      ],
    });

    res.json({
      message: "Booking updated",
      booking: mapToFrontendRow(withRefs),
    });
  } catch (e) {
    res
      .status(500)
      .json({ message: "Error updating booking", error: e.message });
  }
};

exports.getAvailability = async (req, res) => {
  try {
    const { date, startTime, endTime } = req.body;
    const rooms = await Room.findAll({ order: [["name", "ASC"]] });

    if (!date || !startTime || !endTime) {
      return res.json(
        rooms.map((r) => ({
          roomId: r.id,
          room: r.name,
          status: "available",
          label: "—",
          conflictTimes: [],
        }))
      );
    }

    const dayRows = await Booking.findAll({
      where: { date, status: { [Op.ne]: "cancelled" } },
    });
    const out = rooms.map((r) => {
      const sameRoom = dayRows.filter((b) => b.roomId === r.id);
      const conflictTimes = [];
      let hasConflict = false;
      for (const c of sameRoom) {
        if (overlaps(startTime, endTime, c.startTime, c.endTime)) {
          hasConflict = true;
          conflictTimes.push(`${c.startTime}-${c.endTime}`);
        }
      }
      if (hasConflict)
        return {
          roomId: r.id,
          room: r.name,
          status: "occupied",
          label: "محجوزة",
          conflictTimes,
        };
      if (sameRoom.length)
        return {
          roomId: r.id,
          room: r.name,
          status: "partial",
          label: "متاحة جزئياً",
          conflictTimes: sameRoom.map((c) => `${c.startTime}-${c.endTime}`),
        };
      return {
        roomId: r.id,
        room: r.name,
        status: "available",
        label: "متاحة",
        conflictTimes: [],
      };
    });

    res.json(out);
  } catch (e) {
    res
      .status(500)
      .json({ message: "Error fetching availability", error: e.message });
  }
};

// === DELETE /api/bookings/:id change status to cancelled dont delete it  ===
exports.deleteBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const b = await Booking.findByPk(id);
    if (!b) return res.status(404).json({ message: "Booking not found" });

    // تغيير الحالة إلى cancelled بدلاً من الحذف
    await b.update({ status: "cancelled" });

    // ⬅️ لوج الإلغاء
    const withRefs = await Booking.findByPk(b.id, {
      include: [{ model: Room }, { model: Customer }],
    });
    await logEvent(req, {
      action: "booking.cancel",
      entityType: "Booking",
      entityId: b.id,
      message: `إلغاء حجز #${b.id} للمعلم ${
        withRefs?.Customer?.name || ""
      } في ${withRefs?.Room?.name || ""} (${withRefs?.date} ${
        withRefs?.startTime
      }-${withRefs?.endTime})`,
      meta: {
        date: withRefs?.date,
        startTime: withRefs?.startTime,
        endTime: withRefs?.endTime,
        roomId: withRefs?.roomId,
        customerId: withRefs?.customerId,
      },
    });

    res.json({ message: "Booking cancelled", bookingId: b.id });
  } catch (e) {
    res
      .status(500)
      .json({ message: "Error cancelling booking", error: e.message });
  }
};
