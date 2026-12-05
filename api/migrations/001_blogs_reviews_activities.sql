-- Right Human: new tables for the blog, product ratings & reviews and the admin activity feed.
-- Additive only: no existing table is changed, so the old Laravel site and the live app keep working.
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS `blogs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `excerpt` varchar(500) DEFAULT NULL,
  `content` longtext,
  `image` varchar(500) DEFAULT NULL COMMENT 'path under the API storage folder, e.g. blogs/x.jpg',
  `image_alt` varchar(255) DEFAULT NULL,
  `meta_title` varchar(255) DEFAULT NULL,
  `meta_description` varchar(500) DEFAULT NULL,
  `author_name` varchar(120) DEFAULT NULL,
  `status` tinyint NOT NULL DEFAULT 1 COMMENT '1 published, 0 draft',
  `published_at` datetime DEFAULT NULL,
  `created_by` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `blogs_slug_unique` (`slug`),
  KEY `blogs_status_published_index` (`status`, `published_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_reviews` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL COMMENT 'customer who wrote it; NULL when added by admin',
  `name` varchar(120) NOT NULL,
  `city` varchar(120) DEFAULT NULL,
  `rating` tinyint unsigned NOT NULL,
  `title` varchar(150) DEFAULT NULL,
  `review` text,
  `source` varchar(20) NOT NULL DEFAULT 'customer' COMMENT 'customer | admin',
  `status` tinyint NOT NULL DEFAULT 0 COMMENT '0 waiting for approval, 1 shown, 2 hidden',
  `reviewed_at` date DEFAULT NULL COMMENT 'date shown on the site',
  `created_by` bigint unsigned DEFAULT NULL COMMENT 'admin who added / approved it',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `product_reviews_product_status_index` (`product_id`, `status`),
  KEY `product_reviews_user_index` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_activities` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `type` varchar(40) NOT NULL COMMENT 'order, ticket, product, review, blog, staff, settings ...',
  `action` varchar(40) NOT NULL COMMENT 'created, updated, deleted, status ...',
  `title` varchar(255) NOT NULL,
  `link` varchar(255) DEFAULT NULL COMMENT 'admin panel path, e.g. /orders/12',
  `actor_id` bigint unsigned DEFAULT NULL,
  `actor_name` varchar(120) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `admin_activities_created_index` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
