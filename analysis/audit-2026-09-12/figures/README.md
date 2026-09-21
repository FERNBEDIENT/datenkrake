# Figure gallery and index

545 figures, snapshot `data/csv-2026-09-12` (DB clock `2026-09-12 13:44:47.079252+00`). Full provenance for every figure — source tables, producing script, SQL, N, date range — is in `../manifest.csv`; this page is the skimmable view.

`simple/` holds a second rendering of the same analysis: 3635 German, phone-legible figures for a reader with no statistics training, each in two variants (`mit-hinweisen/` and `ohne-hinweise/`, 7270 files). **Those images carry no title, no caveat line and no provenance footer — that text is metadata instead.** It is written into each PNG's own tEXt chunks (Title / Description / Source / Comment) and into [simple/manifest.csv](simple/manifest.csv), which also carries the full provenance: source tables, producing script, N, date range, export timestamp, sha256, and the original figure each one was derived from. What changed in each is in [simple/README.md](simple/README.md).

## Contact sheets

- [gallery_channel_1.png](gallery_channel_1.png)
- [gallery_channel_2.png](gallery_channel_2.png)
- [gallery_channel_3.png](gallery_channel_3.png)
- [gallery_channel_4.png](gallery_channel_4.png)
- [gallery_channel_5.png](gallery_channel_5.png)
- [gallery_channel_6.png](gallery_channel_6.png)
- [gallery_channel_7.png](gallery_channel_7.png)
- [gallery_channel_8.png](gallery_channel_8.png)
- [gallery_channel_9.png](gallery_channel_9.png)
- [gallery_channel_10.png](gallery_channel_10.png)
- [gallery_channel_11.png](gallery_channel_11.png)
- [gallery_channel_12.png](gallery_channel_12.png)
- [gallery_channel_13.png](gallery_channel_13.png)
- [gallery_forensics_1.png](gallery_forensics_1.png)
- [gallery_forensics_2.png](gallery_forensics_2.png)
- [gallery_global_1.png](gallery_global_1.png)
- [gallery_global_2.png](gallery_global_2.png)
- [gallery_global_3.png](gallery_global_3.png)
- [gallery_global_4.png](gallery_global_4.png)
- [gallery_group_1.png](gallery_group_1.png)
- [gallery_group_2.png](gallery_group_2.png)

## All figures by level

### channel — 377 figures

