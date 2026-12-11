-- Referral invites are made for one chosen customer (Dec 2026). Additive: two new columns on our own
-- referral_invites table (created by 002); no old Laravel table is touched.
ALTER TABLE `referral_invites`
  ADD COLUMN `user_id` bigint unsigned DEFAULT NULL COMMENT 'customer the invite is for (becomes the partner)' AFTER `staff_id`,
  ADD COLUMN `used_at` timestamp NULL DEFAULT NULL COMMENT 'set when that customer sends the form (one use)' AFTER `status`,
  ADD KEY `referral_invites_user_index` (`user_id`);
