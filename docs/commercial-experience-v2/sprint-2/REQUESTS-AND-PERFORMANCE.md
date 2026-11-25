# Request counts and local readiness measurements

Identical synthetic conditions captured from the preserved Sprint 1 bundle and Sprint 2: English/French desktop 1440×1000, English/French mobile 390×844, and English tablet 768×1000. Each case is a separate full navigation. Before captures used two isolated server runs, so case IDs differ; endpoint grouping normalizes those IDs. Fixture setup requests are excluded. Normal source responses, including legitimate no-record 404s, are counted.

Across 35 normal dashboard samples, calls changed from **[10] to [8]** per navigation. Inspect the endpoint JSON: the measured profile burst is reduced, while the fresh sequential context validation is retained. The remaining source reads are unchanged. Navigation group toggles and same-dashboard Roadmap hash navigation are separately asserted to issue zero API requests.

Median navigation-to-settled time for those samples: **1088 ms before / 1055 ms after**. This includes a bounded network-idle wait and is a local single-capture comparison, not a statistically controlled performance benchmark or production latency claim. Different warm-up, rendering complexity and host load affect timings; fewer requests must not be represented as a guaranteed latency improvement.

No added API endpoint, assessment-on-load call, new backend service or state-management library. Context checks are intentionally not TTL cached. Profile snapshots expire after two seconds and are invalidated around writes, session changes and return-to-window events.

| Locale | Width | Scenario | Calls before | Calls after | Delta | Ready ms before | Ready ms after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| en | 1440 | new-user | 3 | 3 | 0 | 16200 | 1562 |
| en | 1440 | incomplete-profile | 3 | 3 | 0 | 3075 | 986 |
| en | 1440 | complete-profile | 10 | 8 | -2 | 11554 | 1786 |
| en | 1440 | navigation | 10 | 8 | -2 | 1227 | 1156 |
| en | 1440 | permanent-residence | 10 | 8 | -2 | 1108 | 1046 |
| en | 1440 | study | 10 | 8 | -2 | 1065 | 1062 |
| en | 1440 | work | 10 | 8 | -2 | 1072 | 1041 |
| en | 1440 | visitor | 10 | 8 | -2 | 1202 | 1029 |
| en | 1440 | family | 10 | 8 | -2 | 1078 | 1058 |
| en | 1440 | entitled | 10 | 8 | -2 | 1226 | 1064 |
| en | 1440 | citizenship | 8 | 5 | -3 | 2649 | 1400 |
| en | 1440 | unavailable | 10 | 8 | -2 | 1042 | 1009 |
| en | 1440 | error | 4 | 3 | -1 | 978 | 965 |
| fr | 1440 | new-user | 3 | 3 | 0 | 3289 | 1071 |
| fr | 1440 | incomplete-profile | 3 | 3 | 0 | 968 | 991 |
| fr | 1440 | complete-profile | 10 | 8 | -2 | 2694 | 2453 |
| fr | 1440 | navigation | 10 | 8 | -2 | 1561 | 1004 |
| fr | 1440 | permanent-residence | 10 | 8 | -2 | 1040 | 1055 |
| fr | 1440 | study | 10 | 8 | -2 | 1041 | 1031 |
| fr | 1440 | work | 10 | 8 | -2 | 1053 | 1060 |
| fr | 1440 | visitor | 10 | 8 | -2 | 1131 | 1047 |
| fr | 1440 | family | 10 | 8 | -2 | 1042 | 1018 |
| fr | 1440 | entitled | 10 | 8 | -2 | 1053 | 1042 |
| fr | 1440 | citizenship | 8 | 5 | -3 | 1296 | 1035 |
| fr | 1440 | unavailable | 10 | 8 | -2 | 1044 | 1026 |
| fr | 1440 | error | 4 | 3 | -1 | 950 | 943 |
| en | 390 | new-user | 3 | 3 | 0 | 1016 | 1065 |
| en | 390 | incomplete-profile | 3 | 3 | 0 | 1069 | 960 |
| en | 390 | complete-profile | 10 | 8 | -2 | 1690 | 1350 |
| en | 390 | navigation | 10 | 8 | -2 | 1016 | 991 |
| en | 390 | permanent-residence | 10 | 8 | -2 | 1040 | 1014 |
| en | 390 | study | 10 | 8 | -2 | 1099 | 1029 |
| en | 390 | work | 10 | 8 | -2 | 1072 | 1140 |
| en | 390 | visitor | 10 | 8 | -2 | 1016 | 1039 |
| en | 390 | family | 10 | 8 | -2 | 1097 | 1023 |
| en | 390 | entitled | 10 | 8 | -2 | 1054 | 1015 |
| en | 390 | citizenship | 8 | 5 | -3 | 1034 | 986 |
| en | 390 | unavailable | 10 | 8 | -2 | 1019 | 1002 |
| en | 390 | error | 4 | 3 | -1 | 958 | 948 |
| fr | 390 | new-user | 3 | 3 | 0 | 1123 | 1031 |
| fr | 390 | incomplete-profile | 3 | 3 | 0 | 962 | 970 |
| fr | 390 | complete-profile | 10 | 8 | -2 | 1478 | 1264 |
| fr | 390 | navigation | 10 | 8 | -2 | 1047 | 1040 |
| fr | 390 | permanent-residence | 10 | 8 | -2 | 1600 | 1030 |
| fr | 390 | study | 10 | 8 | -2 | 5602 | 1055 |
| fr | 390 | work | 10 | 8 | -2 | 1059 | 1082 |
| fr | 390 | visitor | 10 | 8 | -2 | 1093 | 1027 |
| fr | 390 | family | 10 | 8 | -2 | 1055 | 1074 |
| fr | 390 | entitled | 10 | 8 | -2 | 1088 | 1056 |
| fr | 390 | citizenship | 8 | 5 | -3 | 1044 | 1012 |
| fr | 390 | unavailable | 10 | 8 | -2 | 1029 | 1015 |
| fr | 390 | error | 4 | 3 | -1 | 934 | 984 |
| en | 768 | new-user | 3 | 3 | 0 | 1046 | 1042 |
| en | 768 | incomplete-profile | 3 | 3 | 0 | 1035 | 972 |
| en | 768 | complete-profile | 10 | 8 | -2 | 1510 | 1394 |
| en | 768 | navigation | 10 | 8 | -2 | 1096 | 1026 |
| en | 768 | permanent-residence | 10 | 8 | -2 | 1083 | 1026 |
| en | 768 | study | 10 | 8 | -2 | 1051 | 1055 |
| en | 768 | work | 10 | 8 | -2 | 1090 | 1038 |
| en | 768 | visitor | 10 | 8 | -2 | 1044 | 1049 |
| en | 768 | family | 10 | 8 | -2 | 1091 | 1106 |
| en | 768 | entitled | 10 | 8 | -2 | 1250 | 1065 |
| en | 768 | citizenship | 8 | 5 | -3 | 1009 | 1006 |
| en | 768 | unavailable | 10 | 8 | -2 | 1113 | 1032 |
| en | 768 | error | 4 | 3 | -1 | 1611 | 948 |
