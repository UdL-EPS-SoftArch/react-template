"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function EventMap({ address }: { address: string }) {
    const [visible, setVisible] = useState(false);
    if (!address.trim()) return null;
    // This address returns several bus stops. Use the station beside Lleida-Pirineus
    // (OpenStreetMap node 13612915186) for both the marker and the directions.
    const station = /^estaci[oó] d['’]autobusos,\s*lleida$/i.test(address.trim());
    const destination = encodeURIComponent(station ? "41.62123,0.63193" : address.trim());

    return (
        <section aria-label="Location" className="space-y-3">
            <div className="flex flex-wrap items-center gap-4">
                <Button type="button" variant="outline" aria-expanded={visible}
                        onClick={() => setVisible(!visible)}>
                    {visible ? "Hide map" : "Show map"}
                </Button>
                <a className="text-sm text-blue-600 underline dark:text-blue-400" target="_blank"
                   rel="noopener noreferrer"
                   href={`https://www.google.com/maps/dir/?api=1&destination=${destination}`}>
                    Get directions
                </a>
            </div>
            {visible && (
                <iframe title="Event location" className="h-80 w-full rounded-xl border"
                        referrerPolicy="no-referrer"
                        src={`https://www.google.com/maps?q=${destination}&output=embed`} />
            )}
        </section>
    );
}
