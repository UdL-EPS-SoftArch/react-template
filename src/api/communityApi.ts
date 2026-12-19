import { getHal, mergeHalArray } from "./halClient";
import type { User } from "../types/user";
import { cityResolver } from "../lib/communityCities";
import type { AuthProvider } from "../lib/authProvider";

type Member = { username: string; fullName: string };
type DirectoryEntry = Member & { originCountry: string; homeCity: string };
type Pin = {
    id: number;
    country: string;
    name: string;
    latitude: number;
    longitude: number;
    members: Member[];
};

export async function groupCommunity(entries: DirectoryEntry[]) {
    const pins = new Map<number, Pin>();
    const countries = new Set<string>();
    const members = new Map(entries.map(entry => [entry.username, entry]));
    let unresolved = 0;
    if (members.size) {
        const resolve = await cityResolver();
        for (const { username, fullName, originCountry, homeCity } of members.values()) {
            countries.add(originCountry);
            const city = resolve(originCountry, homeCity);
            if (!city) {
                unresolved++;
                continue;
            }
            const pin: Pin = pins.get(city.id) ?? { ...city, members: [] };
            pin.members.push({ username, fullName });
            pins.set(city.id, pin);
        }
    }
    return {
        pins: Array.from(pins.values()),
        stats: { students: members.size, countries: countries.size, cities: pins.size, unresolved },
    };
}

/** Call from a Server Component. Signed-out visitors receive no directory. */
export class CommunityService {
    constructor(private auth: AuthProvider) {}

    async getMap() {
        if (!await this.auth.getAuth()) return null;
        const entries: DirectoryEntry[] = [];
        for (let page = 0; ; page++) {
            const result = await getHal(`/users/search/community?page=${page}&size=100`, this.auth);
            const rows = mergeHalArray<User>(result.embeddedArray("users") ?? []);
            for (const { username, fullName, originCountry, homeCity } of rows) {
                if (username && fullName && originCountry && homeCity) {
                    entries.push({ username, fullName, originCountry, homeCity });
                }
            }
            if (!rows.length || !result.link("next")) break;
        }
        return groupCommunity(entries);
    }
}
