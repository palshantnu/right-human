/**
 * Laravel Sanctum's `personal_access_tokens` table (read + delete only).
 * `expires_at` exists only on Sanctum >= 3.3, so it is not mapped here; the Sanctum
 * service reads it with a raw query when the column is present.
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class PersonalAccessToken extends Model {}

PersonalAccessToken.init(
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    tokenable_type: { type: DataTypes.STRING },
    tokenable_id: { type: DataTypes.BIGINT.UNSIGNED },
    name: { type: DataTypes.STRING },
    token: { type: DataTypes.STRING(64) },
    abilities: { type: DataTypes.TEXT, allowNull: true },
    last_used_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    sequelize,
    modelName: 'PersonalAccessToken',
    tableName: 'personal_access_tokens',
  },
);
