DROP INDEX "video_descriptions_uniq";--> statement-breakpoint
CREATE UNIQUE INDEX "video_descriptions_uniq" ON "video_descriptions" USING btree ("video_id",md5("description"));