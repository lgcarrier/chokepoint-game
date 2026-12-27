CREATE TABLE `solo_map_entries` (
	`day` text NOT NULL,
	`map` text NOT NULL,
	`entered` integer DEFAULT 0 NOT NULL,
	`played` integer DEFAULT 0 NOT NULL,
	`spectated` integer DEFAULT 0 NOT NULL,
	`left` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `map`)
);
--> statement-breakpoint
ALTER TABLE `solo_presence` ADD `entryDay` text;--> statement-breakpoint
ALTER TABLE `solo_presence` ADD `entryMap` text;--> statement-breakpoint
ALTER TABLE `solo_presence` ADD `outcome` text;