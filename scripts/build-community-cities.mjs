// node scripts/build-community-cities.mjs /path/to/cities500.txt
import { createReadStream, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { gzipSync } from "node:zlib";

const countries = new Map();
const lines = createInterface({ input: createReadStream(process.argv[2]), crlfDelay: Infinity });
for await (const line of lines) {
    const [id, name, ascii, , lat, lon, , , country] = line.split("\t");
    if (!/^[A-Z]{2}$/.test(country)) continue;
    if (!countries.has(country)) countries.set(country, []);
    countries.get(country).push([Number(id), name, ascii === name ? "" : ascii,
        Number(Number(lat).toFixed(3)), Number(Number(lon).toFixed(3))]);
}
// One line per country lets the server parse only the countries in a request.
const rows = Array.from(countries, ([code, cities]) => code + ":" + JSON.stringify(cities));
writeFileSync(new URL("../data/community-cities.gz", import.meta.url), gzipSync(rows.join("\n"), { level: 9 }));
