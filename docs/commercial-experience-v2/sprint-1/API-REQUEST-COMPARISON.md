# API request comparison

Only local synthetic loopback traffic. Count completed API responses by screen, method and path, including legitimate 404 no-record responses. Setup via request fixtures is excluded. Comparison uses the architecture baseline and current capture harness with the same user/profile/evidence states; pages are full navigations, not a production performance benchmark. EN is Free, FR is Pro. Endpoint breakdowns are in API-REQUEST-COMPARISON.json. Capture sequence differs after some sampled pages, so any count difference is investigated rather than attributed automatically to shell code.

Navigation-group expand/collapse and keyboard toggling assert **zero API requests** in all four new shell tests. No API client, backend or bootstrap contract was changed.

| Language | Viewport | Page | Before | After | Delta |
| --- | --- | --- | --- | --- | --- |
| en | desktop | dashboard | 10 | 10 | 0 |
| en | desktop | navigation | 10 | 10 | 0 |
| en | desktop | profile | 4 | 4 | 0 |
| en | desktop | crs | 13 | 13 | 0 |
| en | desktop | forms | 13 | 13 | 0 |
| en | desktop | documents | 13 | 13 | 0 |
| en | desktop | generator | 12 | 12 | 0 |
| en | desktop | language | 6 | 6 | 0 |
| en | desktop | billing | 6 | 6 | 0 |
| en | desktop | pricing | 4 | 4 | 0 |
| en | mobile | dashboard | 10 | 10 | 0 |
| en | mobile | navigation | 10 | 10 | 0 |
| en | mobile | profile | 4 | 4 | 0 |
| en | mobile | crs | 13 | 13 | 0 |
| en | mobile | forms | 13 | 13 | 0 |
| en | mobile | documents | 13 | 13 | 0 |
| en | mobile | generator | 12 | 12 | 0 |
| en | mobile | language | 6 | 6 | 0 |
| en | mobile | billing | 6 | 6 | 0 |
| en | mobile | pricing | 4 | 4 | 0 |
| fr | desktop | dashboard | 10 | 10 | 0 |
| fr | desktop | navigation | 10 | 10 | 0 |
| fr | desktop | profile | 4 | 4 | 0 |
| fr | desktop | crs | 13 | 13 | 0 |
| fr | desktop | forms | 13 | 13 | 0 |
| fr | desktop | documents | 13 | 13 | 0 |
| fr | desktop | generator | 12 | 12 | 0 |
| fr | desktop | language | 6 | 6 | 0 |
| fr | desktop | billing | 6 | 6 | 0 |
| fr | desktop | pricing | 4 | 4 | 0 |
| fr | mobile | dashboard | 10 | 10 | 0 |
| fr | mobile | navigation | 10 | 10 | 0 |
| fr | mobile | profile | 4 | 4 | 0 |
| fr | mobile | crs | 13 | 13 | 0 |
| fr | mobile | forms | 13 | 13 | 0 |
| fr | mobile | documents | 13 | 13 | 0 |
| fr | mobile | generator | 12 | 12 | 0 |
| fr | mobile | language | 6 | 6 | 0 |
| fr | mobile | billing | 6 | 6 | 0 |
| fr | mobile | pricing | 4 | 4 | 0 |