| figure | title | scope | source tables | N |
|---|---|---|---|---:|
| [`ch_CTechMedia_archive.png`](ch_CTechMedia_archive.png) | CTechMedia: uploads per month over the full archive | CTechMedia | `videos` | 673 |
| [`ch_CTechMedia_cadence.png`](ch_CTechMedia_cadence.png) | CTechMedia: publishing weekday x hour heatmap | CTechMedia | `videos` | 673 |
| [`ch_CTechMedia_duration.png`](ch_CTechMedia_duration.png) | CTechMedia: video-duration distribution | CTechMedia | `videos` | 671 |
| [`ch_CTechMedia_edits.png`](ch_CTechMedia_edits.png) | CTechMedia: title/description/thumbnail edit history | CTechMedia | `video_titles video_descriptions thumbnails video_variants` | 673 |
| [`ch_CTechMedia_engagement.png`](ch_CTechMedia_engagement.png) | CTechMedia: engagement ratios vs views | CTechMedia | `video_stats comments videos` | 672 |
| [`ch_CTechMedia_growth.png`](ch_CTechMedia_growth.png) | CTechMedia: view trajectories of the most-sampled videos | CTechMedia | `video_stats` | 9995 |
| [`ch_CTechMedia_velocity.png`](ch_CTechMedia_velocity.png) | CTechMedia: view-rate distribution and decay shape | CTechMedia | `video_stats` | 673 |
| [`ch_CTechMedia_viewtail.png`](ch_CTechMedia_viewtail.png) | CTechMedia: view tail (CCDF) and Lorenz curve | CTechMedia | `video_stats videos` | 672 |
| [`ch_FERN.BEDIENT_archive.png`](ch_FERN.BEDIENT_archive.png) | FERN.BEDIENT: uploads per month over the full archive | FERN.BEDIENT | `videos` | 12 |
| [`ch_FERN.BEDIENT_edits.png`](ch_FERN.BEDIENT_edits.png) | FERN.BEDIENT: title/description/thumbnail edit history | FERN.BEDIENT | `video_titles video_descriptions thumbnails video_variants` | 12 |
| [`ch_FERN.BEDIENT_growth.png`](ch_FERN.BEDIENT_growth.png) | FERN.BEDIENT: view trajectories of the most-sampled videos | FERN.BEDIENT | `video_stats` | 2030 |
| [`ch_FERN.BEDIENT_velocity.png`](ch_FERN.BEDIENT_velocity.png) | FERN.BEDIENT: view-rate distribution and decay shape | FERN.BEDIENT | `video_stats` | 11 |
| [`ch_FERN.BEDIENT_viewtail.png`](ch_FERN.BEDIENT_viewtail.png) | FERN.BEDIENT: view tail (CCDF) and Lorenz curve | FERN.BEDIENT | `video_stats videos` | 12 |
| [`ch_Flotomation_archive.png`](ch_Flotomation_archive.png) | Flotomation: uploads per month over the full archive | Flotomation | `videos` | 310 |
| [`ch_Flotomation_cadence.png`](ch_Flotomation_cadence.png) | Flotomation: publishing weekday x hour heatmap | Flotomation | `videos` | 310 |
| [`ch_Flotomation_duration.png`](ch_Flotomation_duration.png) | Flotomation: video-duration distribution | Flotomation | `videos` | 40 |
| [`ch_Flotomation_edits.png`](ch_Flotomation_edits.png) | Flotomation: title/description/thumbnail edit history | Flotomation | `video_titles video_descriptions thumbnails video_variants` | 310 |
| [`ch_Flotomation_engagement.png`](ch_Flotomation_engagement.png) | Flotomation: engagement ratios vs views | Flotomation | `video_stats comments videos` | 310 |
| [`ch_Flotomation_growth.png`](ch_Flotomation_growth.png) | Flotomation: view trajectories of the most-sampled videos | Flotomation | `video_stats` | 6948 |
| [`ch_Flotomation_velocity.png`](ch_Flotomation_velocity.png) | Flotomation: view-rate distribution and decay shape | Flotomation | `video_stats` | 310 |
| [`ch_Flotomation_viewtail.png`](ch_Flotomation_viewtail.png) | Flotomation: view tail (CCDF) and Lorenz curve | Flotomation | `video_stats videos` | 310 |
| [`ch_JanPoertner_archive.png`](ch_JanPoertner_archive.png) | JanPoertner: uploads per month over the full archive | JanPoertner | `videos` | 455 |
| [`ch_JanPoertner_cadence.png`](ch_JanPoertner_cadence.png) | JanPoertner: publishing weekday x hour heatmap | JanPoertner | `videos` | 455 |
| [`ch_JanPoertner_duration.png`](ch_JanPoertner_duration.png) | JanPoertner: video-duration distribution | JanPoertner | `videos` | 187 |
| [`ch_JanPoertner_edits.png`](ch_JanPoertner_edits.png) | JanPoertner: title/description/thumbnail edit history | JanPoertner | `video_titles video_descriptions thumbnails video_variants` | 455 |
| [`ch_JanPoertner_engagement.png`](ch_JanPoertner_engagement.png) | JanPoertner: engagement ratios vs views | JanPoertner | `video_stats comments videos` | 455 |
| [`ch_JanPoertner_growth.png`](ch_JanPoertner_growth.png) | JanPoertner: view trajectories of the most-sampled videos | JanPoertner | `video_stats` | 8956 |
| [`ch_JanPoertner_velocity.png`](ch_JanPoertner_velocity.png) | JanPoertner: view-rate distribution and decay shape | JanPoertner | `video_stats` | 455 |
| [`ch_JanPoertner_viewtail.png`](ch_JanPoertner_viewtail.png) | JanPoertner: view tail (CCDF) and Lorenz curve | JanPoertner | `video_stats videos` | 455 |
| [`ch_KleinesZuhause_archive.png`](ch_KleinesZuhause_archive.png) | KleinesZuhause: uploads per month over the full archive | KleinesZuhause | `videos` | 83 |
| [`ch_KleinesZuhause_cadence.png`](ch_KleinesZuhause_cadence.png) | KleinesZuhause: publishing weekday x hour heatmap | KleinesZuhause | `videos` | 83 |
| [`ch_KleinesZuhause_duration.png`](ch_KleinesZuhause_duration.png) | KleinesZuhause: video-duration distribution | KleinesZuhause | `videos` | 83 |
| [`ch_KleinesZuhause_edits.png`](ch_KleinesZuhause_edits.png) | KleinesZuhause: title/description/thumbnail edit history | KleinesZuhause | `video_titles video_descriptions thumbnails video_variants` | 83 |
| [`ch_KleinesZuhause_engagement.png`](ch_KleinesZuhause_engagement.png) | KleinesZuhause: engagement ratios vs views | KleinesZuhause | `video_stats comments videos` | 83 |
| [`ch_KleinesZuhause_growth.png`](ch_KleinesZuhause_growth.png) | KleinesZuhause: view trajectories of the most-sampled videos | KleinesZuhause | `video_stats` | 3207 |
| [`ch_KleinesZuhause_velocity.png`](ch_KleinesZuhause_velocity.png) | KleinesZuhause: view-rate distribution and decay shape | KleinesZuhause | `video_stats` | 83 |
| [`ch_KleinesZuhause_viewtail.png`](ch_KleinesZuhause_viewtail.png) | KleinesZuhause: view tail (CCDF) and Lorenz curve | KleinesZuhause | `video_stats videos` | 83 |
| [`ch_PowerHausAI_archive.png`](ch_PowerHausAI_archive.png) | PowerHausAI: uploads per month over the full archive | PowerHausAI | `videos` | 28 |
| [`ch_PowerHausAI_cadence.png`](ch_PowerHausAI_cadence.png) | PowerHausAI: publishing weekday x hour heatmap | PowerHausAI | `videos` | 28 |
| [`ch_PowerHausAI_duration.png`](ch_PowerHausAI_duration.png) | PowerHausAI: video-duration distribution | PowerHausAI | `videos` | 28 |
| [`ch_PowerHausAI_edits.png`](ch_PowerHausAI_edits.png) | PowerHausAI: title/description/thumbnail edit history | PowerHausAI | `video_titles video_descriptions thumbnails video_variants` | 28 |
| [`ch_PowerHausAI_engagement.png`](ch_PowerHausAI_engagement.png) | PowerHausAI: engagement ratios vs views | PowerHausAI | `video_stats comments videos` | 28 |
| [`ch_PowerHausAI_growth.png`](ch_PowerHausAI_growth.png) | PowerHausAI: view trajectories of the most-sampled videos | PowerHausAI | `video_stats` | 1128 |
| [`ch_PowerHausAI_velocity.png`](ch_PowerHausAI_velocity.png) | PowerHausAI: view-rate distribution and decay shape | PowerHausAI | `video_stats` | 15 |
| [`ch_PowerHausAI_viewtail.png`](ch_PowerHausAI_viewtail.png) | PowerHausAI: view tail (CCDF) and Lorenz curve | PowerHausAI | `video_stats videos` | 28 |
| [`ch_SmartDome_archive.png`](ch_SmartDome_archive.png) | SmartDome: uploads per month over the full archive | SmartDome | `videos` | 203 |
| [`ch_SmartDome_cadence.png`](ch_SmartDome_cadence.png) | SmartDome: publishing weekday x hour heatmap | SmartDome | `videos` | 203 |
| [`ch_SmartDome_duration.png`](ch_SmartDome_duration.png) | SmartDome: video-duration distribution | SmartDome | `videos` | 111 |
| [`ch_SmartDome_edits.png`](ch_SmartDome_edits.png) | SmartDome: title/description/thumbnail edit history | SmartDome | `video_titles video_descriptions thumbnails video_variants` | 203 |
| [`ch_SmartDome_engagement.png`](ch_SmartDome_engagement.png) | SmartDome: engagement ratios vs views | SmartDome | `video_stats comments videos` | 203 |
| [`ch_SmartDome_growth.png`](ch_SmartDome_growth.png) | SmartDome: view trajectories of the most-sampled videos | SmartDome | `video_stats` | 9842 |
| [`ch_SmartDome_velocity.png`](ch_SmartDome_velocity.png) | SmartDome: view-rate distribution and decay shape | SmartDome | `video_stats` | 203 |
| [`ch_SmartDome_viewtail.png`](ch_SmartDome_viewtail.png) | SmartDome: view tail (CCDF) and Lorenz curve | SmartDome | `video_stats videos` | 203 |
| [`ch_SmartDome_x_commentcoverage.png`](ch_SmartDome_x_commentcoverage.png) | SmartDome: comment fetch-coverage by video type and date | SmartDome | `comments_meta videos` | 203 |
| [`ch_SmartHomeNerd_archive.png`](ch_SmartHomeNerd_archive.png) | SmartHomeNerd: uploads per month over the full archive | SmartHomeNerd | `videos` | 77 |
| [`ch_SmartHomeNerd_cadence.png`](ch_SmartHomeNerd_cadence.png) | SmartHomeNerd: publishing weekday x hour heatmap | SmartHomeNerd | `videos` | 77 |
| [`ch_SmartHomeNerd_duration.png`](ch_SmartHomeNerd_duration.png) | SmartHomeNerd: video-duration distribution | SmartHomeNerd | `videos` | 77 |
| [`ch_SmartHomeNerd_edits.png`](ch_SmartHomeNerd_edits.png) | SmartHomeNerd: title/description/thumbnail edit history | SmartHomeNerd | `video_titles video_descriptions thumbnails video_variants` | 77 |
| [`ch_SmartHomeNerd_engagement.png`](ch_SmartHomeNerd_engagement.png) | SmartHomeNerd: engagement ratios vs views | SmartHomeNerd | `video_stats comments videos` | 77 |
| [`ch_SmartHomeNerd_growth.png`](ch_SmartHomeNerd_growth.png) | SmartHomeNerd: view trajectories of the most-sampled videos | SmartHomeNerd | `video_stats` | 6203 |
| [`ch_SmartHomeNerd_velocity.png`](ch_SmartHomeNerd_velocity.png) | SmartHomeNerd: view-rate distribution and decay shape | SmartHomeNerd | `video_stats` | 76 |
| [`ch_SmartHomeNerd_viewtail.png`](ch_SmartHomeNerd_viewtail.png) | SmartHomeNerd: view tail (CCDF) and Lorenz curve | SmartHomeNerd | `video_stats videos` | 77 |
| [`ch_SmarthomeAssistent_archive.png`](ch_SmarthomeAssistent_archive.png) | SmarthomeAssistent: uploads per month over the full archive | SmarthomeAssistent | `videos` | 1498 |
| [`ch_SmarthomeAssistent_cadence.png`](ch_SmarthomeAssistent_cadence.png) | SmarthomeAssistent: publishing weekday x hour heatmap | SmarthomeAssistent | `videos` | 1498 |
| [`ch_SmarthomeAssistent_duration.png`](ch_SmarthomeAssistent_duration.png) | SmarthomeAssistent: video-duration distribution | SmarthomeAssistent | `videos` | 1304 |
| [`ch_SmarthomeAssistent_edits.png`](ch_SmarthomeAssistent_edits.png) | SmarthomeAssistent: title/description/thumbnail edit history | SmarthomeAssistent | `video_titles video_descriptions thumbnails video_variants` | 1498 |
| [`ch_SmarthomeAssistent_engagement.png`](ch_SmarthomeAssistent_engagement.png) | SmarthomeAssistent: engagement ratios vs views | SmarthomeAssistent | `video_stats comments videos` | 1496 |
| [`ch_SmarthomeAssistent_growth.png`](ch_SmarthomeAssistent_growth.png) | SmarthomeAssistent: view trajectories of the most-sampled videos | SmarthomeAssistent | `video_stats` | 12027 |
| [`ch_SmarthomeAssistent_velocity.png`](ch_SmarthomeAssistent_velocity.png) | SmarthomeAssistent: view-rate distribution and decay shape | SmarthomeAssistent | `video_stats` | 1495 |
| [`ch_SmarthomeAssistent_viewtail.png`](ch_SmarthomeAssistent_viewtail.png) | SmarthomeAssistent: view tail (CCDF) and Lorenz curve | SmarthomeAssistent | `video_stats videos` | 1496 |
| [`ch_Smarthomeyourself_archive.png`](ch_Smarthomeyourself_archive.png) | Smarthomeyourself: uploads per month over the full archive | Smarthomeyourself | `videos` | 413 |
| [`ch_Smarthomeyourself_cadence.png`](ch_Smarthomeyourself_cadence.png) | Smarthomeyourself: publishing weekday x hour heatmap | Smarthomeyourself | `videos` | 413 |
| [`ch_Smarthomeyourself_duration.png`](ch_Smarthomeyourself_duration.png) | Smarthomeyourself: video-duration distribution | Smarthomeyourself | `videos` | 309 |
| [`ch_Smarthomeyourself_edits.png`](ch_Smarthomeyourself_edits.png) | Smarthomeyourself: title/description/thumbnail edit history | Smarthomeyourself | `video_titles video_descriptions thumbnails video_variants` | 413 |
| [`ch_Smarthomeyourself_engagement.png`](ch_Smarthomeyourself_engagement.png) | Smarthomeyourself: engagement ratios vs views | Smarthomeyourself | `video_stats comments videos` | 413 |
| [`ch_Smarthomeyourself_growth.png`](ch_Smarthomeyourself_growth.png) | Smarthomeyourself: view trajectories of the most-sampled videos | Smarthomeyourself | `video_stats` | 10835 |
| [`ch_Smarthomeyourself_velocity.png`](ch_Smarthomeyourself_velocity.png) | Smarthomeyourself: view-rate distribution and decay shape | Smarthomeyourself | `video_stats` | 413 |
| [`ch_Smarthomeyourself_viewtail.png`](ch_Smarthomeyourself_viewtail.png) | Smarthomeyourself: view tail (CCDF) and Lorenz curve | Smarthomeyourself | `video_stats videos` | 413 |
| [`ch_Smartzeug_archive.png`](ch_Smartzeug_archive.png) | Smartzeug: uploads per month over the full archive | Smartzeug | `videos` | 294 |
| [`ch_Smartzeug_cadence.png`](ch_Smartzeug_cadence.png) | Smartzeug: publishing weekday x hour heatmap | Smartzeug | `videos` | 294 |
| [`ch_Smartzeug_duration.png`](ch_Smartzeug_duration.png) | Smartzeug: video-duration distribution | Smartzeug | `videos` | 254 |
| [`ch_Smartzeug_edits.png`](ch_Smartzeug_edits.png) | Smartzeug: title/description/thumbnail edit history | Smartzeug | `video_titles video_descriptions thumbnails video_variants` | 294 |
| [`ch_Smartzeug_engagement.png`](ch_Smartzeug_engagement.png) | Smartzeug: engagement ratios vs views | Smartzeug | `video_stats comments videos` | 294 |
| [`ch_Smartzeug_growth.png`](ch_Smartzeug_growth.png) | Smartzeug: view trajectories of the most-sampled videos | Smartzeug | `video_stats` | 10264 |
| [`ch_Smartzeug_velocity.png`](ch_Smartzeug_velocity.png) | Smartzeug: view-rate distribution and decay shape | Smartzeug | `video_stats` | 294 |
| [`ch_Smartzeug_viewtail.png`](ch_Smartzeug_viewtail.png) | Smartzeug: view tail (CCDF) and Lorenz curve | Smartzeug | `video_stats videos` | 294 |
| [`ch_SteuerdeinLeben_archive.png`](ch_SteuerdeinLeben_archive.png) | SteuerdeinLeben: uploads per month over the full archive | SteuerdeinLeben | `videos` | 571 |
| [`ch_SteuerdeinLeben_cadence.png`](ch_SteuerdeinLeben_cadence.png) | SteuerdeinLeben: publishing weekday x hour heatmap | SteuerdeinLeben | `videos` | 571 |
| [`ch_SteuerdeinLeben_duration.png`](ch_SteuerdeinLeben_duration.png) | SteuerdeinLeben: video-duration distribution | SteuerdeinLeben | `videos` | 356 |
| [`ch_SteuerdeinLeben_edits.png`](ch_SteuerdeinLeben_edits.png) | SteuerdeinLeben: title/description/thumbnail edit history | SteuerdeinLeben | `video_titles video_descriptions thumbnails video_variants` | 571 |
| [`ch_SteuerdeinLeben_engagement.png`](ch_SteuerdeinLeben_engagement.png) | SteuerdeinLeben: engagement ratios vs views | SteuerdeinLeben | `video_stats comments videos` | 570 |
| [`ch_SteuerdeinLeben_growth.png`](ch_SteuerdeinLeben_growth.png) | SteuerdeinLeben: view trajectories of the most-sampled videos | SteuerdeinLeben | `video_stats` | 12725 |
| [`ch_SteuerdeinLeben_velocity.png`](ch_SteuerdeinLeben_velocity.png) | SteuerdeinLeben: view-rate distribution and decay shape | SteuerdeinLeben | `video_stats` | 571 |
| [`ch_SteuerdeinLeben_viewtail.png`](ch_SteuerdeinLeben_viewtail.png) | SteuerdeinLeben: view tail (CCDF) and Lorenz curve | SteuerdeinLeben | `video_stats videos` | 570 |
| [`ch_TechLicious21_archive.png`](ch_TechLicious21_archive.png) | TechLicious21: uploads per month over the full archive | TechLicious21 | `videos` | 178 |
| [`ch_TechLicious21_cadence.png`](ch_TechLicious21_cadence.png) | TechLicious21: publishing weekday x hour heatmap | TechLicious21 | `videos` | 178 |
| [`ch_TechLicious21_duration.png`](ch_TechLicious21_duration.png) | TechLicious21: video-duration distribution | TechLicious21 | `videos` | 172 |
| [`ch_TechLicious21_edits.png`](ch_TechLicious21_edits.png) | TechLicious21: title/description/thumbnail edit history | TechLicious21 | `video_titles video_descriptions thumbnails video_variants` | 178 |
| [`ch_TechLicious21_engagement.png`](ch_TechLicious21_engagement.png) | TechLicious21: engagement ratios vs views | TechLicious21 | `video_stats comments videos` | 178 |
| [`ch_TechLicious21_growth.png`](ch_TechLicious21_growth.png) | TechLicious21: view trajectories of the most-sampled videos | TechLicious21 | `video_stats` | 2753 |
| [`ch_TechLicious21_velocity.png`](ch_TechLicious21_velocity.png) | TechLicious21: view-rate distribution and decay shape | TechLicious21 | `video_stats` | 178 |
| [`ch_TechLicious21_viewtail.png`](ch_TechLicious21_viewtail.png) | TechLicious21: view tail (CCDF) and Lorenz curve | TechLicious21 | `video_stats videos` | 178 |
| [`ch_Techpool_archive.png`](ch_Techpool_archive.png) | Techpool: uploads per month over the full archive | Techpool | `videos` | 587 |
| [`ch_Techpool_cadence.png`](ch_Techpool_cadence.png) | Techpool: publishing weekday x hour heatmap | Techpool | `videos` | 587 |
| [`ch_Techpool_duration.png`](ch_Techpool_duration.png) | Techpool: video-duration distribution | Techpool | `videos` | 524 |
| [`ch_Techpool_edits.png`](ch_Techpool_edits.png) | Techpool: title/description/thumbnail edit history | Techpool | `video_titles video_descriptions thumbnails video_variants` | 587 |
| [`ch_Techpool_engagement.png`](ch_Techpool_engagement.png) | Techpool: engagement ratios vs views | Techpool | `video_stats comments videos` | 585 |
| [`ch_Techpool_growth.png`](ch_Techpool_growth.png) | Techpool: view trajectories of the most-sampled videos | Techpool | `video_stats` | 10683 |
| [`ch_Techpool_velocity.png`](ch_Techpool_velocity.png) | Techpool: view-rate distribution and decay shape | Techpool | `video_stats` | 587 |
| [`ch_Techpool_viewtail.png`](ch_Techpool_viewtail.png) | Techpool: view tail (CCDF) and Lorenz curve | Techpool | `video_stats videos` | 585 |
| [`ch_TheT_Flow_archive.png`](ch_TheT_Flow_archive.png) | TheT_Flow: uploads per month over the full archive | TheT_Flow | `videos` | 279 |
| [`ch_TheT_Flow_cadence.png`](ch_TheT_Flow_cadence.png) | TheT_Flow: publishing weekday x hour heatmap | TheT_Flow | `videos` | 279 |
| [`ch_TheT_Flow_duration.png`](ch_TheT_Flow_duration.png) | TheT_Flow: video-duration distribution | TheT_Flow | `videos` | 184 |
| [`ch_TheT_Flow_edits.png`](ch_TheT_Flow_edits.png) | TheT_Flow: title/description/thumbnail edit history | TheT_Flow | `video_titles video_descriptions thumbnails video_variants` | 279 |
| [`ch_TheT_Flow_engagement.png`](ch_TheT_Flow_engagement.png) | TheT_Flow: engagement ratios vs views | TheT_Flow | `video_stats comments videos` | 279 |
| [`ch_TheT_Flow_growth.png`](ch_TheT_Flow_growth.png) | TheT_Flow: view trajectories of the most-sampled videos | TheT_Flow | `video_stats` | 12922 |
| [`ch_TheT_Flow_velocity.png`](ch_TheT_Flow_velocity.png) | TheT_Flow: view-rate distribution and decay shape | TheT_Flow | `video_stats` | 278 |
| [`ch_TheT_Flow_viewtail.png`](ch_TheT_Flow_viewtail.png) | TheT_Flow: view tail (CCDF) and Lorenz curve | TheT_Flow | `video_stats videos` | 279 |
| [`ch_TippsTestsNews_archive.png`](ch_TippsTestsNews_archive.png) | TippsTestsNews: uploads per month over the full archive | TippsTestsNews | `videos` | 2143 |
| [`ch_TippsTestsNews_cadence.png`](ch_TippsTestsNews_cadence.png) | TippsTestsNews: publishing weekday x hour heatmap | TippsTestsNews | `videos` | 2143 |
| [`ch_TippsTestsNews_duration.png`](ch_TippsTestsNews_duration.png) | TippsTestsNews: video-duration distribution | TippsTestsNews | `videos` | 1348 |
| [`ch_TippsTestsNews_edits.png`](ch_TippsTestsNews_edits.png) | TippsTestsNews: title/description/thumbnail edit history | TippsTestsNews | `video_titles video_descriptions thumbnails video_variants` | 2143 |
| [`ch_TippsTestsNews_engagement.png`](ch_TippsTestsNews_engagement.png) | TippsTestsNews: engagement ratios vs views | TippsTestsNews | `video_stats comments videos` | 2143 |
| [`ch_TippsTestsNews_growth.png`](ch_TippsTestsNews_growth.png) | TippsTestsNews: view trajectories of the most-sampled videos | TippsTestsNews | `video_stats` | 10404 |
| [`ch_TippsTestsNews_velocity.png`](ch_TippsTestsNews_velocity.png) | TippsTestsNews: view-rate distribution and decay shape | TippsTestsNews | `video_stats` | 931 |
| [`ch_TippsTestsNews_viewtail.png`](ch_TippsTestsNews_viewtail.png) | TippsTestsNews: view tail (CCDF) and Lorenz curve | TippsTestsNews | `video_stats videos` | 2143 |
| [`ch_WeLoveTechDE_archive.png`](ch_WeLoveTechDE_archive.png) | WeLoveTechDE: uploads per month over the full archive | WeLoveTechDE | `videos` | 915 |
| [`ch_WeLoveTechDE_cadence.png`](ch_WeLoveTechDE_cadence.png) | WeLoveTechDE: publishing weekday x hour heatmap | WeLoveTechDE | `videos` | 915 |
| [`ch_WeLoveTechDE_duration.png`](ch_WeLoveTechDE_duration.png) | WeLoveTechDE: video-duration distribution | WeLoveTechDE | `videos` | 882 |
| [`ch_WeLoveTechDE_edits.png`](ch_WeLoveTechDE_edits.png) | WeLoveTechDE: title/description/thumbnail edit history | WeLoveTechDE | `video_titles video_descriptions thumbnails video_variants` | 915 |
| [`ch_WeLoveTechDE_engagement.png`](ch_WeLoveTechDE_engagement.png) | WeLoveTechDE: engagement ratios vs views | WeLoveTechDE | `video_stats comments videos` | 915 |
| [`ch_WeLoveTechDE_growth.png`](ch_WeLoveTechDE_growth.png) | WeLoveTechDE: view trajectories of the most-sampled videos | WeLoveTechDE | `video_stats` | 10654 |
| [`ch_WeLoveTechDE_velocity.png`](ch_WeLoveTechDE_velocity.png) | WeLoveTechDE: view-rate distribution and decay shape | WeLoveTechDE | `video_stats` | 220 |
| [`ch_WeLoveTechDE_viewtail.png`](ch_WeLoveTechDE_viewtail.png) | WeLoveTechDE: view tail (CCDF) and Lorenz curve | WeLoveTechDE | `video_stats videos` | 915 |
| [`ch_abereinfach_archive.png`](ch_abereinfach_archive.png) | abereinfach: uploads per month over the full archive | abereinfach | `videos` | 210 |
| [`ch_abereinfach_cadence.png`](ch_abereinfach_cadence.png) | abereinfach: publishing weekday x hour heatmap | abereinfach | `videos` | 210 |
| [`ch_abereinfach_duration.png`](ch_abereinfach_duration.png) | abereinfach: video-duration distribution | abereinfach | `videos` | 161 |
| [`ch_abereinfach_edits.png`](ch_abereinfach_edits.png) | abereinfach: title/description/thumbnail edit history | abereinfach | `video_titles video_descriptions thumbnails video_variants` | 210 |
| [`ch_abereinfach_engagement.png`](ch_abereinfach_engagement.png) | abereinfach: engagement ratios vs views | abereinfach | `video_stats comments videos` | 209 |
| [`ch_abereinfach_growth.png`](ch_abereinfach_growth.png) | abereinfach: view trajectories of the most-sampled videos | abereinfach | `video_stats` | 6694 |
| [`ch_abereinfach_velocity.png`](ch_abereinfach_velocity.png) | abereinfach: view-rate distribution and decay shape | abereinfach | `video_stats` | 75 |
| [`ch_abereinfach_viewtail.png`](ch_abereinfach_viewtail.png) | abereinfach: view tail (CCDF) and Lorenz curve | abereinfach | `video_stats videos` | 209 |
| [`ch_achNina_archive.png`](ch_achNina_archive.png) | achNina: uploads per month over the full archive | achNina | `videos` | 189 |
| [`ch_achNina_cadence.png`](ch_achNina_cadence.png) | achNina: publishing weekday x hour heatmap | achNina | `videos` | 189 |
| [`ch_achNina_duration.png`](ch_achNina_duration.png) | achNina: video-duration distribution | achNina | `videos` | 40 |
| [`ch_achNina_edits.png`](ch_achNina_edits.png) | achNina: title/description/thumbnail edit history | achNina | `video_titles video_descriptions thumbnails video_variants` | 189 |
| [`ch_achNina_engagement.png`](ch_achNina_engagement.png) | achNina: engagement ratios vs views | achNina | `video_stats comments videos` | 189 |
| [`ch_achNina_growth.png`](ch_achNina_growth.png) | achNina: view trajectories of the most-sampled videos | achNina | `video_stats` | 6280 |
| [`ch_achNina_velocity.png`](ch_achNina_velocity.png) | achNina: view-rate distribution and decay shape | achNina | `video_stats` | 189 |
| [`ch_achNina_viewtail.png`](ch_achNina_viewtail.png) | achNina: view tail (CCDF) and Lorenz curve | achNina | `video_stats videos` | 189 |
| [`ch_alkly_archive.png`](ch_alkly_archive.png) | alkly: uploads per month over the full archive | alkly | `videos` | 466 |
| [`ch_alkly_cadence.png`](ch_alkly_cadence.png) | alkly: publishing weekday x hour heatmap | alkly | `videos` | 466 |
| [`ch_alkly_duration.png`](ch_alkly_duration.png) | alkly: video-duration distribution | alkly | `videos` | 84 |
| [`ch_alkly_edits.png`](ch_alkly_edits.png) | alkly: title/description/thumbnail edit history | alkly | `video_titles video_descriptions thumbnails video_variants` | 466 |
| [`ch_alkly_engagement.png`](ch_alkly_engagement.png) | alkly: engagement ratios vs views | alkly | `video_stats comments videos` | 466 |
| [`ch_alkly_growth.png`](ch_alkly_growth.png) | alkly: view trajectories of the most-sampled videos | alkly | `video_stats` | 10478 |
| [`ch_alkly_velocity.png`](ch_alkly_velocity.png) | alkly: view-rate distribution and decay shape | alkly | `video_stats` | 466 |
| [`ch_alkly_viewtail.png`](ch_alkly_viewtail.png) | alkly: view tail (CCDF) and Lorenz curve | alkly | `video_stats videos` | 466 |
| [`ch_alkly_x_commentcoverage.png`](ch_alkly_x_commentcoverage.png) | alkly: comment fetch-coverage by video type and date | alkly | `comments_meta videos` | 466 |
| [`ch_alles-automatisch_archive.png`](ch_alles-automatisch_archive.png) | alles-automatisch: uploads per month over the full archive | alles-automatisch | `videos` | 427 |
| [`ch_alles-automatisch_cadence.png`](ch_alles-automatisch_cadence.png) | alles-automatisch: publishing weekday x hour heatmap | alles-automatisch | `videos` | 427 |
| [`ch_alles-automatisch_duration.png`](ch_alles-automatisch_duration.png) | alles-automatisch: video-duration distribution | alles-automatisch | `videos` | 292 |
| [`ch_alles-automatisch_edits.png`](ch_alles-automatisch_edits.png) | alles-automatisch: title/description/thumbnail edit history | alles-automatisch | `video_titles video_descriptions thumbnails video_variants` | 427 |
| [`ch_alles-automatisch_engagement.png`](ch_alles-automatisch_engagement.png) | alles-automatisch: engagement ratios vs views | alles-automatisch | `video_stats comments videos` | 423 |
| [`ch_alles-automatisch_growth.png`](ch_alles-automatisch_growth.png) | alles-automatisch: view trajectories of the most-sampled videos | alles-automatisch | `video_stats` | 21843 |
| [`ch_alles-automatisch_velocity.png`](ch_alles-automatisch_velocity.png) | alles-automatisch: view-rate distribution and decay shape | alles-automatisch | `video_stats` | 427 |
| [`ch_alles-automatisch_viewtail.png`](ch_alles-automatisch_viewtail.png) | alles-automatisch: view tail (CCDF) and Lorenz curve | alles-automatisch | `video_stats videos` | 423 |
| [`ch_appgefahren_archive.png`](ch_appgefahren_archive.png) | appgefahren: uploads per month over the full archive | appgefahren | `videos` | 1998 |
| [`ch_appgefahren_cadence.png`](ch_appgefahren_cadence.png) | appgefahren: publishing weekday x hour heatmap | appgefahren | `videos` | 1998 |
| [`ch_appgefahren_duration.png`](ch_appgefahren_duration.png) | appgefahren: video-duration distribution | appgefahren | `videos` | 1647 |
| [`ch_appgefahren_edits.png`](ch_appgefahren_edits.png) | appgefahren: title/description/thumbnail edit history | appgefahren | `video_titles video_descriptions thumbnails video_variants` | 1998 |
| [`ch_appgefahren_engagement.png`](ch_appgefahren_engagement.png) | appgefahren: engagement ratios vs views | appgefahren | `video_stats comments videos` | 1998 |
| [`ch_appgefahren_growth.png`](ch_appgefahren_growth.png) | appgefahren: view trajectories of the most-sampled videos | appgefahren | `video_stats` | 9718 |
| [`ch_appgefahren_velocity.png`](ch_appgefahren_velocity.png) | appgefahren: view-rate distribution and decay shape | appgefahren | `video_stats` | 1997 |
| [`ch_appgefahren_viewtail.png`](ch_appgefahren_viewtail.png) | appgefahren: view tail (CCDF) and Lorenz curve | appgefahren | `video_stats videos` | 1998 |
| [`ch_carstensworld_archive.png`](ch_carstensworld_archive.png) | carstensworld: uploads per month over the full archive | carstensworld | `videos` | 54 |
| [`ch_carstensworld_cadence.png`](ch_carstensworld_cadence.png) | carstensworld: publishing weekday x hour heatmap | carstensworld | `videos` | 54 |
| [`ch_carstensworld_duration.png`](ch_carstensworld_duration.png) | carstensworld: video-duration distribution | carstensworld | `videos` | 28 |
| [`ch_carstensworld_edits.png`](ch_carstensworld_edits.png) | carstensworld: title/description/thumbnail edit history | carstensworld | `video_titles video_descriptions thumbnails video_variants` | 54 |
| [`ch_carstensworld_engagement.png`](ch_carstensworld_engagement.png) | carstensworld: engagement ratios vs views | carstensworld | `video_stats comments videos` | 54 |
| [`ch_carstensworld_growth.png`](ch_carstensworld_growth.png) | carstensworld: view trajectories of the most-sampled videos | carstensworld | `video_stats` | 7951 |
| [`ch_carstensworld_velocity.png`](ch_carstensworld_velocity.png) | carstensworld: view-rate distribution and decay shape | carstensworld | `video_stats` | 54 |
| [`ch_carstensworld_viewtail.png`](ch_carstensworld_viewtail.png) | carstensworld: view tail (CCDF) and Lorenz curve | carstensworld | `video_stats videos` | 54 |
| [`ch_ct3003_archive.png`](ch_ct3003_archive.png) | ct3003: uploads per month over the full archive | ct3003 | `videos` | 472 |
| [`ch_ct3003_cadence.png`](ch_ct3003_cadence.png) | ct3003: publishing weekday x hour heatmap | ct3003 | `videos` | 472 |
| [`ch_ct3003_duration.png`](ch_ct3003_duration.png) | ct3003: video-duration distribution | ct3003 | `videos` | 305 |
| [`ch_ct3003_edits.png`](ch_ct3003_edits.png) | ct3003: title/description/thumbnail edit history | ct3003 | `video_titles video_descriptions thumbnails video_variants` | 472 |
| [`ch_ct3003_engagement.png`](ch_ct3003_engagement.png) | ct3003: engagement ratios vs views | ct3003 | `video_stats comments videos` | 472 |
| [`ch_ct3003_growth.png`](ch_ct3003_growth.png) | ct3003: view trajectories of the most-sampled videos | ct3003 | `video_stats` | 11701 |
| [`ch_ct3003_velocity.png`](ch_ct3003_velocity.png) | ct3003: view-rate distribution and decay shape | ct3003 | `video_stats` | 472 |
| [`ch_ct3003_viewtail.png`](ch_ct3003_viewtail.png) | ct3003: view tail (CCDF) and Lorenz curve | ct3003 | `video_stats videos` | 472 |
| [`ch_haus_automation_archive.png`](ch_haus_automation_archive.png) | haus_automation: uploads per month over the full archive | haus_automation | `videos` | 608 |
| [`ch_haus_automation_cadence.png`](ch_haus_automation_cadence.png) | haus_automation: publishing weekday x hour heatmap | haus_automation | `videos` | 608 |
| [`ch_haus_automation_duration.png`](ch_haus_automation_duration.png) | haus_automation: video-duration distribution | haus_automation | `videos` | 502 |
| [`ch_haus_automation_edits.png`](ch_haus_automation_edits.png) | haus_automation: title/description/thumbnail edit history | haus_automation | `video_titles video_descriptions thumbnails video_variants` | 608 |
| [`ch_haus_automation_engagement.png`](ch_haus_automation_engagement.png) | haus_automation: engagement ratios vs views | haus_automation | `video_stats comments videos` | 608 |
| [`ch_haus_automation_growth.png`](ch_haus_automation_growth.png) | haus_automation: view trajectories of the most-sampled videos | haus_automation | `video_stats` | 7322 |
| [`ch_haus_automation_velocity.png`](ch_haus_automation_velocity.png) | haus_automation: view-rate distribution and decay shape | haus_automation | `video_stats` | 608 |
| [`ch_haus_automation_viewtail.png`](ch_haus_automation_viewtail.png) | haus_automation: view tail (CCDF) and Lorenz curve | haus_automation | `video_stats videos` | 608 |
| [`ch_it-ion_archive.png`](ch_it-ion_archive.png) | it-ion: uploads per month over the full archive | it-ion | `videos` | 615 |
| [`ch_it-ion_cadence.png`](ch_it-ion_cadence.png) | it-ion: publishing weekday x hour heatmap | it-ion | `videos` | 615 |
| [`ch_it-ion_duration.png`](ch_it-ion_duration.png) | it-ion: video-duration distribution | it-ion | `videos` | 597 |
| [`ch_it-ion_edits.png`](ch_it-ion_edits.png) | it-ion: title/description/thumbnail edit history | it-ion | `video_titles video_descriptions thumbnails video_variants` | 615 |
| [`ch_it-ion_engagement.png`](ch_it-ion_engagement.png) | it-ion: engagement ratios vs views | it-ion | `video_stats comments videos` | 615 |
| [`ch_it-ion_growth.png`](ch_it-ion_growth.png) | it-ion: view trajectories of the most-sampled videos | it-ion | `video_stats` | 11118 |
| [`ch_it-ion_velocity.png`](ch_it-ion_velocity.png) | it-ion: view-rate distribution and decay shape | it-ion | `video_stats` | 615 |
| [`ch_it-ion_viewtail.png`](ch_it-ion_viewtail.png) | it-ion: view tail (CCDF) and Lorenz curve | it-ion | `video_stats videos` | 615 |
| [`ch_it-ion_x_livestream_split.png`](ch_it-ion_x_livestream_split.png) | it-ion: median views, livestream archives vs. regular uploads | it-ion | `videos video_stats` | 615 |
| [`ch_jonas-TechThings_archive.png`](ch_jonas-TechThings_archive.png) | jonas-TechThings: uploads per month over the full archive | jonas-TechThings | `videos` | 33 |
| [`ch_jonas-TechThings_cadence.png`](ch_jonas-TechThings_cadence.png) | jonas-TechThings: publishing weekday x hour heatmap | jonas-TechThings | `videos` | 33 |
| [`ch_jonas-TechThings_duration.png`](ch_jonas-TechThings_duration.png) | jonas-TechThings: video-duration distribution | jonas-TechThings | `videos` | 32 |
| [`ch_jonas-TechThings_edits.png`](ch_jonas-TechThings_edits.png) | jonas-TechThings: title/description/thumbnail edit history | jonas-TechThings | `video_titles video_descriptions thumbnails video_variants` | 33 |
| [`ch_jonas-TechThings_engagement.png`](ch_jonas-TechThings_engagement.png) | jonas-TechThings: engagement ratios vs views | jonas-TechThings | `video_stats comments videos` | 33 |
| [`ch_jonas-TechThings_growth.png`](ch_jonas-TechThings_growth.png) | jonas-TechThings: view trajectories of the most-sampled videos | jonas-TechThings | `video_stats` | 4400 |
| [`ch_jonas-TechThings_velocity.png`](ch_jonas-TechThings_velocity.png) | jonas-TechThings: view-rate distribution and decay shape | jonas-TechThings | `video_stats` | 33 |
| [`ch_jonas-TechThings_viewtail.png`](ch_jonas-TechThings_viewtail.png) | jonas-TechThings: view tail (CCDF) and Lorenz curve | jonas-TechThings | `video_stats videos` | 33 |
| [`ch_marctestet_archive.png`](ch_marctestet_archive.png) | marctestet: uploads per month over the full archive | marctestet | `videos` | 347 |
| [`ch_marctestet_cadence.png`](ch_marctestet_cadence.png) | marctestet: publishing weekday x hour heatmap | marctestet | `videos` | 347 |
| [`ch_marctestet_duration.png`](ch_marctestet_duration.png) | marctestet: video-duration distribution | marctestet | `videos` | 293 |
| [`ch_marctestet_edits.png`](ch_marctestet_edits.png) | marctestet: title/description/thumbnail edit history | marctestet | `video_titles video_descriptions thumbnails video_variants` | 347 |
| [`ch_marctestet_engagement.png`](ch_marctestet_engagement.png) | marctestet: engagement ratios vs views | marctestet | `video_stats comments videos` | 347 |
| [`ch_marctestet_growth.png`](ch_marctestet_growth.png) | marctestet: view trajectories of the most-sampled videos | marctestet | `video_stats` | 10386 |
| [`ch_marctestet_velocity.png`](ch_marctestet_velocity.png) | marctestet: view-rate distribution and decay shape | marctestet | `video_stats` | 113 |
| [`ch_marctestet_viewtail.png`](ch_marctestet_viewtail.png) | marctestet: view tail (CCDF) and Lorenz curve | marctestet | `video_stats videos` | 347 |
| [`ch_meinesmartewelt_archive.png`](ch_meinesmartewelt_archive.png) | meinesmartewelt: uploads per month over the full archive | meinesmartewelt | `videos` | 245 |
| [`ch_meinesmartewelt_cadence.png`](ch_meinesmartewelt_cadence.png) | meinesmartewelt: publishing weekday x hour heatmap | meinesmartewelt | `videos` | 245 |
| [`ch_meinesmartewelt_duration.png`](ch_meinesmartewelt_duration.png) | meinesmartewelt: video-duration distribution | meinesmartewelt | `videos` | 108 |
| [`ch_meinesmartewelt_edits.png`](ch_meinesmartewelt_edits.png) | meinesmartewelt: title/description/thumbnail edit history | meinesmartewelt | `video_titles video_descriptions thumbnails video_variants` | 245 |
| [`ch_meinesmartewelt_engagement.png`](ch_meinesmartewelt_engagement.png) | meinesmartewelt: engagement ratios vs views | meinesmartewelt | `video_stats comments videos` | 243 |
| [`ch_meinesmartewelt_growth.png`](ch_meinesmartewelt_growth.png) | meinesmartewelt: view trajectories of the most-sampled videos | meinesmartewelt | `video_stats` | 9796 |
| [`ch_meinesmartewelt_velocity.png`](ch_meinesmartewelt_velocity.png) | meinesmartewelt: view-rate distribution and decay shape | meinesmartewelt | `video_stats` | 245 |
| [`ch_meinesmartewelt_viewtail.png`](ch_meinesmartewelt_viewtail.png) | meinesmartewelt: view tail (CCDF) and Lorenz curve | meinesmartewelt | `video_stats videos` | 243 |
| [`ch_niels-maseberg_archive.png`](ch_niels-maseberg_archive.png) | niels-maseberg: uploads per month over the full archive | niels-maseberg | `videos` | 9 |
| [`ch_niels-maseberg_edits.png`](ch_niels-maseberg_edits.png) | niels-maseberg: title/description/thumbnail edit history | niels-maseberg | `video_titles video_descriptions thumbnails video_variants` | 9 |
| [`ch_niels-maseberg_growth.png`](ch_niels-maseberg_growth.png) | niels-maseberg: view trajectories of the most-sampled videos | niels-maseberg | `video_stats` | 1886 |
| [`ch_pixeledi_archive.png`](ch_pixeledi_archive.png) | pixeledi: uploads per month over the full archive | pixeledi | `videos` | 2577 |
| [`ch_pixeledi_cadence.png`](ch_pixeledi_cadence.png) | pixeledi: publishing weekday x hour heatmap | pixeledi | `videos` | 2577 |
| [`ch_pixeledi_duration.png`](ch_pixeledi_duration.png) | pixeledi: video-duration distribution | pixeledi | `videos` | 508 |
| [`ch_pixeledi_edits.png`](ch_pixeledi_edits.png) | pixeledi: title/description/thumbnail edit history | pixeledi | `video_titles video_descriptions thumbnails video_variants` | 2577 |
| [`ch_pixeledi_engagement.png`](ch_pixeledi_engagement.png) | pixeledi: engagement ratios vs views | pixeledi | `video_stats comments videos` | 2563 |
| [`ch_pixeledi_growth.png`](ch_pixeledi_growth.png) | pixeledi: view trajectories of the most-sampled videos | pixeledi | `video_stats` | 17465 |
| [`ch_pixeledi_velocity.png`](ch_pixeledi_velocity.png) | pixeledi: view-rate distribution and decay shape | pixeledi | `video_stats` | 2215 |
| [`ch_pixeledi_viewtail.png`](ch_pixeledi_viewtail.png) | pixeledi: view tail (CCDF) and Lorenz curve | pixeledi | `video_stats videos` | 2563 |
| [`ch_pixeledi_x_thumbchurn.png`](ch_pixeledi_x_thumbchurn.png) | pixeledi: thumbnail-churn Hamming distance by resolution pair | pixeledi | `thumbnails video_variants` | 886 |
| [`ch_richardpolzer_archive.png`](ch_richardpolzer_archive.png) | richardpolzer: uploads per month over the full archive | richardpolzer | `videos` | 27 |
| [`ch_richardpolzer_cadence.png`](ch_richardpolzer_cadence.png) | richardpolzer: publishing weekday x hour heatmap | richardpolzer | `videos` | 27 |
| [`ch_richardpolzer_duration.png`](ch_richardpolzer_duration.png) | richardpolzer: video-duration distribution | richardpolzer | `videos` | 24 |
| [`ch_richardpolzer_edits.png`](ch_richardpolzer_edits.png) | richardpolzer: title/description/thumbnail edit history | richardpolzer | `video_titles video_descriptions thumbnails video_variants` | 27 |
| [`ch_richardpolzer_engagement.png`](ch_richardpolzer_engagement.png) | richardpolzer: engagement ratios vs views | richardpolzer | `video_stats comments videos` | 27 |
| [`ch_richardpolzer_growth.png`](ch_richardpolzer_growth.png) | richardpolzer: view trajectories of the most-sampled videos | richardpolzer | `video_stats` | 1828 |
| [`ch_richardpolzer_velocity.png`](ch_richardpolzer_velocity.png) | richardpolzer: view-rate distribution and decay shape | richardpolzer | `video_stats` | 27 |
| [`ch_richardpolzer_viewtail.png`](ch_richardpolzer_viewtail.png) | richardpolzer: view tail (CCDF) and Lorenz curve | richardpolzer | `video_stats videos` | 27 |
| [`ch_simon42_archive.png`](ch_simon42_archive.png) | simon42: uploads per month over the full archive | simon42 | `videos` | 380 |
| [`ch_simon42_cadence.png`](ch_simon42_cadence.png) | simon42: publishing weekday x hour heatmap | simon42 | `videos` | 380 |
| [`ch_simon42_duration.png`](ch_simon42_duration.png) | simon42: video-duration distribution | simon42 | `videos` | 299 |
| [`ch_simon42_edits.png`](ch_simon42_edits.png) | simon42: title/description/thumbnail edit history | simon42 | `video_titles video_descriptions thumbnails video_variants` | 380 |
| [`ch_simon42_engagement.png`](ch_simon42_engagement.png) | simon42: engagement ratios vs views | simon42 | `video_stats comments videos` | 380 |
| [`ch_simon42_growth.png`](ch_simon42_growth.png) | simon42: view trajectories of the most-sampled videos | simon42 | `video_stats` | 12394 |
| [`ch_simon42_velocity.png`](ch_simon42_velocity.png) | simon42: view-rate distribution and decay shape | simon42 | `video_stats` | 379 |
| [`ch_simon42_viewtail.png`](ch_simon42_viewtail.png) | simon42: view tail (CCDF) and Lorenz curve | simon42 | `video_stats videos` | 380 |
| [`ch_smarterathome_archive.png`](ch_smarterathome_archive.png) | smarterathome: uploads per month over the full archive | smarterathome | `videos` | 82 |
| [`ch_smarterathome_cadence.png`](ch_smarterathome_cadence.png) | smarterathome: publishing weekday x hour heatmap | smarterathome | `videos` | 82 |
| [`ch_smarterathome_duration.png`](ch_smarterathome_duration.png) | smarterathome: video-duration distribution | smarterathome | `videos` | 77 |
| [`ch_smarterathome_edits.png`](ch_smarterathome_edits.png) | smarterathome: title/description/thumbnail edit history | smarterathome | `video_titles video_descriptions thumbnails video_variants` | 82 |
| [`ch_smarterathome_engagement.png`](ch_smarterathome_engagement.png) | smarterathome: engagement ratios vs views | smarterathome | `video_stats comments videos` | 82 |
| [`ch_smarterathome_growth.png`](ch_smarterathome_growth.png) | smarterathome: view trajectories of the most-sampled videos | smarterathome | `video_stats` | 2330 |
| [`ch_smarterathome_velocity.png`](ch_smarterathome_velocity.png) | smarterathome: view-rate distribution and decay shape | smarterathome | `video_stats` | 82 |
| [`ch_smarterathome_viewtail.png`](ch_smarterathome_viewtail.png) | smarterathome: view tail (CCDF) and Lorenz curve | smarterathome | `video_stats videos` | 82 |
| [`ch_smarterathome_x_livestream_split.png`](ch_smarterathome_x_livestream_split.png) | smarterathome: median views, livestream archives vs. regular uploads | smarterathome | `videos video_stats` | 82 |
| [`ch_smarterkram_archive.png`](ch_smarterkram_archive.png) | smarterkram: uploads per month over the full archive | smarterkram | `videos` | 145 |
| [`ch_smarterkram_cadence.png`](ch_smarterkram_cadence.png) | smarterkram: publishing weekday x hour heatmap | smarterkram | `videos` | 145 |
| [`ch_smarterkram_duration.png`](ch_smarterkram_duration.png) | smarterkram: video-duration distribution | smarterkram | `videos` | 130 |
| [`ch_smarterkram_edits.png`](ch_smarterkram_edits.png) | smarterkram: title/description/thumbnail edit history | smarterkram | `video_titles video_descriptions thumbnails video_variants` | 145 |
| [`ch_smarterkram_engagement.png`](ch_smarterkram_engagement.png) | smarterkram: engagement ratios vs views | smarterkram | `video_stats comments videos` | 144 |
| [`ch_smarterkram_growth.png`](ch_smarterkram_growth.png) | smarterkram: view trajectories of the most-sampled videos | smarterkram | `video_stats` | 13589 |
| [`ch_smarterkram_velocity.png`](ch_smarterkram_velocity.png) | smarterkram: view-rate distribution and decay shape | smarterkram | `video_stats` | 145 |
| [`ch_smarterkram_viewtail.png`](ch_smarterkram_viewtail.png) | smarterkram: view tail (CCDF) and Lorenz curve | smarterkram | `video_stats videos` | 144 |
| [`ch_smarthome_more_archive.png`](ch_smarthome_more_archive.png) | smarthome_more: uploads per month over the full archive | smarthome_more | `videos` | 133 |
| [`ch_smarthome_more_cadence.png`](ch_smarthome_more_cadence.png) | smarthome_more: publishing weekday x hour heatmap | smarthome_more | `videos` | 133 |
| [`ch_smarthome_more_duration.png`](ch_smarthome_more_duration.png) | smarthome_more: video-duration distribution | smarthome_more | `videos` | 131 |
| [`ch_smarthome_more_edits.png`](ch_smarthome_more_edits.png) | smarthome_more: title/description/thumbnail edit history | smarthome_more | `video_titles video_descriptions thumbnails video_variants` | 133 |
| [`ch_smarthome_more_engagement.png`](ch_smarthome_more_engagement.png) | smarthome_more: engagement ratios vs views | smarthome_more | `video_stats comments videos` | 133 |
| [`ch_smarthome_more_growth.png`](ch_smarthome_more_growth.png) | smarthome_more: view trajectories of the most-sampled videos | smarthome_more | `video_stats` | 4103 |
| [`ch_smarthome_more_velocity.png`](ch_smarthome_more_velocity.png) | smarthome_more: view-rate distribution and decay shape | smarthome_more | `video_stats` | 133 |
| [`ch_smarthome_more_viewtail.png`](ch_smarthome_more_viewtail.png) | smarthome_more: view tail (CCDF) and Lorenz curve | smarthome_more | `video_stats videos` | 133 |
| [`ch_smarthomefox9323_archive.png`](ch_smarthomefox9323_archive.png) | smarthomefox9323: uploads per month over the full archive | smarthomefox9323 | `videos` | 929 |
| [`ch_smarthomefox9323_cadence.png`](ch_smarthomefox9323_cadence.png) | smarthomefox9323: publishing weekday x hour heatmap | smarthomefox9323 | `videos` | 929 |
| [`ch_smarthomefox9323_duration.png`](ch_smarthomefox9323_duration.png) | smarthomefox9323: video-duration distribution | smarthomefox9323 | `videos` | 351 |
| [`ch_smarthomefox9323_edits.png`](ch_smarthomefox9323_edits.png) | smarthomefox9323: title/description/thumbnail edit history | smarthomefox9323 | `video_titles video_descriptions thumbnails video_variants` | 929 |
| [`ch_smarthomefox9323_engagement.png`](ch_smarthomefox9323_engagement.png) | smarthomefox9323: engagement ratios vs views | smarthomefox9323 | `video_stats comments videos` | 929 |
| [`ch_smarthomefox9323_growth.png`](ch_smarthomefox9323_growth.png) | smarthomefox9323: view trajectories of the most-sampled videos | smarthomefox9323 | `video_stats` | 8235 |
| [`ch_smarthomefox9323_velocity.png`](ch_smarthomefox9323_velocity.png) | smarthomefox9323: view-rate distribution and decay shape | smarthomefox9323 | `video_stats` | 632 |
| [`ch_smarthomefox9323_viewtail.png`](ch_smarthomefox9323_viewtail.png) | smarthomefox9323: view tail (CCDF) and Lorenz curve | smarthomefox9323 | `video_stats videos` | 929 |
| [`ch_smarthomefox9323_x_commentcoverage.png`](ch_smarthomefox9323_x_commentcoverage.png) | smarthomefox9323: comment fetch-coverage by video type and date | smarthomefox9323 | `comments_meta videos` | 929 |
| [`ch_smarthuette_archive.png`](ch_smarthuette_archive.png) | smarthuette: uploads per month over the full archive | smarthuette | `videos` | 37 |
| [`ch_smarthuette_cadence.png`](ch_smarthuette_cadence.png) | smarthuette: publishing weekday x hour heatmap | smarthuette | `videos` | 37 |
| [`ch_smarthuette_duration.png`](ch_smarthuette_duration.png) | smarthuette: video-duration distribution | smarthuette | `videos` | 37 |
| [`ch_smarthuette_edits.png`](ch_smarthuette_edits.png) | smarthuette: title/description/thumbnail edit history | smarthuette | `video_titles video_descriptions thumbnails video_variants` | 37 |
| [`ch_smarthuette_engagement.png`](ch_smarthuette_engagement.png) | smarthuette: engagement ratios vs views | smarthuette | `video_stats comments videos` | 36 |
| [`ch_smarthuette_growth.png`](ch_smarthuette_growth.png) | smarthuette: view trajectories of the most-sampled videos | smarthuette | `video_stats` | 3947 |
| [`ch_smarthuette_velocity.png`](ch_smarthuette_velocity.png) | smarthuette: view-rate distribution and decay shape | smarthuette | `video_stats` | 37 |
| [`ch_smarthuette_viewtail.png`](ch_smarthuette_viewtail.png) | smarthuette: view tail (CCDF) and Lorenz curve | smarthuette | `video_stats videos` | 36 |
| [`ch_smartlivenet_archive.png`](ch_smartlivenet_archive.png) | smartlivenet: uploads per month over the full archive | smartlivenet | `videos` | 416 |
| [`ch_smartlivenet_cadence.png`](ch_smartlivenet_cadence.png) | smartlivenet: publishing weekday x hour heatmap | smartlivenet | `videos` | 416 |
| [`ch_smartlivenet_duration.png`](ch_smartlivenet_duration.png) | smartlivenet: video-duration distribution | smartlivenet | `videos` | 340 |
| [`ch_smartlivenet_edits.png`](ch_smartlivenet_edits.png) | smartlivenet: title/description/thumbnail edit history | smartlivenet | `video_titles video_descriptions thumbnails video_variants` | 416 |
| [`ch_smartlivenet_engagement.png`](ch_smartlivenet_engagement.png) | smartlivenet: engagement ratios vs views | smartlivenet | `video_stats comments videos` | 416 |
| [`ch_smartlivenet_growth.png`](ch_smartlivenet_growth.png) | smartlivenet: view trajectories of the most-sampled videos | smartlivenet | `video_stats` | 9331 |
| [`ch_smartlivenet_velocity.png`](ch_smartlivenet_velocity.png) | smartlivenet: view-rate distribution and decay shape | smartlivenet | `video_stats` | 416 |
| [`ch_smartlivenet_viewtail.png`](ch_smartlivenet_viewtail.png) | smartlivenet: view tail (CCDF) and Lorenz curve | smartlivenet | `video_stats videos` | 416 |
| [`ch_smartrev_archive.png`](ch_smartrev_archive.png) | smartrev: uploads per month over the full archive | smartrev | `videos` | 725 |
| [`ch_smartrev_cadence.png`](ch_smartrev_cadence.png) | smartrev: publishing weekday x hour heatmap | smartrev | `videos` | 725 |
| [`ch_smartrev_duration.png`](ch_smartrev_duration.png) | smartrev: video-duration distribution | smartrev | `videos` | 658 |
| [`ch_smartrev_edits.png`](ch_smartrev_edits.png) | smartrev: title/description/thumbnail edit history | smartrev | `video_titles video_descriptions thumbnails video_variants` | 725 |
| [`ch_smartrev_engagement.png`](ch_smartrev_engagement.png) | smartrev: engagement ratios vs views | smartrev | `video_stats comments videos` | 722 |
| [`ch_smartrev_growth.png`](ch_smartrev_growth.png) | smartrev: view trajectories of the most-sampled videos | smartrev | `video_stats` | 11526 |
| [`ch_smartrev_velocity.png`](ch_smartrev_velocity.png) | smartrev: view-rate distribution and decay shape | smartrev | `video_stats` | 725 |
| [`ch_smartrev_viewtail.png`](ch_smartrev_viewtail.png) | smartrev: view tail (CCDF) and Lorenz curve | smartrev | `video_stats videos` | 722 |
| [`ch_smattex-smarthome_archive.png`](ch_smattex-smarthome_archive.png) | smattex-smarthome: uploads per month over the full archive | smattex-smarthome | `videos` | 375 |
| [`ch_smattex-smarthome_cadence.png`](ch_smattex-smarthome_cadence.png) | smattex-smarthome: publishing weekday x hour heatmap | smattex-smarthome | `videos` | 375 |
| [`ch_smattex-smarthome_duration.png`](ch_smattex-smarthome_duration.png) | smattex-smarthome: video-duration distribution | smattex-smarthome | `videos` | 76 |
| [`ch_smattex-smarthome_edits.png`](ch_smattex-smarthome_edits.png) | smattex-smarthome: title/description/thumbnail edit history | smattex-smarthome | `video_titles video_descriptions thumbnails video_variants` | 375 |
| [`ch_smattex-smarthome_engagement.png`](ch_smattex-smarthome_engagement.png) | smattex-smarthome: engagement ratios vs views | smattex-smarthome | `video_stats comments videos` | 375 |
| [`ch_smattex-smarthome_growth.png`](ch_smattex-smarthome_growth.png) | smattex-smarthome: view trajectories of the most-sampled videos | smattex-smarthome | `video_stats` | 8922 |
| [`ch_smattex-smarthome_velocity.png`](ch_smattex-smarthome_velocity.png) | smattex-smarthome: view-rate distribution and decay shape | smattex-smarthome | `video_stats` | 374 |
| [`ch_smattex-smarthome_viewtail.png`](ch_smattex-smarthome_viewtail.png) | smattex-smarthome: view tail (CCDF) and Lorenz curve | smattex-smarthome | `video_stats videos` | 375 |
| [`ch_smattex-smarthome_x_commentcoverage.png`](ch_smattex-smarthome_x_commentcoverage.png) | smattex-smarthome: comment fetch-coverage by video type and date | smattex-smarthome | `comments_meta videos` | 375 |
| [`ch_spielundzeug_archive.png`](ch_spielundzeug_archive.png) | spielundzeug: uploads per month over the full archive | spielundzeug | `videos` | 698 |
| [`ch_spielundzeug_cadence.png`](ch_spielundzeug_cadence.png) | spielundzeug: publishing weekday x hour heatmap | spielundzeug | `videos` | 698 |
| [`ch_spielundzeug_duration.png`](ch_spielundzeug_duration.png) | spielundzeug: video-duration distribution | spielundzeug | `videos` | 629 |
| [`ch_spielundzeug_edits.png`](ch_spielundzeug_edits.png) | spielundzeug: title/description/thumbnail edit history | spielundzeug | `video_titles video_descriptions thumbnails video_variants` | 698 |
| [`ch_spielundzeug_engagement.png`](ch_spielundzeug_engagement.png) | spielundzeug: engagement ratios vs views | spielundzeug | `video_stats comments videos` | 652 |
| [`ch_spielundzeug_growth.png`](ch_spielundzeug_growth.png) | spielundzeug: view trajectories of the most-sampled videos | spielundzeug | `video_stats` | 12098 |
| [`ch_spielundzeug_velocity.png`](ch_spielundzeug_velocity.png) | spielundzeug: view-rate distribution and decay shape | spielundzeug | `video_stats` | 696 |
| [`ch_spielundzeug_viewtail.png`](ch_spielundzeug_viewtail.png) | spielundzeug: view tail (CCDF) and Lorenz curve | spielundzeug | `video_stats videos` | 652 |
| [`ch_steckerchecker_archive.png`](ch_steckerchecker_archive.png) | steckerchecker: uploads per month over the full archive | steckerchecker | `videos` | 186 |
| [`ch_steckerchecker_cadence.png`](ch_steckerchecker_cadence.png) | steckerchecker: publishing weekday x hour heatmap | steckerchecker | `videos` | 186 |
| [`ch_steckerchecker_duration.png`](ch_steckerchecker_duration.png) | steckerchecker: video-duration distribution | steckerchecker | `videos` | 159 |
| [`ch_steckerchecker_edits.png`](ch_steckerchecker_edits.png) | steckerchecker: title/description/thumbnail edit history | steckerchecker | `video_titles video_descriptions thumbnails video_variants` | 186 |
| [`ch_steckerchecker_engagement.png`](ch_steckerchecker_engagement.png) | steckerchecker: engagement ratios vs views | steckerchecker | `video_stats comments videos` | 186 |
| [`ch_steckerchecker_growth.png`](ch_steckerchecker_growth.png) | steckerchecker: view trajectories of the most-sampled videos | steckerchecker | `video_stats` | 9325 |
| [`ch_steckerchecker_velocity.png`](ch_steckerchecker_velocity.png) | steckerchecker: view-rate distribution and decay shape | steckerchecker | `video_stats` | 186 |
| [`ch_steckerchecker_viewtail.png`](ch_steckerchecker_viewtail.png) | steckerchecker: view tail (CCDF) and Lorenz curve | steckerchecker | `video_stats videos` | 186 |
| [`ch_steckerchecker_x_commentcoverage.png`](ch_steckerchecker_x_commentcoverage.png) | steckerchecker: comment fetch-coverage by video type and date | steckerchecker | `comments_meta videos` | 186 |
| [`ch_tech_sweety_archive.png`](ch_tech_sweety_archive.png) | tech_sweety: uploads per month over the full archive | tech_sweety | `videos` | 128 |
| [`ch_tech_sweety_cadence.png`](ch_tech_sweety_cadence.png) | tech_sweety: publishing weekday x hour heatmap | tech_sweety | `videos` | 128 |
| [`ch_tech_sweety_duration.png`](ch_tech_sweety_duration.png) | tech_sweety: video-duration distribution | tech_sweety | `videos` | 91 |
| [`ch_tech_sweety_edits.png`](ch_tech_sweety_edits.png) | tech_sweety: title/description/thumbnail edit history | tech_sweety | `video_titles video_descriptions thumbnails video_variants` | 128 |
| [`ch_tech_sweety_engagement.png`](ch_tech_sweety_engagement.png) | tech_sweety: engagement ratios vs views | tech_sweety | `video_stats comments videos` | 128 |
| [`ch_tech_sweety_growth.png`](ch_tech_sweety_growth.png) | tech_sweety: view trajectories of the most-sampled videos | tech_sweety | `video_stats` | 5373 |
| [`ch_tech_sweety_velocity.png`](ch_tech_sweety_velocity.png) | tech_sweety: view-rate distribution and decay shape | tech_sweety | `video_stats` | 69 |
| [`ch_tech_sweety_viewtail.png`](ch_tech_sweety_viewtail.png) | tech_sweety: view tail (CCDF) and Lorenz curve | tech_sweety | `video_stats videos` | 128 |
| [`ch_technikinside_archive.png`](ch_technikinside_archive.png) | technikinside: uploads per month over the full archive | technikinside | `videos` | 186 |
| [`ch_technikinside_cadence.png`](ch_technikinside_cadence.png) | technikinside: publishing weekday x hour heatmap | technikinside | `videos` | 186 |
| [`ch_technikinside_duration.png`](ch_technikinside_duration.png) | technikinside: video-duration distribution | technikinside | `videos` | 149 |
| [`ch_technikinside_edits.png`](ch_technikinside_edits.png) | technikinside: title/description/thumbnail edit history | technikinside | `video_titles video_descriptions thumbnails video_variants` | 186 |
| [`ch_technikinside_engagement.png`](ch_technikinside_engagement.png) | technikinside: engagement ratios vs views | technikinside | `video_stats comments videos` | 186 |
| [`ch_technikinside_growth.png`](ch_technikinside_growth.png) | technikinside: view trajectories of the most-sampled videos | technikinside | `video_stats` | 7546 |
| [`ch_technikinside_velocity.png`](ch_technikinside_velocity.png) | technikinside: view-rate distribution and decay shape | technikinside | `video_stats` | 186 |
| [`ch_technikinside_viewtail.png`](ch_technikinside_viewtail.png) | technikinside: view tail (CCDF) and Lorenz curve | technikinside | `video_stats videos` | 186 |
| [`ch_technikinside_x_livestream_split.png`](ch_technikinside_x_livestream_split.png) | technikinside: median views, livestream archives vs. regular uploads | technikinside | `videos video_stats` | 186 |
| [`ch_tristanssmartesheim_archive.png`](ch_tristanssmartesheim_archive.png) | tristanssmartesheim: uploads per month over the full archive | tristanssmartesheim | `videos` | 300 |
| [`ch_tristanssmartesheim_cadence.png`](ch_tristanssmartesheim_cadence.png) | tristanssmartesheim: publishing weekday x hour heatmap | tristanssmartesheim | `videos` | 300 |
| [`ch_tristanssmartesheim_duration.png`](ch_tristanssmartesheim_duration.png) | tristanssmartesheim: video-duration distribution | tristanssmartesheim | `videos` | 207 |
| [`ch_tristanssmartesheim_edits.png`](ch_tristanssmartesheim_edits.png) | tristanssmartesheim: title/description/thumbnail edit history | tristanssmartesheim | `video_titles video_descriptions thumbnails video_variants` | 300 |
| [`ch_tristanssmartesheim_engagement.png`](ch_tristanssmartesheim_engagement.png) | tristanssmartesheim: engagement ratios vs views | tristanssmartesheim | `video_stats comments videos` | 300 |
| [`ch_tristanssmartesheim_growth.png`](ch_tristanssmartesheim_growth.png) | tristanssmartesheim: view trajectories of the most-sampled videos | tristanssmartesheim | `video_stats` | 7849 |
| [`ch_tristanssmartesheim_velocity.png`](ch_tristanssmartesheim_velocity.png) | tristanssmartesheim: view-rate distribution and decay shape | tristanssmartesheim | `video_stats` | 300 |
| [`ch_tristanssmartesheim_viewtail.png`](ch_tristanssmartesheim_viewtail.png) | tristanssmartesheim: view tail (CCDF) and Lorenz curve | tristanssmartesheim | `video_stats videos` | 300 |
| [`ch_verdrahtet_archive.png`](ch_verdrahtet_archive.png) | verdrahtet: uploads per month over the full archive | verdrahtet | `videos` | 694 |
| [`ch_verdrahtet_cadence.png`](ch_verdrahtet_cadence.png) | verdrahtet: publishing weekday x hour heatmap | verdrahtet | `videos` | 694 |
| [`ch_verdrahtet_duration.png`](ch_verdrahtet_duration.png) | verdrahtet: video-duration distribution | verdrahtet | `videos` | 635 |
| [`ch_verdrahtet_edits.png`](ch_verdrahtet_edits.png) | verdrahtet: title/description/thumbnail edit history | verdrahtet | `video_titles video_descriptions thumbnails video_variants` | 694 |
| [`ch_verdrahtet_engagement.png`](ch_verdrahtet_engagement.png) | verdrahtet: engagement ratios vs views | verdrahtet | `video_stats comments videos` | 677 |
| [`ch_verdrahtet_growth.png`](ch_verdrahtet_growth.png) | verdrahtet: view trajectories of the most-sampled videos | verdrahtet | `video_stats` | 11442 |
| [`ch_verdrahtet_velocity.png`](ch_verdrahtet_velocity.png) | verdrahtet: view-rate distribution and decay shape | verdrahtet | `video_stats` | 694 |
| [`ch_verdrahtet_viewtail.png`](ch_verdrahtet_viewtail.png) | verdrahtet: view tail (CCDF) and Lorenz curve | verdrahtet | `video_stats videos` | 677 |

