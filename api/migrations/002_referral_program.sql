-- Staff referral program (Dec 2026). Additive only.
--  referral_invites     : a link a staff member shares with a person who may become a partner
--  referral_partners    : the person's application (inquiry) and, once approved, their partner record + ref code
--  referral_users       : customers who joined through a partner's link (one partner per customer)
--  referral_commissions : one row per order of a referred customer; earned when the order is delivered/completed

CREATE TABLE IF NOT EXISTS `referral_invites` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(32) NOT NULL,
  `staff_id` bigint unsigned NOT NULL COMMENT 'admin user (type 1/4/5) who created the invite',
  `label` varchar(120) DEFAULT NULL COMMENT 'who it is for (staff note)',
  `status` tinyint NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `referral_invites_code_unique` (`code`),
  KEY `referral_invites_staff_index` (`staff_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referral_partners` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `invite_id` bigint unsigned DEFAULT NULL,
  `staff_id` bigint unsigned DEFAULT NULL COMMENT 'staff member the partner belongs to',
  `user_id` bigint unsigned DEFAULT NULL COMMENT 'customer account of the partner (linked by phone on approval)',
  `name` varchar(120) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `city` varchar(120) DEFAULT NULL,
  `state` varchar(120) DEFAULT NULL,
  `occupation` varchar(150) DEFAULT NULL,
  `message` varchar(1000) DEFAULT NULL,
  `status` tinyint NOT NULL DEFAULT 0 COMMENT '0 waiting, 1 approved (active), 2 rejected, 3 paused',
  `commission_percent` decimal(5,2) DEFAULT NULL,
  `ref_code` varchar(32) DEFAULT NULL,
  `admin_note` varchar(500) DEFAULT NULL,
  `approved_by` bigint unsigned DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `referral_partners_ref_code_unique` (`ref_code`),
  KEY `referral_partners_staff_index` (`staff_id`),
  KEY `referral_partners_user_index` (`user_id`),
  KEY `referral_partners_phone_index` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referral_users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `partner_id` bigint unsigned NOT NULL,
  `source` varchar(10) DEFAULT NULL COMMENT 'web | app',
  `joined_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `referral_users_user_unique` (`user_id`),
  KEY `referral_users_partner_index` (`partner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referral_commissions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `partner_id` bigint unsigned NOT NULL,
  `order_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL COMMENT 'referred customer who placed the order',
  `order_number` varchar(50) DEFAULT NULL,
  `order_amount` decimal(12,2) NOT NULL DEFAULT 0,
  `percent` decimal(5,2) NOT NULL DEFAULT 0,
  `amount` decimal(12,2) NOT NULL DEFAULT 0,
  `status` tinyint NOT NULL DEFAULT 0 COMMENT '0 pending (order not delivered yet), 1 earned, 2 cancelled, 3 paid',
  `paid_at` timestamp NULL DEFAULT NULL,
  `paid_by` bigint unsigned DEFAULT NULL,
  `payout_note` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `referral_commissions_order_unique` (`order_id`),
  KEY `referral_commissions_partner_status_index` (`partner_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
