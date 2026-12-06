# Shot QA r7b (vs r6)

| still | black clip % | white clip % | mean luma | warm cast (R-B) | dead area bottom third % | dead area whole % | subtitle band detail | diff vs prev (mean) | changed area vs prev % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| after-A | 0.28 | 0.00 | 0.39 | 0.15 | 24.39 | 23.08 | 1.34 | 9.53 | 33.21 |
| after-B | 5.39 | 0.00 | 0.34 | -0.07 | 34.85 | 30.30 | 1.88 | 9.40 | 37.95 |
| after-C | 3.32 | 0.00 | 0.49 | 0.09 | 20.91 | 11.87 | 3.66 | 24.03 | 62.11 |

Guide: clip % > 1 = lost detail; warm cast > 0.08 = brown frame; dead area bottom third > 45 % = empty ground;
changed area vs prev < 3 % = the round changed (almost) nothing in that shot.
