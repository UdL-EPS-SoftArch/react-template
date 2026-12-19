"use client";

import { useEffect } from "react";

/** Drifting lights behind every page, plus the pointer position for the `spot` effect. Decorative. */
export default function NightSky() {
    useEffect(() => {
        let frame = 0;
        function move(event: PointerEvent) {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const spot = (event.target as Element | null)?.closest<HTMLElement>(".spot");
                if (!spot) return;
                const box = spot.getBoundingClientRect();
                spot.style.setProperty("--mx", `${event.clientX - box.left}px`);
                spot.style.setProperty("--my", `${event.clientY - box.top}px`);
            });
        }
        window.addEventListener("pointermove", move, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("pointermove", move);
        };
    }, []);

    return (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            <div className="aurora absolute -top-40 -left-32 size-[34rem] rounded-full bg-violet/30 blur-3xl" />
            <div className="aurora absolute -right-40 top-1/3 size-[30rem] rounded-full bg-violet/20 blur-3xl [animation-delay:-7s]" />
            <div className="aurora absolute -bottom-48 left-1/3 size-[26rem] rounded-full bg-lime/10 blur-3xl [animation-delay:-12s]" />
        </div>
    );
}
