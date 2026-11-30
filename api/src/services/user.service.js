import { Op } from 'sequelize';
import { config } from '../config/env.js';
import { User } from '../models/index.js';

/** Admin user list with optional search on name / email / phone. */
export async function listUsers({ search, offset, limit }) {
  const where = {};
  if (search) {
    const like = { [Op.like]: `%${search.replace(/[\\%_]/g, '\\$&')}%` };
    const fields = ['name', 'email', config.users.phoneColumn].filter(Boolean);
    where[Op.or] = fields.map((field) => ({ [field]: like }));
  }

  const { rows, count } = await User.findAndCountAll({
    where,
    order: [['id', 'DESC']],
    offset,
    limit,
  });
  return { rows, total: count };
}
