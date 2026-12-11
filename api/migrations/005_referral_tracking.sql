-- Referral tracking (Dec 2026). Additive only (new tables + new columns on our own referral_users table).
--  referral_visits   : every partner-link open by an anonymous visitor (web browser or app install), before login
--  referral_settings : program settings set by the admin (attribution window)
CREATE TABLE IF NOT EXISTS `referral_visits` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `visitor_id` varchar(64) NOT NULL COMMENT 'random id kept by the browser / app install',
  `partner_id` bigint unsigned NOT NULL,
  `source` varchar(16) NOT NULL DEFAULT 'web' COMMENT 'web | app | install | manual',
  `hits` int unsigned NOT NULL DEFAULT 1 COMMENT 'link opens (clicks) by this visitor for this partner',
  `ip_hash` char(64) DEFAULT NULL COMMENT 'sha256 of IP (no raw IP stored)',
  `user_agent` varchar(255) DEFAULT NULL,
  `user_id` bigint unsigned DEFAULT NULL COMMENT 'set when the visitor logs in',
  `first_seen` timestamp NULL DEFAULT NULL,
  `last_seen` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `referral_visits_visitor_partner_unique` (`visitor_id`, `partner_id`),
  KEY `referral_visits_partner_index` (`partner_id`, `first_seen`),
  KEY `referral_visits_user_index` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referral_settings` (
  `name` varchar(64) NOT NULL,
  `value` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO `referral_settings` (`name`, `value`) VALUES ('attribution_days', '30');

ALTER TABLE `referral_users`
  ADD COLUMN `via` varchar(16) DEFAULT NULL COMMENT 'link | install | manual: how the partner was known' AFTER `source`,
  ADD COLUMN `visit_id` bigint unsigned DEFAULT NULL COMMENT 'first-touch referral_visits row' AFTER `via`,
  ADD COLUMN `last_partner_id` bigint unsigned DEFAULT NULL COMMENT 'last-touch partner before login (reports only)' AFTER `visit_id`;
