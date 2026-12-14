-- App update popup (Dec 2026). Additive only: one new table, nothing in the old tables changes.
--  app_settings : admin → App Update (latest / minimum app versions, store links, old-app force switch).
--                 Empty or missing rows fall back to the APP_* values in api/.env.
CREATE TABLE IF NOT EXISTS `app_settings` (
  `name` varchar(64) NOT NULL,
  `value` text,
  `updated_by` bigint unsigned DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
