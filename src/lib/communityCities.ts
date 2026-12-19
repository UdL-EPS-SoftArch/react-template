import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";

type CityRow = [id: number, name: string, ascii: string, latitude: number, longitude: number];
type City = { id: number; name: string; country: string; latitude: number; longitude: number };
type CityIndex = Map<string, City | null>;

const decompress = promisify(gunzip);
let dataset: Promise<Map<string, string>> | undefined;

async function loadCities() {
    const file = await readFile(join(process.cwd(), "data", "community-cities.gz"));
    const lines = (await decompress(file)).toString("utf8").split("\n");
    return new Map(lines.map(line => [line.slice(0, 2), line.slice(3)]));
}

function key(name: string) {
    return name.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
}

// Alternative local or English names for common student destinations.
const aliases: Record<number, string[]> = {
    2510911: ["Seville"], 3118514: ["Lérida"], 2867714: ["München"],
    3169070: ["Roma"], 3173435: ["Milano"], 3165524: ["Torino"],
    3172394: ["Napoli"], 756135: ["Warszawa"], 2267057: ["Lisboa"],
};

function indexCountry(country: string, rows: CityRow[]) {
    const index: CityIndex = new Map();
    for (const [id, name, ascii, latitude, longitude] of rows) {
        const city = { id, name, country, latitude, longitude };
        for (const spelling of [name, ascii, ...(aliases[id] ?? [])]) {
            if (!spelling) continue;
            const normalized = key(spelling);
            // Never guess between different towns sharing a name in one country.
            if (!index.has(normalized)) index.set(normalized, city);
            else if (index.get(normalized)?.id !== id) index.set(normalized, null);
        }
    }
    return index;
}

// Server only. Cache geographic data, never profiles or consent decisions.
export async function cityResolver() {
    const countries = await (dataset ??= loadCities().catch(error => {
        dataset = undefined;
        throw error;
    }));
    const indexes = new Map<string, CityIndex>();
    return (country: string, city: string) => {
        const rows = countries.get(country);
        if (!rows) return null;
        let index = indexes.get(country);
        if (!index) {
            index = indexCountry(country, JSON.parse(rows));
            indexes.set(country, index);
        }
        return index.get(key(city)) ?? null;
    };
}
