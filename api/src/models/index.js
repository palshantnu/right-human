import { sequelize } from '../config/database.js';
import { User } from './User.js';
import { PersonalAccessToken } from './PersonalAccessToken.js';

const models = { User, PersonalAccessToken };

// Associations
User.hasMany(PersonalAccessToken, {
  foreignKey: 'tokenable_id',
  constraints: false,
  as: 'tokens',
});

// Guard: models must never create or alter tables.
for (const model of Object.values(models)) {
  model.sync = async () => {
    throw new Error(`${model.name}.sync() is disabled: this app must not create or alter tables.`);
  };
}

export { sequelize, User, PersonalAccessToken };
export default models;
