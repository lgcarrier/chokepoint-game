CREATE TABLE `solo_presence` (
	`digest` text PRIMARY KEY NOT NULL,
	`visitor` text NOT NULL,
	`created` integer NOT NULL,
	`recent` integer NOT NULL,
	`active` integer DEFAULT 0 NOT NULL,
	`seq` integer DEFAULT 0 NOT NULL,
	`receipt` text
);
--> statement-breakpoint
CREATE INDEX `solo_presence_created` ON `solo_presence` (`created`);--> statement-breakpoint
CREATE INDEX `solo_presence_recent` ON `solo_presence` (`recent`);--> statement-breakpoint
CREATE TABLE `solo_visitors` (
	`visitor` text NOT NULL,
	`day` text NOT NULL,
	`recent` integer NOT NULL,
	`visits` integer DEFAULT 0 NOT NULL,
	`returned` integer DEFAULT 0 NOT NULL,
	`played` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`visitor`, `day`)
);
--> statement-breakpoint
CREATE INDEX `solo_visitors_day` ON `solo_visitors` (`day`);