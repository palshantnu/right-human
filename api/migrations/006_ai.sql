-- AI assistant, phase 1 + 2 (Dec 2026). Additive only: new ai_* tables, nothing in the old tables changes.
--  ai_settings            : admin switches (kill switch, per-feature on/off, notice text)
--  ai_conversations       : one chat thread (guest by visitor_id, or a logged-in user)
--  ai_messages            : messages in a thread (phone numbers / emails masked before saving)
--  ai_usage               : one row per OpenAI call: tokens, estimated cost, latency, status
--  ai_feedback            : thumbs up / down on an answer
--  ai_knowledge_documents : Knowledge Center documents (only 'approved' ones are used by the AI)
--  ai_knowledge_chunks    : documents split into searchable pieces (FULLTEXT)
CREATE TABLE IF NOT EXISTS `ai_settings` (
  `name` varchar(64) NOT NULL,
  `value` text,
  `updated_by` bigint unsigned DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `ai_settings` (`name`, `value`) VALUES
  ('enabled', '1'),
  ('feature_consultant', '1'),
  ('feature_product_finder', '1'),
  ('feature_order', '1');

CREATE TABLE IF NOT EXISTS `ai_conversations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `public_id` char(32) NOT NULL COMMENT 'random id the client uses',
  `user_id` bigint unsigned DEFAULT NULL,
  `visitor_id` varchar(64) DEFAULT NULL,
  `feature` varchar(32) NOT NULL DEFAULT 'consultant' COMMENT 'consultant | product_finder | order',
  `channel` varchar(16) NOT NULL DEFAULT 'web' COMMENT 'web | app',
  `lang` varchar(8) DEFAULT NULL,
  `title` varchar(190) DEFAULT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'open' COMMENT 'open | handed_over | closed',
  `message_count` int unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `last_message_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ai_conversations_public_id_unique` (`public_id`),
  KEY `ai_conversations_user_id_index` (`user_id`),
  KEY `ai_conversations_visitor_id_index` (`visitor_id`),
  KEY `ai_conversations_last_message_at_index` (`last_message_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `conversation_id` bigint unsigned NOT NULL,
  `role` varchar(16) NOT NULL COMMENT 'user | assistant',
  `content` mediumtext,
  `cards` json DEFAULT NULL COMMENT 'product / order cards shown under an answer',
  `tools` varchar(255) DEFAULT NULL COMMENT 'tools the AI used for this answer',
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ai_messages_conversation_id_index` (`conversation_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_usage` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `conversation_id` bigint unsigned DEFAULT NULL,
  `message_id` bigint unsigned DEFAULT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `visitor_id` varchar(64) DEFAULT NULL,
  `feature` varchar(32) NOT NULL,
  `model` varchar(64) DEFAULT NULL,
  `input_tokens` int unsigned NOT NULL DEFAULT 0,
  `cached_tokens` int unsigned NOT NULL DEFAULT 0,
  `output_tokens` int unsigned NOT NULL DEFAULT 0,
  `reasoning_tokens` int unsigned NOT NULL DEFAULT 0,
  `cost_usd` decimal(12,6) NOT NULL DEFAULT 0,
  `latency_ms` int unsigned NOT NULL DEFAULT 0,
  `status` varchar(16) NOT NULL DEFAULT 'ok' COMMENT 'ok | error | limited | disabled',
  `error` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ai_usage_created_at_index` (`created_at`),
  KEY `ai_usage_user_id_index` (`user_id`),
  KEY `ai_usage_visitor_id_index` (`visitor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_feedback` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `message_id` bigint unsigned NOT NULL,
  `conversation_id` bigint unsigned NOT NULL,
  `rating` tinyint NOT NULL COMMENT '1 = helpful, -1 = not helpful',
  `comment` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ai_feedback_message_id_unique` (`message_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_knowledge_documents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `category` varchar(32) NOT NULL DEFAULT 'guide' COMMENT 'faq | policy | guide | business | product | other',
  `content` longtext NOT NULL,
  `source` varchar(32) NOT NULL DEFAULT 'manual' COMMENT 'manual | faq | policy',
  `source_ref` varchar(64) DEFAULT NULL COMMENT 'f_a_q_s.id / website_contents column it was copied from',
  `status` varchar(16) NOT NULL DEFAULT 'draft' COMMENT 'draft | approved | archived',
  `created_by` bigint unsigned DEFAULT NULL,
  `approved_by` bigint unsigned DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ai_knowledge_documents_status_index` (`status`),
  UNIQUE KEY `ai_knowledge_documents_source_unique` (`source`, `source_ref`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ai_knowledge_chunks` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `document_id` bigint unsigned NOT NULL,
  `chunk_index` int unsigned NOT NULL DEFAULT 0,
  `title` varchar(255) DEFAULT NULL,
  `content` text NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ai_knowledge_chunks_document_id_index` (`document_id`),
  FULLTEXT KEY `ai_knowledge_chunks_fulltext` (`title`, `content`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
