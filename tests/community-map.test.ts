import { strict as assert } from "node:assert";
import { test } from "node:test";
import { CommunityService, groupCommunity } from "../src/api/communityApi";
import { cityResolver } from "../src/lib/communityCities";

test("cities are country-scoped, accent tolerant and never guessed", async () => {
    const resolve = await cityResolver();
    assert.equal(resolve("BA", "  BIHAC ")?.name, "Bihać");
    assert.equal(resolve("ES", "Lérida")?.name, "Lleida");
    assert.equal(resolve("ES", "Seville")?.name, "Sevilla");
    assert.equal(resolve("ES", "Sarajevo"), null);
    assert.equal(resolve("TR", "Tuzla"), null);
    assert.equal(resolve("BA", "Tuzla")?.name, "Tuzla");
    assert.equal(resolve("DE", "Frankfurt"), null);
    assert.equal(resolve("DE", "Frankfurt am Main")?.country, "DE");
    assert.equal(resolve("BA", "Unknown village"), null);
});

test("one pin per city, no duplicate students or private fields", async () => {
    const student = { username: "tea", fullName: "Tea", originCountry: "BA", homeCity: "Sarajevo", email: "private@example.org" };
    const map = await groupCommunity([student, student, { ...student, username: "ana", homeCity: "sarajevo" },
        { ...student, username: "ben", originCountry: "DE", homeCity: "Unknown village" }]);
    assert.deepEqual(map.stats, { students: 3, countries: 2, cities: 1, unresolved: 1 });
    assert.equal(map.pins[0].members.length, 2);
    assert.deepEqual(map.pins[0].members[0], { username: "tea", fullName: "Tea" });
    assert.ok(Math.abs(map.pins[0].latitude - 43.86) < 0.1);
    assert.ok(Math.abs(map.pins[0].longitude - 18.41) < 0.1);
});

test("visitors never request the directory", async () => {
    assert.equal(await new CommunityService({ getAuth: async () => null }).getMap(), null);
});

test("read all pages but do not reuse old consent", async t => {
    const pages = [["ana"], ["leo"], []];
    const fetches = t.mock.method(globalThis, "fetch", async (url: string) => {
        const page = new URL(url).searchParams.get("page");
        const users = pages.shift()!.map(username => ({ username, fullName: username, originCountry: "ES", homeCity: "Lleida" }));
        return Response.json({
            _embedded: { users },
            _links: users.length && page === "0" ? { next: { href: "/users/search/community?page=1" } } : {},
        });
    });
    const service = new CommunityService({ getAuth: async () => "test" });
    assert.equal((await service.getMap())?.stats.students, 2);
    assert.equal((await service.getMap())?.stats.students, 0);
    assert.equal(fetches.mock.callCount(), 3);
});
