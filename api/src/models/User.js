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

const attributes = {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  email_verified_at: { type: DataTypes.DATE, allowNull: true },
  password: { type: DataTypes.STRING },
  remember_token: { type: DataTypes.STRING(100), allowNull: true },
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
    attributes: { exclude: ['password', 'remember_token'] },
  },
  scopes: {
    withPassword: { attributes: { include: ['password'] } },
  },
});
