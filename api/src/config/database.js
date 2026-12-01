/**
 * Sequelize connection to the EXISTING Laravel MySQL database.
 *
 * IMPORTANT: never call sequelize.sync() / model.sync(). The schema is owned by the
 * legacy database (and later by explicit SQL migrations), not by this app.
 */
import { Sequelize } from 'sequelize';
import { config } from './env.js';
import { logger } from '../utils/logger.js';

export const sequelize = new Sequelize(config.db.name, config.db.user, config.db.pass, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  timezone: config.db.timezone,
  logging: config.db.logging ? (sql) => logger.debug(sql) : false,
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  dialectOptions: {
    charset: 'utf8mb4',
  },
  define: {
    // Laravel conventions
    underscored: true,
    freezeTableName: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  },
});

// Hard guard: make an accidental sync() impossible.
sequelize.sync = async () => {
  throw new Error('sequelize.sync() is disabled: this app must not create or alter tables.');
};

export async function connectDatabase() {
  await sequelize.authenticate();
  logger.info(`MySQL connected (${config.db.host}:${config.db.port}/${config.db.name})`);
  await checkUsersColumns();
}

/**
 * USERS_PHONE_COLUMN / USERS_ROLE_COLUMN must name real columns of `users`, otherwise every
 * /api/auth/* and /api/admin/* query fails with "Unknown column" (seen as a bare 500).
 * Logged loudly at startup so a wrong .env is obvious in `pm2 logs api`.
 */
async function checkUsersColumns() {
  try {
    const columns = await sequelize.getQueryInterface().describeTable('users');
    const wanted = { USERS_PHONE_COLUMN: config.users.phoneColumn, USERS_ROLE_COLUMN: config.users.roleColumn };
    for (const [envKey, column] of Object.entries(wanted)) {
      if (column && !(column in columns)) {
        logger.error(`${envKey}=${column} but users has no "${column}" column: admin login will fail. Fix api/.env (old Laravel DB uses phone / type).`);
      }
    }
  } catch (err) {
    logger.error(`Could not check users columns: ${err.message}`);
  }
}