### forensics — 37 figures

| figure | title | scope | source tables | N |
|---|---|---|---|---:|
| [`b_cusum_smallmultiples.png`](b_cusum_smallmultiples.png) | CUSUM control charts on per-channel daily view growth | B-monotonicity | `video_stats videos` | 47 channels |
| [`b_decrements_calendar.png`](b_decrements_calendar.png) | View-count decrements per calendar day | B-monotonicity | `video_stats` | 36947 |
| [`b_decrements_gap_share.png`](b_decrements_gap_share.png) | Gap-straddling share: decrements vs all sample pairs | B-monotonicity | `video_stats` | 3704581 |
| [`b_decrements_waterfall.png`](b_decrements_waterfall.png) | Per-channel decrement budget (waterfall) | B-monotonicity | `video_stats videos channels` | 36947 |
| [`b_edit_lag_ecdf.png`](b_edit_lag_ecdf.png) | ECDF of edit lag since publish, by field | B-monotonicity | `video_titles video_descriptions thumbnails videos` | 885+541+4220 events |
| [`b_edits_per_video_hist.png`](b_edits_per_video_hist.png) | Distinct title / description count per edited video | B-monotonicity | `video_titles video_descriptions` | 611+467 videos |
| [`b_editvelocity_paired.png`](b_editvelocity_paired.png) | Paired view-velocity before/after title edits and thumbnail swaps | B-monotonicity | `video_stats video_titles thumbnails video_variants` | 406 |
| [`b_ewma_control_chart.png`](b_ewma_control_chart.png) | EWMA control chart on KleinesZuhause daily tracked-view growth | KleinesZuhause | `video_stats videos` | 93 |
| [`b_jumps_ceiling_scatter.png`](b_jumps_ceiling_scatter.png) | Delta-views/Delta-t vs sampling interval, ceiling violations highlighted | B-monotonicity | `video_stats videos` | 746958 |
| [`b_purged_provenance_subscribers.png`](b_purged_provenance_subscribers.png) | Subscriber readings in channel_stats_purged_20260619, by channel | B-monotonicity | `channel_stats_purged_20260619` | 193 |
| [`b_staircase_lagstep.png`](b_staircase_lagstep.png) | Lag (flat duration) vs step size at staircase cliffs | B-monotonicity | `video_stats` | 186872 |
| [`b_subs_vs_trackedviews_index.png`](b_subs_vs_trackedviews_index.png) | Subscribers vs tracked-video view sum, indexed (top-8 by video count) | B-monotonicity | `channel_stats video_stats videos` | 8 channels |
| [`b_subscriber_blandaltman.png`](b_subscriber_blandaltman.png) | Bland-Altman plot of successive channel_stats.subscribers samples | B-monotonicity | `channel_stats` | 2173 |
| [`b_subscriber_rounding_steps.png`](b_subscriber_rounding_steps.png) | Modal subscriber rounding step by magnitude bracket | B-monotonicity | `channel_stats` | 2173 |
| [`b_thumbnail_hamming_lagstep.png`](b_thumbnail_hamming_lagstep.png) | Lag vs Hamming-distance step size at thumbnail swaps | B-monotonicity | `thumbnails video_variants` | 3811 |
| [`b_zero_sentinel_by_channel.png`](b_zero_sentinel_by_channel.png) | Always-views=0 videos by channel (collector sentinel artefact) | B-monotonicity | `video_stats videos comments_meta transcripts` | 94 |
| [`e_bought_view_funnel.png`](e_bought_view_funnel.png) | Engagement-ratio-change funnel: per-interval likes/views delta vs. the video's sampling depth, with joint velocity-spike + ratio-collapse candidates marked | nan | `video_stats videos` | 3072472 |
| [`e_channel_overlap_expected.png`](e_channel_overlap_expected.png) | Observed vs. expected distinct-channel reach per commenting author (null: comments distributed across channels proportional to channel comment volume) | nan | `comments videos` | 201185 |
| [`e_dup_funnel.png`](e_dup_funnel.png) | Near-duplicate comment detection funnel: candidate generation (LSH) to verified pairs to cross-channel pairs | nan | `comments` | 556047 |
| [`e_engagement_raincloud_comments.png`](e_engagement_raincloud_comments.png) | Comments-per-view ratio by channel -- numerator is OUR comments_meta.total_fetched (fetch coverage), not YouTube's comment counter | top-15 channels by video count | `comments_meta video_stats videos` | 15045 |
| [`e_engagement_raincloud_likes.png`](e_engagement_raincloud_likes.png) | Likes-per-view distribution by channel (raincloud: half-violin + jittered points + median/IQR) | top-15 channels by video count | `video_stats videos` | 15045 |
| [`e_network_arc.png`](e_network_arc.png) | Cross-channel commenter-overlap arc diagram, arc height/opacity = Jaccard overlap, channels ordered by clustering (top-3 edges/channel) | nan | `comments videos` | 47 |
| [`e_network_chord.png`](e_network_chord.png) | Cross-channel commenter-overlap chord diagram, ribbon width/opacity = Jaccard overlap, channels placed by clustering order (top-3 edges/channel) | nan | `comments videos` | 47 |
| [`e_network_force.png`](e_network_force.png) | Cross-channel commenter-overlap network, force-directed layout (node size = distinct commenters, edge width = Jaccard overlap, top-3 edges/channel) | nan | `comments videos` | 47 |
| [`e_network_matrix.png`](e_network_matrix.png) | Cross-channel commenter-overlap adjacency matrix, full 47x47, rows/cols ordered by average-linkage clustering on 1-Jaccard distance | nan | `comments videos` | 47 |
| [`e_posting_hour_fingerprint.png`](e_posting_hour_fingerprint.png) | Comment first_seen_at hour-of-day histogram -- this is our poller's schedule, not when comments were actually posted (published_time_text has no exact time) | nan | `comments` | 802502 |
| [`e_retention_envelope.png`](e_retention_envelope.png) | Most-replayed (video_heatmap) shape envelope and flagged outlier examples: no-standout-moment (low peak concentration), single-spike, and no-intro-spike curves vs. the corpus median+IQR/90%-band | nan | `video_heatmap` | 1988 |
| [`e_retention_peak_position.png`](e_retention_peak_position.png) | Distribution of the bin position of each video's single largest most-replayed spike | nan | `video_heatmap` | 1988 |
| [`e_single_lifetime_share.png`](e_single_lifetime_share.png) | Per-channel share of comments from accounts with exactly one comment in the entire tracked corpus (top 15 channels by that share) | nan | `comments` | 802502 |
| [`e_sponsor_disclosure_mosaic.png`](e_sponsor_disclosure_mosaic.png) | Sponsor-segment (SponsorBlock + transcript) presence vs. description-text disclosure marker, corpus-level mosaic -- reported as an open question, not a verdict | nan | `video_ad_segments video_descriptions` | 785 |
| [`fx_zero_views_bug.png`](fx_zero_views_bug.png) | Collector bug: missing viewCount recorded as 0 (poll-stats.ts:18) | collector | `video_stats videos comments_meta transcripts` | 94 videos / 12,819 samples |
| [`xc_b1_decrement_rate_by_age.png`](xc_b1_decrement_rate_by_age.png) | Cross-check: is the <72h decrement concentration a density artefact of hot-tier 5-min polling, or a real per-observation-opportunity effect? | crosscheck | `video_stats videos` | pairs=3704581, decrements=36947 |
| [`xc_c2_halflife_vs_window.png`](xc_c2_halflife_vs_window.png) | Cross-check: window-length dependence of measured decay half-life (continuous-time refit) | crosscheck | `video_stats` | n=449 |
| [`xc_d1_brightness_collapse_crosscheck.png`](xc_d1_brightness_collapse_crosscheck.png) | Cross-check of Family D's brightness-views collapse via per-channel Spearman (no OLS regression) instead of partial-correlation FWL residualisation | crosscheck | `thumbnail_features videos video_stats` | videos=19315, channels=42 |
| [`xc_e1_shorts_shelf_check.png`](xc_e1_shorts_shelf_check.png) | Cross-check: ratio_after/ratio_before on big view-jump intervals, Shorts vs long-form | crosscheck | `video_stats videos` | Shorts=2880, long-form=8936 |
| [`xc_f2_faces_resolution_confound.png`](xc_f2_faces_resolution_confound.png) | Cross-check: does thumbnail resolution (which changed over the tracking window per the pixeledi finding) confound the reported face-count time trend? | crosscheck | `thumbnail_features videos` | n=19379 |
| [`xc_zerobug_alt_explanations.png`](xc_zerobug_alt_explanations.png) | Cross-check: do livestream, Shorts, or single-channel concentration explain the zero-views sentinel set better than a members-only hypothesis? | crosscheck | `videos` | n=94 |

