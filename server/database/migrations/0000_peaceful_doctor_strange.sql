CREATE TABLE `access_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`recipient_id` text NOT NULL,
	`accessed_at` integer NOT NULL,
	FOREIGN KEY (`recipient_id`) REFERENCES `recipients`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `access_logs_recipient_accessed_idx` ON `access_logs` (`recipient_id`,`accessed_at`);--> statement-breakpoint
CREATE INDEX `access_logs_accessed_at_idx` ON `access_logs` (`accessed_at`);--> statement-breakpoint
CREATE TABLE `admin_users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_unique` ON `admin_users` (`email`);--> statement-breakpoint
CREATE TABLE `application_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`public_wall_enabled` integer DEFAULT 1 NOT NULL,
	`bubbles_enabled` integer DEFAULT 1 NOT NULL,
	`featured_cards_enabled` integer DEFAULT 1 NOT NULL,
	`display_initials` integer DEFAULT 1 NOT NULL,
	`bubble_animations_enabled` integer DEFAULT 1 NOT NULL,
	`reduced_effects` integer DEFAULT 0 NOT NULL,
	`max_visible_bubbles` integer DEFAULT 40 NOT NULL,
	`max_featuredBubbles` integer DEFAULT 6 NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "application_settings_singleton_check" CHECK("application_settings"."id" = 1),
	CONSTRAINT "application_settings_public_wall_check" CHECK("application_settings"."public_wall_enabled" IN (0, 1)),
	CONSTRAINT "application_settings_bubbles_check" CHECK("application_settings"."bubbles_enabled" IN (0, 1)),
	CONSTRAINT "application_settings_cards_check" CHECK("application_settings"."featured_cards_enabled" IN (0, 1)),
	CONSTRAINT "application_settings_initials_check" CHECK("application_settings"."display_initials" IN (0, 1)),
	CONSTRAINT "application_settings_animations_check" CHECK("application_settings"."bubble_animations_enabled" IN (0, 1)),
	CONSTRAINT "application_settings_reduced_effects_check" CHECK("application_settings"."reduced_effects" IN (0, 1)),
	CONSTRAINT "application_settings_visible_limit_check" CHECK("application_settings"."max_visible_bubbles" BETWEEN 0 AND 64),
	CONSTRAINT "application_settings_featured_limit_check" CHECK("application_settings"."max_featuredBubbles" BETWEEN 0 AND 12 AND "application_settings"."max_featuredBubbles" <= "application_settings"."max_visible_bubbles")
);
--> statement-breakpoint
CREATE TABLE `public_features` (
	`id` text PRIMARY KEY NOT NULL,
	`reply_id` text NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`featured_at` integer NOT NULL,
	FOREIGN KEY (`reply_id`) REFERENCES `replies`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "public_features_is_active_check" CHECK("public_features"."is_active" IN (0, 1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `public_features_reply_id_unique` ON `public_features` (`reply_id`);--> statement-breakpoint
CREATE INDEX `public_features_active_featured_idx` ON `public_features` (`is_active`,`featured_at`);--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`reset_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rate_limits_reset_at_idx` ON `rate_limits` (`reset_at`);--> statement-breakpoint
CREATE TABLE `recipients` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`dedication` text,
	`code_hash` text NOT NULL,
	`image_url` text,
	`message` text NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "recipients_is_active_check" CHECK("recipients"."is_active" IN (0, 1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recipients_code_hash_unique` ON `recipients` (`code_hash`);--> statement-breakpoint
CREATE INDEX `recipients_created_at_idx` ON `recipients` (`created_at`);--> statement-breakpoint
CREATE INDEX `recipients_is_active_idx` ON `recipients` (`is_active`);--> statement-breakpoint
CREATE TABLE `replies` (
	`id` text PRIMARY KEY NOT NULL,
	`recipient_id` text NOT NULL,
	`message` text NOT NULL,
	`public_consent` integer DEFAULT 0 NOT NULL,
	`is_read` integer DEFAULT 0 NOT NULL,
	`is_archived` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`recipient_id`) REFERENCES `recipients`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "replies_public_consent_check" CHECK("replies"."public_consent" IN (0, 1)),
	CONSTRAINT "replies_is_read_check" CHECK("replies"."is_read" IN (0, 1)),
	CONSTRAINT "replies_is_archived_check" CHECK("replies"."is_archived" IN (0, 1))
);
--> statement-breakpoint
CREATE INDEX `replies_recipient_created_idx` ON `replies` (`recipient_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `replies_created_at_idx` ON `replies` (`created_at`);--> statement-breakpoint
CREATE INDEX `replies_inbox_idx` ON `replies` (`is_archived`,`is_read`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`subject_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`revoked_at` integer,
	CONSTRAINT "sessions_kind_check" CHECK("sessions"."kind" IN ('admin', 'recipient'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_hash_unique` ON `sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `sessions_subject_idx` ON `sessions` (`kind`,`subject_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires_at_idx` ON `sessions` (`expires_at`);
--> statement-breakpoint
INSERT INTO `application_settings` (
	`id`,
	`public_wall_enabled`,
	`bubbles_enabled`,
	`featured_cards_enabled`,
	`display_initials`,
	`bubble_animations_enabled`,
	`reduced_effects`,
	`max_visible_bubbles`,
	`max_featuredBubbles`,
	`updated_at`
) VALUES (1, 1, 1, 1, 1, 1, 0, 40, 6, CAST(strftime('%s', 'now') AS INTEGER) * 1000)
ON CONFLICT (`id`) DO NOTHING;
--> statement-breakpoint
CREATE TRIGGER `public_features_require_consent_insert`
BEFORE INSERT ON `public_features`
WHEN (SELECT `public_consent` FROM `replies` WHERE `id` = NEW.`reply_id`) IS NOT 1
BEGIN
	SELECT RAISE(ABORT, 'public consent required');
END;
--> statement-breakpoint
CREATE TRIGGER `public_features_require_consent_update`
BEFORE UPDATE ON `public_features`
WHEN (SELECT `public_consent` FROM `replies` WHERE `id` = NEW.`reply_id`) IS NOT 1
BEGIN
	SELECT RAISE(ABORT, 'public consent required');
END;