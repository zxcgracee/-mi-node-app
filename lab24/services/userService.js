const bcrypt = require('bcryptjs');
const User = require('../models/user');

class UserService {
  static async list(opts) { return User.findAll(opts); }
  static async getById(id) { return User.findById(id); }
  static async search(q) { return User.search(q); }
  static async stats() { return User.getStats(); }

  static async create(data) {
    console.log('[SERVICE] Проверка уникальности email:', data.email);
    const exists = await User.findByEmail(data.email);
    if (exists) {
      const err = new Error('Email already exists');
      err.status = 409;
      console.log('[SERVICE] Email уже существует');
      throw err;
    }
    const toSave = { ...data };
    if (data.password) toSave.password = await bcrypt.hash(data.password, 10);
    const user = await User.create(toSave);
    console.log('[SERVICE] Email отправлен:', user.email);
    return user;
  }

  static async update(id, data) { return User.update(id, data); }
  static async remove(id) { return User.delete(id); }
}

module.exports = UserService;