### global — 98 figures

| figure | title | scope | source tables | N |
|---|---|---|---|---:|
| [`a_channel_first_digit_smallmult.png`](a_channel_first_digit_smallmult.png) | Per-channel first-digit deviation from Benford, views (n>=300 gate) | nan | `video_stats videos` | 25 channels |
| [`a_channel_mad_forest.png`](a_channel_mad_forest.png) | Forest plot: per-channel first-digit MAD with bootstrap CI and Nigrini conformity-band guides (close/acceptable/marginal) | nan | `video_stats videos` | 38211 |
| [`a_lastdigit_ecdf.png`](a_lastdigit_ecdf.png) | Last-digit cumulative distribution vs uniform 0-9 reference | nan | `video_stats channel_stats comments` | 357807 |
| [`a_mantissa_qqpp.png`](a_mantissa_qqpp.png) | Mantissa Q-Q and first-digit P-P plots vs Benford, all quantities | nan | `video_stats videos comments channel_stats` | 372938 |
| [`a_round_number_clustering.png`](a_round_number_clustering.png) | Excess mass at round-number multiples (10/100/1000/10000) vs neighbourhood baseline, by quantity | nan | `video_stats channel_stats comments` | 120986 |
| [`a_subscriber_digit_distinctness.png`](a_subscriber_digit_distinctness.png) | Fraction of distinct channel_stats.subscribers values that are exact multiples of 10/100/1000, by magnitude bin | nan | `channel_stats` | 1674 |
| [`c_acf_periodogram_corpus.png`](c_acf_periodogram_corpus.png) | ACF and Lomb-Scargle periodogram of the corpus daily view-rate | nan | `video_stats videos` | 104 valid days of 110 |
| [`c_cadence_dot_whisker.png`](c_cadence_dot_whisker.png) | Upload cadence per channel (median + IQR days between uploads) | nan | `videos channels` | 38 channels, window 2026-05-25..2026-09-12 |
| [`c_changepoint_edit_cooccurrence.png`](c_changepoint_edit_cooccurrence.png) | Population-level changepoint / edit-event co-occurrence test | nan | `video_stats video_titles thumbnails video_variants` | 55 |
| [`c_control_chart_ewma_smallmultiples.png`](c_control_chart_ewma_smallmultiples.png) | EWMA control charts, 12 channels with the most flagged days | nan | `video_stats videos` | 47 channels (gate >=30 valid days), showing top 12 |
| [`c_decay_aic_comparison.png`](c_decay_aic_comparison.png) | Exponential vs. power-law decay: AIC difference | nan | `video_stats` | 10666 |
| [`c_horizon_channel_viewrate.png`](c_horizon_channel_viewrate.png) | Per-channel daily view-rate (horizon chart) | nan | `video_stats videos channels` | 47 channels (gate: >=20 covered days) |
| [`c_km_global_time_to_n_views.png`](c_km_global_time_to_n_views.png) | Kaplan-Meier time-to-N-views, global | nan | `video_stats videos` | {1000: 1739, 10000: 1739, 100000: 1739} |
| [`c_km_smallmultiples_channel.png`](c_km_smallmultiples_channel.png) | Kaplan-Meier time-to-1000-views per channel | nan | `video_stats videos` | 12 channels (gate >=8 live-tracked videos) |
| [`c_lag_plot_showcase.png`](c_lag_plot_showcase.png) | Lag plot of daily view-velocity (one video) | E7gpStceynM | `video_stats` | 1 video, 60 days |
| [`c_periodogram_7d_strength_by_channel.png`](c_periodogram_7d_strength_by_channel.png) | Per-channel strength of the 7-day periodicity peak | nan | `video_stats videos` | 45 channels |
| [`c_phasespace_velocity_vs_views.png`](c_phasespace_velocity_vs_views.png) | Phase-space plot: velocity vs. cumulative views | E7gpStceynM | `video_stats` | 1 video, 60 days |
| [`c_polar_upload_rhythm.png`](c_polar_upload_rhythm.png) | Polar plot: upload rhythm by hour of day (UTC) | nan | `videos` | 2496 |
| [`c_recurrence_plot_showcase.png`](c_recurrence_plot_showcase.png) | Recurrence plot of daily view-velocity (one video) | E7gpStceynM | `video_stats` | 1 video, 60 days |
| [`c_ridgeline_halflife_by_channel.png`](c_ridgeline_halflife_by_channel.png) | Attention half-life distribution by channel | nan | `video_stats videos` | 7084 videos, 20 channels (gate: >=8 decay fits/channel) |
| [`c_smallmultiples_velocity.png`](c_smallmultiples_velocity.png) | Velocity curves for the 12 highest-coverage videos | nan | `video_stats` | 12 videos |
| [`c_weekday_hour_heatmap.png`](c_weekday_hour_heatmap.png) | Upload weekday x hour-of-day structure | nan | `videos` | 2496 |
| [`d_ab_uplift_per_test.png`](d_ab_uplift_per_test.png) | View-rate change (views/hour) before vs. after each decided video_variants rotation collapsed to one surviving bundle | nan | `video_variants video_stats video_titles` | 103 |
| [`d_clustermap_global_spearman.png`](d_clustermap_global_spearman.png) | Clustermap: global Spearman correlation matrix over the 14-variable video-level battery, average-linkage on 1-|rho| | nan | `video_stats videos video_titles thumbnail_features comments` | 22410 |
| [`d_did_ifa_week.png`](d_did_ifa_week.png) | Difference-in-differences: channels that ramped up uploads during the Sept 3-9 corpus-wide upload spike vs. channels that did not | nan | `video_stats videos` | 15 treated / 31 control channels |
| [`d_forest_partial_collapse.png`](d_forest_partial_collapse.png) | Forest plot: raw vs. partial Spearman correlation with views, 5 headline pairs, bootstrap 95% CIs | nan | `video_stats videos video_titles thumbnail_features comments transcripts` | see 50_partial_correlation.csv |
| [`d_funnel_channel_effect.png`](d_funnel_channel_effect.png) | Funnel plot: per-channel views~duration Spearman rho vs. channel N, against the pooled global effect | nan | `video_stats videos` | 42 channels |
| [`d_granger_out_links.png`](d_granger_out_links.png) | Channels most often 'Granger-precedes' another channel's daily view series, BH-FDR-significant pairs at lag=2 days | nan | `video_stats videos` | 2162 pairs tested |
| [`d_hexbin_density_views_duration.png`](d_hexbin_density_views_duration.png) | Views vs. duration: hexbin + density contour, all tracked videos with a duration | nan | `video_stats videos` | 15131 |
| [`d_its_matched_control.png`](d_its_matched_control.png) | Interrupted time series around title edits vs. age-matched never-edited controls | nan | `video_titles video_stats videos` | 48 |
| [`d_mosaic_tier_title_edit.png`](d_mosaic_tier_title_edit.png) | Mosaic plot: polling tier x whether a video's title was ever edited | nan | `videos video_titles` | 22410 |
| [`f1_channel_text_dendrogram_clustermap.png`](f1_channel_text_dendrogram_clustermap.png) | Channel text-similarity dendrogram + clustermap | nan | `transcripts` | 43 |
| [`f1_clickbait_caps_drift.png`](f1_clickbait_caps_drift.png) | ALL-CAPS ratio drift over time per channel | nan | `video_titles videos` | 43 |
| [`f1_clickbait_caps_small_multiples.png`](f1_clickbait_caps_small_multiples.png) | ALL-CAPS ratio by month, 6 largest channels | nan | `video_titles videos` | 10060 |
| [`f1_clickbait_parallel_coords.png`](f1_clickbait_parallel_coords.png) | Clickbait-marker profile per channel, parallel coordinates | nan | `video_titles videos` | 43 |
| [`f1_heaps_beta_per_channel.png`](f1_heaps_beta_per_channel.png) | Heaps' law exponent per channel | nan | `video_titles videos` | 43 |
| [`f1_heaps_global.png`](f1_heaps_global.png) | Heaps' law on the global title corpus | nan | `video_titles videos` | 195641 |
| [`f1_mtld_per_channel.png`](f1_mtld_per_channel.png) | Lexical diversity (MTLD) per channel | nan | `transcripts` | 12171 |
| [`f1_nmf_k_selection.png`](f1_nmf_k_selection.png) | NMF k selection: reconstruction error and topic distinctness | nan | `transcripts` | 12233 |
| [`f1_nmf_topic_streamgraph.png`](f1_nmf_topic_streamgraph.png) | NMF topic share over time, k=12, streamgraph | nan | `transcripts` | 12233 |
| [`f1_nmf_topic_top_words.png`](f1_nmf_topic_top_words.png) | Top words per NMF topic (k=12), 8 largest topics | nan | `transcripts` | 12233 |
| [`f1_self_similarity_per_channel.png`](f1_self_similarity_per_channel.png) | Cross-video self-similarity per channel | nan | `transcripts` | 12171 |
| [`f1_speaking_rate_drift_small_multiples.png`](f1_speaking_rate_drift_small_multiples.png) | Speaking-rate drift by month, 6 largest channels | nan | `transcripts` | 4677 |
| [`f1_speaking_rate_global_hist.png`](f1_speaking_rate_global_hist.png) | Speaking-rate distribution, all channels pooled | nan | `transcripts` | 11562 |
| [`f1_speaking_rate_per_channel.png`](f1_speaking_rate_per_channel.png) | Median speaking rate per channel | nan | `transcripts` | 11502 |
| [`f1_sponsor_position_per_channel.png`](f1_sponsor_position_per_channel.png) | Sponsor-read position within the video, per channel | nan | `transcripts` | 1828 |
| [`f1_sponsor_position_vs_sponsorblock.png`](f1_sponsor_position_vs_sponsorblock.png) | Sponsor position: transcript method vs SponsorBlock | nan | `transcripts video_ad_segments` | 1863 transcript hits + 272 sponsorblock rows |
| [`f1_term_share_small_multiples.png`](f1_term_share_small_multiples.png) | Term share of titles by month, per term | nan | `video_titles videos` | 22410 |
| [`f1_term_streamgraph.png`](f1_term_streamgraph.png) | Ecosystem/AI term share over time, streamgraph | nan | `video_titles videos` | 22410 |
| [`f1_title_category_marimekko.png`](f1_title_category_marimekko.png) | Title category mix per channel (marimekko) | nan | `video_titles videos` | 17880 |
| [`f1_title_category_treemap.png`](f1_title_category_treemap.png) | Title structural-category composition, treemap | nan | `video_titles videos` | 22410 |
| [`f1_title_edit_before_after.png`](f1_title_edit_before_after.png) | Title edits: linguistic change, before vs after | nan | `video_titles video_variants` | 497 |
| [`f1_title_edit_rate_per_channel.png`](f1_title_edit_rate_per_channel.png) | Title-edit rate per channel | nan | `video_titles video_variants videos` | 22334 |
| [`f1_vocab_turnover_per_channel.png`](f1_vocab_turnover_per_channel.png) | Title vocabulary turnover per channel | nan | `video_titles videos` | 703 |
| [`f1_zipf_exponent_per_channel.png`](f1_zipf_exponent_per_channel.png) | Title-word Zipf exponent per channel | nan | `video_titles videos` | 43 |
| [`f1_zipf_rankfreq_small_multiples.png`](f1_zipf_rankfreq_small_multiples.png) | Rank-frequency log-log, 6 largest channels | nan | `video_titles videos` | 10060 |
| [`f2_heatmap_clustermap_channels.png`](f2_heatmap_clustermap_channels.png) | Channels clustered by their mean retention-heatmap shape (dendrogram + clustermap) | nan | `video_heatmap videos` | 25 channels / 1952 videos |
| [`f2_heatmap_kmeans_small_multiples.png`](f2_heatmap_kmeans_small_multiples.png) | Retention-heatmap shape clusters (k-means, k=3) -- small multiples with cluster mean | nan | `video_heatmap` | 1988 |
| [`f2_music_top_artists.png`](f2_music_top_artists.png) | Most-recurring credited music artists in video_music (small-N, capture-biased) | nan | `video_music` | 253 |
| [`f2_phash_hamming_distribution.png`](f2_phash_hamming_distribution.png) | Distribution of pairwise phash Hamming distances vs. a permutation null -- the corpus is too visually homogeneous for a naive 'statistical excess' threshold to give a workable duplicate count (see dead_ends.md) | nan | `thumbnails` | 19379 thumbnails / 187763131 pairs |
| [`f2_phash_lowdetail_check.png`](f2_phash_lowdetail_check.png) | Exact-phash-duplicate thumbnails skew low-contrast -- consistent with flat/dark images being more collision-prone, alongside genuine template reuse | nan | `thumbnails thumbnail_features` | 1978+17401 |
| [`f2_ridgeline_busyness_format.png`](f2_ridgeline_busyness_format.png) | Thumbnail busyness by format group (ridgeline KDE) | grp_format | `thumbnail_features videos` | 19379 |
| [`f2_storyboard_duration_bland_altman.png`](f2_storyboard_duration_bland_altman.png) | Storyboard-implied duration (total_frames x interval_ms) agrees with videos.duration_s to within a small, systematic quantization bias | nan | `video_storyboard videos` | 1174 |
| [`f2_thumb_features_vs_views.png`](f2_thumb_features_vs_views.png) | Thumbnail pixel features vs. views: uncontrolled correlation vs. [observational+controls] partial correlation (channel fixed effects + video age) | nan | `thumbnail_features videos video_stats` | 19286 |
| [`g_blackout_detail.png`](g_blackout_detail.png) | video_stats hourly throughput around the 207h blackout | collector | `video_stats` | 271645 |
| [`g_blackout_recovery.png`](g_blackout_recovery.png) | Post-blackout throughput recovery curve | collector | `video_stats` | 206012 |
| [`g_calendar_channel_stats.png`](g_calendar_channel_stats.png) | channel_stats — rows/day by observation timestamp (observed_at) | collector | `channel_stats` | 1026109 |
| [`g_calendar_comments.png`](g_calendar_comments.png) | comments — rows/day by observation timestamp (first_seen_at) | collector | `comments` | 802502 |
| [`g_calendar_thumbnails.png`](g_calendar_thumbnails.png) | thumbnails — rows/day by observation timestamp (first_seen_at) | collector | `thumbnails` | 23599 |
| [`g_calendar_transcripts.png`](g_calendar_transcripts.png) | transcripts — rows/day by observation timestamp (fetched_at) | collector | `transcripts` | 22407 |
| [`g_calendar_video_stats.png`](g_calendar_video_stats.png) | video_stats — rows/day by observation timestamp (observed_at) | collector | `video_stats` | 3779942 |
| [`g_channel_coverage_fraction.png`](g_channel_coverage_fraction.png) | Per-channel share of tracked days with at least one video_stats sample | collector | `video_stats channels` | 47 |
| [`g_channel_coverage_smallmult.png`](g_channel_coverage_smallmult.png) | Per-channel daily coverage since onboarding, small multiples (horizon-style) | collector | `video_stats videos channels` | 3779942 |
| [`g_channel_posts_published_text.png`](g_channel_posts_published_text.png) | channel_posts published_text distribution (relative-time strings) | collector | `channel_posts` | 437 |
| [`g_coverage_vs_cadence.png`](g_coverage_vs_cadence.png) | Per-channel coverage fraction vs upload cadence, bubble size = video count | collector | `video_stats videos channels` | 47 |
| [`g_hourly_overview.png`](g_hourly_overview.png) | Hourly video_stats throughput and likes-NULL rate, full window | collector | `video_stats` | 3779942 |
| [`g_kiosk_bullet_players.png`](g_kiosk_bullet_players.png) | Bullet-style chart: per-player play count vs distinct games tried | kiosk | `kiosk_scores kiosk_players` | 5 |
| [`g_kiosk_session_rug.png`](g_kiosk_session_rug.png) | Kiosk plays on the observation timeline (rug plot, coloured by game) | kiosk | `kiosk_scores` | 42 |
| [`g_kiosk_waffle_games.png`](g_kiosk_waffle_games.png) | Waffle chart: kiosk_scores rows by game | kiosk | `kiosk_scores` | 42 |
| [`g_kiosk_waffle_seen.png`](g_kiosk_waffle_seen.png) | Waffle chart: kiosk_seen rows by game (items shown, not just scored plays) | kiosk | `kiosk_seen` | 343 |
| [`g_likes_null_vs_throughput.png`](g_likes_null_vs_throughput.png) | likes-NULL rate (/next failure proxy) vs hourly throughput, non-gap hours | collector | `video_stats` | 2024 |
| [`g_orphan_tables_staleness.png`](g_orphan_tables_staleness.png) | analysis_* cache tables: generated_at span and corpus coverage | collector | `analysis_video analysis_channel analysis_comments_channel analysis_comments_video analysis_llm_video analysis_llm_sponsor analysis_network comments_meta` | 38457 |
| [`g_rampup_detail.png`](g_rampup_detail.png) | video_stats hourly throughput during the onboarding ramp-up | collector | `video_stats channels` | 154840 |
| [`g_tier_cadence_ecdf.png`](g_tier_cadence_ecdf.png) | Inter-sample interval ECDF per tier vs its target cadence (gap-masked) | collector | `video_stats videos` | 3274800 |
| [`g_tier_sample_waterfall.png`](g_tier_sample_waterfall.png) | video_stats sample-count waterfall by tier (current videos.tier) | collector | `video_stats videos` | 3779942 |
| [`g_tier_staleness.png`](g_tier_staleness.png) | Stored tier vs age-implied tier per video, by stored tier | collector | `videos` | 22410 |
| [`gl_archive_vs_window.png`](gl_archive_vs_window.png) | Corpus publication history vs the 110-day observation window | nan | `videos` | 22410 |
| [`gl_collector_pulse.png`](gl_collector_pulse.png) | Daily video_stats throughput with flagged coverage gaps shaded | nan | `video_stats` | 3779942 |
| [`gl_delivery_shape.png`](gl_delivery_shape.png) | Per-channel view-delivery shape (drip-delivery screen) with format control | nan | `video_stats videos channels` | 1388 videos observed from publication; 260 long-form |
| [`gl_delivery_shape_pervideo.png`](gl_delivery_shape_pervideo.png) | Per-video view-delivery shape: persistence and linearity, long-form only | nan | `video_stats videos channels` | 260 long-form videos observed from publication |
| [`gl_ecdf_by_group.png`](gl_ecdf_by_group.png) | Step-ECDF of views, faceted by a-priori channel group | nan | `video_stats videos channels` | 22410 |
| [`gl_gini_forest.png`](gl_gini_forest.png) | Dot-and-whisker: within-channel view Gini with 95% bootstrap CIs | nan | `video_stats videos` | 22239 |
| [`gl_inequality.png`](gl_inequality.png) | Global view concentration: CCDF and Lorenz curve with bootstrap CI | nan | `video_stats videos` | 22315 |
| [`gl_marimekko_format.png`](gl_marimekko_format.png) | Marimekko: format mix (long-form / Shorts / livestream) by channel | nan | `videos` | 19292 |
| [`gl_sampling_bias.png`](gl_sampling_bias.png) | Sampling density vs video age, and samples per video by tier | nan | `video_stats videos` | 22410 |
| [`gl_sunburst_composition.png`](gl_sunburst_composition.png) | Sunburst: corpus composition by subscriber bracket, channel and format | nan | `videos channels channel_stats` | 22410 |
| [`gl_treemap_videos.png`](gl_treemap_videos.png) | Treemap: tracked videos per channel | nan | `videos channels` | 22410 |
| [`gl_waffle_composition.png`](gl_waffle_composition.png) | Waffle: corpus composition by format and by polling tier | nan | `videos` | 22410 |

