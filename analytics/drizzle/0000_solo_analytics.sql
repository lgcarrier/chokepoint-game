CREATE TABLE `solo_daily` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`day` text NOT NULL,
	`bucket` text NOT NULL,
	`reports` integer DEFAULT 0 NOT NULL,
	`first` integer DEFAULT 0 NOT NULL,
	`completed` integer DEFAULT 0 NOT NULL,
	`won` integer DEFAULT 0 NOT NULL,
	`seconds` integer DEFAULT 0 NOT NULL,
	`deaths` integer DEFAULT 0 NOT NULL,
	`takeovers` integer DEFAULT 0 NOT NULL,
	`plants` integer DEFAULT 0 NOT NULL,
	`defuses` integer DEFAULT 0 NOT NULL,
	`rescues` integer DEFAULT 0 NOT NULL,
	`vipEscapes` integer DEFAULT 0 NOT NULL,
	`drills` integer DEFAULT 0 NOT NULL,
	`stalledMs` integer DEFAULT 0 NOT NULL,
	`routeFailures` integer DEFAULT 0 NOT NULL,
	`fps` integer DEFAULT 0 NOT NULL,
	`fpsSamples` integer DEFAULT 0 NOT NULL,
	`stalls` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `solo_daily_bucket_unique` ON `solo_daily` (`bucket`);--> statement-breakpoint
CREATE INDEX `solo_daily_day` ON `solo_daily` (`day`);--> statement-breakpoint
CREATE TABLE `solo_items` (
	`dailyId` integer NOT NULL,
	`item` text NOT NULL,
	`shots` integer DEFAULT 0 NOT NULL,
	`hits` integer DEFAULT 0 NOT NULL,
	`kills` integer DEFAULT 0 NOT NULL,
	`headshots` integer DEFAULT 0 NOT NULL,
	`damage` integer DEFAULT 0 NOT NULL,
	`buys` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`dailyId`, `item`),
	FOREIGN KEY (`dailyId`) REFERENCES `solo_daily`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `solo_owner` (
	`slot` integer PRIMARY KEY NOT NULL,
	`subject` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `solo_sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`created` integer NOT NULL,
	`seq` integer DEFAULT 0 NOT NULL,
	`recent` integer DEFAULT 0 NOT NULL,
	`receipt` text
);
--> statement-breakpoint
CREATE INDEX `solo_sessions_created` ON `solo_sessions` (`created`);