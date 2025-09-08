const Employee = require("../models/Employee");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");

// تسجيل الدخول
const login = async (req, res) => {
  const { phone, name, password } = req.body;
  try {
    const identifier = (phone || name || "").trim();
    if (!identifier || !password) {
      return res
        .status(400)
        .json({ message: "برجاء إدخال اسم/رقم وكلمة مرور" });
    }

    const employee = await Employee.findOne({
      where: {
        [Op.or]: [{ phone: identifier }, { name: identifier }],
      },
    });

    if (!employee) return res.status(400).json({ message: "الموظف غير موجود" });

    const ok = employee.validatePassword
      ? await employee.validatePassword(password)
      : await bcrypt.compare(password, employee.password);

    if (!ok) return res.status(400).json({ message: "كلمة المرور غير صحيحة" });

    const token = jwt.sign(
      { id: employee.id, name: employee.name, role: employee.role },
      process.env.JWT_SECRET || "your_secret_key",
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: employee.id,
        name: employee.name,
        role: employee.role,
        mustChangePassword: !!employee.mustChangePassword,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error logging in", error: error.message });
  }
};

// إنشاء مستخدم جديد
const register = async (req, res) => {
  const { name, phone, password, role } = req.body;
  try {
    const exists = await Employee.findOne({ where: { phone } });
    if (exists)
      return res
        .status(400)
        .json({ message: "Employee with this phone number already exists" });

    // ميفضلش نعمل hash هنا لو عندك hook في الـ Model
    const employee = await Employee.create({
      name,
      phone,
      password,
      role: ["admin", "user"].includes(role) ? role : "user",
    });

    res
      .status(201)
      .json({ message: "Employee created successfully", employee });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error creating employee", error: error.message });
  }
};

// قراءة/بحث كل الـ users/admins
const getAllUsersAndAdmins = async (req, res) => {
  try {
    const q = (req.query.q || "").toString().trim();
    const where = { role: { [Op.in]: ["user", "admin"] } };
    if (q) {
      const like = `%${q}%`;
      where[Op.or] = [
        { name: { [Op.like]: like } },
        { phone: { [Op.like]: like } },
        { role: { [Op.like]: like } },
      ];
    }
    const list = await Employee.findAll({
      where,
      attributes: ["id", "name", "phone", "role", "createdAt"],
      order: [["createdAt", "DESC"]],
    });
    res.json(list);
  } catch (error) {
    res
      .status(500)
      .json({
        message: "Error fetching users and admins",
        error: error.message,
      });
  }
};

// تعديل مستخدم
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, role, password } = req.body;

    const user = await Employee.findByPk(id);
    if (!user) return res.status(404).json({ message: "Employee not found" });

    if (phone && phone !== user.phone) {
      const exists = await Employee.findOne({ where: { phone } });
      if (exists)
        return res
          .status(400)
          .json({ message: "Phone number is already in use" });
    }

    if (role && !["admin", "user"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    // تحديث الحقول
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (role !== undefined) user.role = role;

    if (password && password.length >= 6) {
      if (typeof user.setPassword === "function") {
        await user.setPassword(password); // لو عندك method
      } else {
        user.password = await bcrypt.hash(password, 10);
      }
    }

    await user.save();
    res.json({ message: "Employee updated", employee: user });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error updating employee", error: error.message });
  }
};

// حذف مستخدم
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user?.id && Number(id) === Number(req.user.id)) {
      return res.status(400).json({ message: "لا يمكنك حذف نفسك" });
    }
    const user = await Employee.findByPk(id);
    if (!user) return res.status(404).json({ message: "Employee not found" });

    await user.destroy();
    res.json({ message: "Employee deleted" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error deleting employee", error: error.message });
  }
};

const changeOwnPassword = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { newPassword } = req.body;
    if (!userId) return res.status(401).json({ message: "غير مصرح" });
    if (!newPassword || newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "كلمة المرور يجب ألا تقل عن 6 أحرف" });
    }
    const user = await Employee.findByPk(userId);
    if (!user) return res.status(404).json({ message: "المستخدم غير موجود" });

    if (typeof user.setPassword === "function") {
      await user.setPassword(newPassword);
    } else {
      user.password = await bcrypt.hash(newPassword, 10);
    }
    user.mustChangePassword = false;
    await user.save();

    return res.json({ message: "تم تغيير كلمة المرور بنجاح" });
  } catch (e) {
    return res
      .status(500)
      .json({ message: "Error changing password", error: e.message });
  }
};

module.exports = {
  login,
  register,
  getAllUsersAndAdmins,
  updateUser,
  deleteUser,
  changeOwnPassword,
};
