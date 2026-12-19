// node scripts/build-community-world.mjs ne_110m_admin_0_countries.geojson
// Public domain Natural Earth, https://www.naturalearthdata.com/
import { readFileSync, writeFileSync } from "node:fs";

const { features } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const paths = [];
for (const { geometry, properties } of features) {
    if (properties.ADM0_A3 === "ATA") continue;
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    for (const polygon of polygons) {
        paths.push(polygon.map(ring => "M" + ring.map(([lon, lat]) =>
            [Math.round((lon + 180) * 100) / 30, Math.round((90 - lat) * 100) / 30]
                .map(n => n.toFixed(2)).join(",")).join(" ") + "Z").join(""));
    }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 560" preserveAspectRatio="none">
<!-- Natural Earth 1:110m, public domain. Equirectangular, north 90 to south 78. -->
<defs>
<radialGradient id="land" gradientUnits="userSpaceOnUse" cx="605" cy="158" r="655">
<stop stop-color="#843edd"/><stop offset=".48" stop-color="#4f2496"/><stop offset="1" stop-color="#301962"/>
</radialGradient>
<pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse">
<circle cx="2" cy="2" r=".75" fill="#edcfff" opacity=".27"/>
</pattern>
<g id="world" fill-rule="evenodd">${paths.map(d => '<path d="' + d + '"/>').join("\n")}</g>
</defs>
<use href="#world" fill="url(#land)" stroke="#b48bff" stroke-width=".65" stroke-opacity=".68"/>
<use href="#world" fill="url(#dots)"/>
</svg>\n`;
writeFileSync(new URL("../public/community-world.svg", import.meta.url), svg);
