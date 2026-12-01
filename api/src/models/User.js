/**
 * Maps the EXISTING Laravel `users` table. Only columns listed here are selected.
 * Add columns as you need them; never rename them (the DB is shared with the legacy schema).
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { config } from '../config/env.js';
import { serializeDates } from '../utils/serializers.js';

// Laravel's $hidden
const HIDDEN = ['password', 'remember_token'];

export class User extends Model {
  isAdmin() {
    const role = this.get(config.users.roleColumn);
    return role !== undefined && role !== null && config.users.adminRoleValues.includes(String(role));
  }

  toJSON() {
    const values = serializeDates(super.toJSON());
    for (const key of HIDDEN) delete values[key];
    return values;
  }
}

// Only columns the legacy code proves exist on the real table (Phase 1/2 queries). Selecting a
// column the old DB lacks (e.g. Laravel's default remember_token / email_verified_at) makes every
// login and /api/auth/me fail with a 500.
const attributes = {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  password: { type: DataTypes.STRING },
  deleted_at: { type: DataTypes.DATE, allowNull: true },
};
if (config.users.phoneColumn) {
  attributes[config.users.phoneColumn] = { type: DataTypes.STRING, allowNull: true };
}
if (config.users.roleColumn) {
  attributes[config.users.roleColumn] = { type: DataTypes.STRING, allowNull: true };
}

User.init(attributes, {
  sequelize,
  modelName: 'User',
  tableName: 'users',
  defaultScope: {
    attributes: { exclude: ['password'] },
  },
  scopes: {
    withPassword: { attributes: { include: ['password'] } },
  },
});