### group — 33 figures

| figure | title | scope | source tables | N |
|---|---|---|---|---:|
| [`a_mad_heatmap_groups.png`](a_mad_heatmap_groups.png) | First-digit MAD heatmap across all six a-priori group dimensions | nan | `video_stats videos comments channel_stats` | varies per cell, see table |
| [`c_km_by_size_bracket.png`](c_km_by_size_bracket.png) | Kaplan-Meier time-to-1000-views by channel size bracket | grp_size | `video_stats videos channels` | 1739 videos across 5 brackets (gate >=15/bracket) |
| [`f1_nmf_topic_share_by_group.png`](f1_nmf_topic_share_by_group.png) | Top-5-topic share by a-priori group | nan | `transcripts` | 12233 |
| [`f1_zipf_exponent_per_group.png`](f1_zipf_exponent_per_group.png) | Title-word Zipf exponent per a-priori group | nan | `video_titles videos` | 25 |
| [`f2_drift_smallmultiples_format.png`](f2_drift_smallmultiples_format.png) | Thumbnail feature 14-day rolling medians by format group | grp_format | `thumbnail_features videos` | 19379 |
| [`f2_heatmap_envelope.png`](f2_heatmap_envelope.png) | Average YouTube replay-heatmap curve and its spread, overall and by format group | grp_format | `video_heatmap videos` | 1988 |
| [`f2_thumb_feature_map_pca_tsne.png`](f2_thumb_feature_map_pca_tsne.png) | Thumbnail pixel-feature space: PCA biplot and t-SNE, coloured by grp_format (new vs. prior art: feature-space not hash-space, group-coloured not per-channel, PCA loadings shown as a biplot) | grp_format | `thumbnail_features videos` | 19379 (PCA) / 4000 (t-SNE subsample) |
| [`g4_agreement_bumpchart.png`](g4_agreement_bumpchart.png) | Bump chart of grp_cadence group ranks over time (uploads/week) | grp_cadence | `videos` | 22410 videos, weekly |
| [`g4_agreement_sankey.png`](g4_agreement_sankey.png) | Alluvial: grp_size (a-priori) vs. grp_cluster (data-driven) | grp_size | `channel_features.csv (derived)` | 47 channels |
| [`g4_cluster_andrews.png`](g4_cluster_andrews.png) | Andrews curves of the 47-channel feature vector by cluster | grp_cluster | `channel_features.csv (derived)` | 47 channels |
| [`g4_cluster_dendrogram_clustermap.png`](g4_cluster_dendrogram_clustermap.png) | Ward dendrogram + standardised-feature clustermap of the 47 channels | grp_cluster | `channels videos video_stats channel_stats video_titles comments comments_meta video_ad_segments video_descriptions` | 47 channels x 16 features |
| [`g4_cluster_k_selection.png`](g4_cluster_k_selection.png) | Silhouette score by k for the data-driven channel clustering | grp_cluster | `channel_features.csv (derived)` | 47 channels |
| [`g4_cluster_parallel_coords.png`](g4_cluster_parallel_coords.png) | Parallel-coordinates view of the 47-channel feature vector by cluster | grp_cluster | `channel_features.csv (derived)` | 47 channels |
| [`g4_cluster_pca_biplot.png`](g4_cluster_pca_biplot.png) | PCA biplot of the 47-channel feature vector, points coloured by cluster | grp_cluster | `channel_features.csv (derived)` | 47 channels |
| [`g4_cluster_radviz.png`](g4_cluster_radviz.png) | RadViz projection of the 47-channel feature vector by cluster | grp_cluster | `channel_features.csv (derived)` | 47 channels |
| [`g4_cluster_stability.png`](g4_cluster_stability.png) | Bootstrap ARI distribution -- clustering stability at n=47 | grp_cluster | `channel_features.csv (derived)` | 200 bootstraps |
| [`g4_cohort_confound.png`](g4_cohort_confound.png) | Behaviour metrics by onboarding wave (grp_cohort) -- confound check | grp_cohort | `channels videos video_stats channel_stats` | 47 channels |
| [`g4_dim_grp_cadence.png`](g4_dim_grp_cadence.png) | Small multiples: grp_cadence groups compared on six corpus metrics | grp_cadence | `channel_features.csv (derived)` | 47 channels |
| [`g4_dim_grp_cluster.png`](g4_dim_grp_cluster.png) | Small multiples: grp_cluster groups compared on six corpus metrics | grp_cluster | `channel_features.csv (derived)` | 47 channels |
| [`g4_dim_grp_cohort.png`](g4_dim_grp_cohort.png) | Small multiples: grp_cohort groups compared on six corpus metrics | grp_cohort | `channel_features.csv (derived)` | 47 channels |
| [`g4_dim_grp_format.png`](g4_dim_grp_format.png) | Small multiples: grp_format groups compared on six corpus metrics | grp_format | `channel_features.csv (derived)` | 47 channels |
| [`g4_dim_grp_livestream.png`](g4_dim_grp_livestream.png) | Small multiples: grp_livestream groups compared on six corpus metrics | grp_livestream | `channel_features.csv (derived)` | 47 channels |
| [`g4_dim_grp_size.png`](g4_dim_grp_size.png) | Small multiples: grp_size groups compared on six corpus metrics | grp_size | `channel_features.csv (derived)` | 47 channels |
| [`g4_dim_grp_sponsor.png`](g4_dim_grp_sponsor.png) | Small multiples: grp_sponsor groups compared on six corpus metrics | grp_sponsor | `channel_features.csv (derived)` | 47 channels |
| [`g4_dim_grp_topic.png`](g4_dim_grp_topic.png) | Small multiples: grp_topic groups compared on six corpus metrics | grp_topic | `channel_features.csv (derived)` | 47 channels |
| [`g4_network_cached_compare.png`](g4_network_cached_compare.png) | Recomputed vs cached shared-audience network -- edge weight agreement | network | `comments videos analysis_network` | 1013 matched edges |
| [`g4_network_chord.png`](g4_network_chord.png) | Chord diagram of the strongest shared-audience edges, by community | network | `comments videos` | 47 channels |
| [`g4_network_community_vs_apriori.png`](g4_network_community_vs_apriori.png) | NMI between network communities and each a-priori channel dimension | network | `comments videos` | 47 channels |
| [`g4_network_dendrogram.png`](g4_network_dendrogram.png) | Hierarchical clustering of channels by shared-audience distance | network | `comments videos` | 47 channels |
| [`g4_network_force.png`](g4_network_force.png) | Channel shared-audience network, force-directed, coloured by community | network | `comments videos` | 47 channels, 802502 comments |
| [`g4_network_matrix.png`](g4_network_matrix.png) | Channel x channel Jaccard adjacency matrix, community-ordered | network | `comments videos` | 47 channels, 1081 pairs |
| [`g4_topic_dendrogram.png`](g4_topic_dendrogram.png) | Channel topic clustering from transcript TF-IDF centroids | grp_topic | `transcripts videos` | 47 channels |
| [`g4_topic_silhouette.png`](g4_topic_silhouette.png) | Silhouette score by k for the topic clustering | grp_topic | `transcripts videos` | 47 channels |
