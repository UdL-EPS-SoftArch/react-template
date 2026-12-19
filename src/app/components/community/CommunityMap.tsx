"use client";

import Link from "next/link";
import { useState, useRef, type PointerEvent } from "react";
import { Minus, Plus, Maximize, Pause, Play, LocateFixed } from "lucide-react";
import { useAuth } from "@/app/components/authentication";
import { countryFor } from "@/lib/communityOrigin";
import styles from "./map.module.css";

type City = { id: number; country: string; name: string; latitude: number; longitude: number };
type Props = { cities: City[]; status: "ready" | "guest" | "error"; unresolved: number };
const lleida: City = { id: 3118514, name: "Lleida", country: "ES", latitude: 41.617, longitude: 0.622 };
const world = { x: 600, y: 280, zoom: 1 };
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// Match the equirectangular projection in scripts/build-community-world.mjs.
function point(city: City) {
    return { x: (city.longitude + 180) * 1200 / 360, y: (90 - city.latitude) * 560 / 168 };
}
const hub = point(lleida);

function route(city: City) {
    const { x, y } = point(city);
    const lift = Math.min(115, Math.hypot(hub.x - x, hub.y - y) * 0.42);
    return `M${x},${y} Q${(x + hub.x) / 2},${Math.max(4, Math.min(y, hub.y) - lift)} ${hub.x},${hub.y}`;
}

function frame(x: number, y: number, zoom: number) {
    return { x: clamp(x, 600 / zoom, 1200 - 600 / zoom),
        y: clamp(y, 280 / zoom, 560 - 280 / zoom), zoom };
}

export default function CommunityMap({ cities, status, unresolved }: Props) {
    const { user } = useAuth();
    const [view, setView] = useState(world);
    const [selected, setSelected] = useState<number | null>(null);
    const [paused, setPaused] = useState(false);
    const drag = useRef<{ x: number; y: number; view: typeof world } | null>(null);
    const signedIn = user && status === "ready";
    const pins = signedIn ? cities : [];
    const origins = pins.filter(city => city.id !== lleida.id);
    const places = [lleida, ...origins];
    const active = places.find(city => city.id === selected);
    const { zoom } = view;

    function focus(city: City) {
        const { x, y } = point(city);
        setSelected(city.id);
        const focusZoom = window.matchMedia("(max-width: 600px)").matches ? 8 : 4;
        setView(frame(x, y, Math.max(zoom, focusZoom)));
    }

    function reset() {
        setView(world);
        setSelected(null);
    }

    function changeZoom(factor: number) {
        const level = clamp(zoom * factor, 1, 32);
        if (level === 1) return reset();
        const center = active ? point(active) : view;
        setView(frame(center.x, center.y, level));
    }

    function move(event: PointerEvent<HTMLDivElement>) {
        if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const start = drag.current;
        const dx = (event.clientX - start.x) / event.currentTarget.clientWidth;
        const dy = (event.clientY - start.y) / event.currentTarget.clientHeight;
        setSelected(null);
        setView(frame(start.view.x - dx * 1200 / zoom, start.view.y - dy * 560 / zoom, zoom));
    }

    return (
        <div className={styles.panel} data-paused={paused}>
            <div className={styles.toolbar}>
                <label className={styles.picker}>
                    <LocateFixed size={17} aria-hidden />
                    <select aria-label="Focus on a city" value={active?.id ?? ""}
                            onChange={event => {
                                const target = places.find(city => city.id === Number(event.target.value));
                                if (target) focus(target); else reset();
                            }}>
                        <option value="">World view</option>
                        {places.map(city => <option key={city.id} value={city.id}>
                            {city.name}, {countryFor(city.country)?.name ?? city.country}
                        </option>)}
                    </select>
                </label>
                <div className={styles.controls}>
                    <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => changeZoom(0.5)}><Minus /></button>
                    <button aria-label="Zoom in" disabled={zoom === 32} onClick={() => changeZoom(2)}><Plus /></button>
                    <button aria-label="Reset world view" onClick={reset}><Maximize /></button>
                    <button aria-label={paused ? "Play map animation" : "Pause map animation"}
                            className={styles.motion} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</button>
                </div>
            </div>
            <div className={styles.viewport} role="group" aria-label="Community world map"
                 style={{ touchAction: zoom > 1 ? "none" : "pan-y", cursor: zoom > 1 ? "grab" : "auto" }}
                 onPointerDown={event => {
                     if (zoom === 1 || !event.isPrimary || event.button !== 0 || (event.target as Element).closest("button")) return;
                     drag.current = { x: event.clientX, y: event.clientY, view };
                     event.currentTarget.setPointerCapture(event.pointerId);
                 }}
                 onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
                <div className={styles.plane} style={{
                    width: zoom * 100 + "%", height: zoom * 100 + "%",
                    left: 50 - view.x * zoom / 12 + "%", top: 50 - view.y * zoom / 5.6 + "%",
                }}>
                    <svg aria-hidden="true" viewBox="0 0 1200 560" className={styles.lines}>
                        {origins.map((city, i) => <g key={city.id} opacity={!active || active === lleida || active === city ? 1 : .25}>
                            <path d={route(city)} vectorEffect="non-scaling-stroke" />
                            <path d={route(city)} vectorEffect="non-scaling-stroke" className={styles.trail}
                                  pathLength={100} style={{ animationDelay: -(i % 9) * .43 + "s" }} />
                        </g>)}
                    </svg>
                    {places.map(city => {
                        const { x, y } = point(city);
                        const isHub = city === lleida;
                        const label = city.name + ", " + (countryFor(city.country)?.name ?? city.country);
                        return <button key={city.id} title={label} aria-label={`Focus on ${label}`}
                            className={styles.pin} data-hub={isHub} data-active={active === city}
                            tabIndex={-1} onClick={() => focus(city)}
                            style={{ left: x / 12 + "%", top: y / 5.6 + "%" }}>
                            <span />
                            {(active === city || (!active && isHub)) && <strong>{city.name}</strong>}
                        </button>;
                    })}
                </div>
            </div>
            <div className={styles.footer}>
                <div className={styles.legend}><span>Lleida</span><span>Home cities</span></div>
                {status === "error" ? <p role="status">The community map is temporarily unavailable.</p>
                    : !signedIn ? <p><Link className="text-link" href="/login">Log in</Link> to explore student cities.</p>
                    : <p>{unresolved > 0 ? "Some cities could not be located. " : !pins.length ? "No cities shared yet. " : ""}
                        <Link className="text-link" href="/profile">Manage map visibility</Link></p>}
            </div>
        </div>
    );
}
