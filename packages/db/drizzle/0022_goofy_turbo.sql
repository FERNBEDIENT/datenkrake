CREATE INDEX "channel_stats_observed_idx" ON "channel_stats" USING btree ("observed_at");--> statement-breakpoint
CREATE INDEX "video_stats_observed_idx" ON "video_stats" USING btree ("observed_at");