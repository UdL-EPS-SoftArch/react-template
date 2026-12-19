# Community map data

`community-cities.gz` is a reduced extract of [GeoNames cities500](https://download.geonames.org/export/dump/cities500.zip)
by GeoNames, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
It includes place IDs, names, ASCII spellings and approximate city coordinates
rounded to three decimals, grouped by country. Coverage is incomplete.

To refresh, extract the archive outside the repository and run
`node scripts/build-community-cities.mjs /path/to/cities500.txt` from the web project.
Only the compressed file is needed at runtime. No student data goes to GeoNames.
