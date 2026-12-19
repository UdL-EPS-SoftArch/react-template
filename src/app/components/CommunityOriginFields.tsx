"use client";

import { Globe2 } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { countries, countryFor, type OriginFields } from "@/lib/communityOrigin";

// Suggestions only. Students can enter any town, including one not listed here.
const suggestions: Record<string, string[]> = {
    BA: ["Sarajevo", "Mostar", "Tuzla", "Banja Luka", "Zenica", "Bihać"],
    ES: ["Lleida", "Barcelona", "Madrid", "Tarragona", "Valencia", "Seville"],
    IT: ["Rome", "Milan", "Bologna", "Turin", "Naples"],
    FR: ["Paris", "Lyon", "Toulouse", "Montpellier"],
    DE: ["Berlin", "Munich", "Frankfurt am Main", "Frankfurt (Oder)", "Hamburg"],
    PL: ["Warsaw", "Kraków", "Wrocław", "Gdańsk"],
    PT: ["Lisbon", "Porto", "Coimbra"],
    HR: ["Zagreb", "Split", "Rijeka", "Osijek"],
    TR: ["Istanbul", "Ankara", "Izmir"],
};

export function CommunityOriginFields({ required = false }: { required?: boolean }) {
    const { register, control, formState: { errors } } = useFormContext<OriginFields>();
    const [country, city, sharing] = useWatch({ control, name: ["originCountry", "homeCity", "showOnCommunityMap"] });
    const selected = countryFor(country ?? "");
    const cities = selected && suggestions[selected.code];
    const needsOrigin = required || sharing || !!country?.trim() || !!city?.trim();

    return (
        <fieldset className="grid min-w-0 gap-4 rounded-2xl border border-line bg-violet/10 p-4">
            <legend className="px-2 text-sm font-bold">
                <Globe2 aria-hidden className="mr-2 inline size-4 text-lime" />
                Where are you from?{!required && " (optional)"}
            </legend>
            <div>
                <Label htmlFor="originCountry">Country of origin</Label>
                <div className="relative">
                    <Input id="originCountry" list="country-options" placeholder="Search countries"
                        autoComplete="off" className="pr-14" aria-required={needsOrigin}
                        aria-invalid={!!errors.originCountry} aria-describedby={errors.originCountry ? "country-error" : undefined}
                        {...register("originCountry", {
                            deps: ["homeCity"],
                            validate: (value, form) => !!countryFor(value) ||
                                (!required && !value.trim() && !form.homeCity.trim() && !form.showOnCommunityMap) ||
                                "Choose a country from the list.",
                        })} />
                    <span aria-hidden className="community-flag pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xl">{selected?.flag}</span>
                </div>
                <datalist id="country-options">
                    {countries.map(c => <option key={c.code} value={c.name}>{c.flag} {c.code}</option>)}
                </datalist>
                {errors.originCountry && <p id="country-error" role="alert" className="text-sm text-destructive">{errors.originCountry.message}</p>}
            </div>
            <div>
                <Label htmlFor="homeCity">Home city</Label>
                <Input id="homeCity" placeholder="City or town" list={cities ? "city-options" : undefined}
                    autoComplete="off" maxLength={100} aria-required={needsOrigin}
                    aria-invalid={!!errors.homeCity} aria-describedby={errors.homeCity ? "city-error" : undefined}
                    {...register("homeCity", {
                        deps: ["originCountry"],
                        validate: (value, form) => /\p{L}/u.test(value) ||
                            (!required && !value.trim() && !form.originCountry.trim() && !form.showOnCommunityMap) ||
                            "Enter your home city.",
                    })} />
                {cities && <datalist id="city-options">{cities.map(name => <option key={name} value={name} />)}</datalist>}
                {errors.homeCity && <p id="city-error" role="alert" className="text-sm text-destructive">{errors.homeCity.message}</p>}
            </div>
            <div>
                <label className="flex cursor-pointer items-start gap-2 text-sm font-bold">
                    <input id="showOnCommunityMap" type="checkbox" className="mt-0.5 size-4 shrink-0 accent-lime"
                        aria-describedby="sharing-note" {...register("showOnCommunityMap", { deps: ["originCountry", "homeCity"] })} />
                    Show me on the community map
                </label>
                <p id="sharing-note" className="mt-1 text-sm text-muted-foreground">
                    Share your home city and country with signed-in students. You can turn this off in Profile.
                </p>
            </div>
        </fieldset>
    );
}
