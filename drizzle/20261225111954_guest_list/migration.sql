CREATE TABLE `attempts` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`key` text NOT NULL,
	`at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `emails` (
	`id` text PRIMARY KEY,
	`household_id` text,
	`kind` text NOT NULL,
	`to` text NOT NULL,
	`status` text NOT NULL,
	`code` text,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_emails_household_id_households_id_fk` FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE TABLE `guests` (
	`id` text PRIMARY KEY,
	`household_id` text NOT NULL,
	`first` text DEFAULT '' NOT NULL,
	`last` text DEFAULT '' NOT NULL,
	`name_key` text DEFAULT '' NOT NULL,
	`child` integer DEFAULT false NOT NULL,
	`plus_one` integer DEFAULT false NOT NULL,
	`dietary` text DEFAULT '' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	CONSTRAINT `fk_guests_household_id_households_id_fk` FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `households` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`side` text DEFAULT 'both' NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`token` text NOT NULL,
	`song` text DEFAULT '' NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`replied_at` integer,
	`last_submission` text,
	`last_reminded_at` integer,
	`revision` integer DEFAULT 0 NOT NULL,
	`last_edit` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lookups` (
	`id` text PRIMARY KEY,
	`household_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	CONSTRAINT `fk_lookups_household_id_households_id_fk` FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `replies` (
	`guest_id` text NOT NULL,
	`event_id` text NOT NULL,
	`answer` text,
	`meal` text,
	CONSTRAINT `replies_pk` PRIMARY KEY(`guest_id`, `event_id`),
	CONSTRAINT `fk_replies_guest_id_guests_id_fk` FOREIGN KEY (`guest_id`) REFERENCES `guests`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `attempts_key_idx` ON `attempts` (`key`,`at`);--> statement-breakpoint
CREATE INDEX `emails_created_idx` ON `emails` (`created_at`);--> statement-breakpoint
CREATE INDEX `emails_household_idx` ON `emails` (`household_id`);--> statement-breakpoint
CREATE INDEX `guests_household_idx` ON `guests` (`household_id`);--> statement-breakpoint
CREATE INDEX `guests_name_key_idx` ON `guests` (`name_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `households_token_idx` ON `households` (`token`);