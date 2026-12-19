import { CommunityService } from "@/api/communityApi";
import { isHalError } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";
import CommunityMap from "./CommunityMap";

export default async function CommunitySection() {
    const result = await new CommunityService(serverAuthProvider).getMap()
        .catch(error => isHalError(error, 401) ? null : undefined);
    // Send only city-level data to the interactive map.
    const cities = result?.pins.map(({ id, name, country, latitude, longitude }) =>
        ({ id, name, country, latitude, longitude })) ?? [];
    return (
        <section aria-labelledby="community-heading" className="grid gap-6">
            <header className="grid gap-3">
                <p className="eyebrow text-lime">Global community</p>
                <h2 id="community-heading" className="text-2xl leading-tight font-extrabold sm:text-4xl">
                    From everywhere. <span className="text-[#c89bff]">Together in Lleida.</span>
                </h2>
            </header>
            <CommunityMap cities={cities} status={result === null ? "guest" : result ? "ready" : "error"}
                          unresolved={result?.stats.unresolved ?? 0} />
        </section>
    );
}
