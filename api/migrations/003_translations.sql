-- Languages (Dec 2026). Additive only.
-- Cache of machine translations (Google Cloud Translation) so each text is translated and paid for once.
CREATE TABLE IF NOT EXISTS `translations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `lang` varchar(8) NOT NULL COMMENT 'hi, bn, mr, te, ta, gu, kn, ur, ml',
  `src_hash` char(40) NOT NULL COMMENT 'sha1 of the English text',
  `src` mediumtext NOT NULL,
  `text` mediumtext NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `translations_lang_hash_unique` (`lang`, `src_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
