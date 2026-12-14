"use client";

/* eslint-disable @next/next/no-img-element -- Local, pre-optimized WebP editorial artwork; decode before transition. */
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CuisineSlide } from "@/config/cuisine-art";

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const media = window.matchMedia(REDUCED);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function readMotion() { return window.matchMedia(REDUCED).matches; }
function serverMotion() { return true; }
async function decodeArtwork(src: string) {
  const image = new window.Image();
  image.src = src;
  await image.decode();
}

export function HomeCuisineCarousel({ slides }: { slides: readonly CuisineSlide[] }) {
  const [frame, setFrame] = useState<{ index: number; previous: number | null }>({ index: 0, previous: null });
  const [paused, setPaused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const reduced = useSyncExternalStore(subscribeMotion, readMotion, serverMotion);
  const current = useRef(0);
  const pending = useRef(0);
  const sequence = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const count = slides.length;
  const active = slides[frame.index] ?? slides[0];
  const previous = frame.previous === null ? null : slides[frame.previous];
  const stop = useCallback(() => {
    ++sequence.current;
    pending.current = current.current;
    setPaused(true);
  }, []);
  const select = useCallback(async (requested: number, manual: boolean) => {
    if (count < 2) return;
    if (manual) setPaused(true);
    const index = (requested % count + count) % count;
    const token = ++sequence.current;
    pending.current = index;
    if (index === current.current) return;
    const slide = slides[index];
    try {
      await Promise.all([decodeArtwork(slide.panorama), decodeArtwork(slide.thumbnail)]);
    } catch {
      if (token === sequence.current) {
        pending.current = current.current;
        if (manual) setAnnouncement("No se pudo cargar la pintura. Inténtalo de nuevo.");
      }
      return;
    }
    if (token !== sequence.current) return;
    if (!manual && window.matchMedia(REDUCED).matches) { pending.current = current.current; return; }
    const old = current.current;
    current.current = index;
    setFrame({ index, previous: old });
    if (manual) setAnnouncement(`${slide.title}, ${index + 1} de ${count}`);
  }, [count, slides]);
  const step = (direction: number) => { void select(pending.current + direction, true); };
  useEffect(() => {
    if (paused || reduced || count < 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && pending.current === current.current) {
        void select(current.current + 1, false);
      }
    }, 8000);
    return () => window.clearInterval(timer);
  }, [count, paused, reduced, select]);
  useEffect(() => () => { ++sequence.current; pending.current = current.current; }, []);

  return (
    <section className="cocihub-home-carousel" aria-label="Galería de cocinas del mundo" aria-roledescription="carrusel"
      onFocusCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget) && !(event.target instanceof Element && event.target.closest(".cocihub-carousel-pause"))) stop();
      }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <div className="cocihub-carousel-art"
        onTouchStart={event => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={event => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
        }}>
        <div className="cocihub-carousel-paintings">
          {previous && previous.slug !== active.slug ? (
            <img key={previous.slug} src={previous.panorama} alt="" aria-hidden="true" className="cocihub-carousel-painting" />
          ) : null}
          <img key={active.slug} src={active.panorama} alt={active.alt}
            fetchPriority={frame.previous === null ? "high" : "auto"} loading="eager" decoding="async"
            className={`cocihub-carousel-painting${previous ? " cocihub-carousel-enter" : ""}`} />
        </div>
        {count > 1 ? <>
          <button type="button" className="cocihub-carousel-arrow cocihub-carousel-prev" aria-label="Cocina anterior" onClick={() => step(-1)}><ChevronLeft aria-hidden="true" size={22} /></button>
          <button type="button" className="cocihub-carousel-arrow cocihub-carousel-next" aria-label="Cocina siguiente" onClick={() => step(1)}><ChevronRight aria-hidden="true" size={22} /></button>
        </> : null}
        <Link href={active.href} prefetch={false} onClick={stop} className="cocihub-carousel-culture">
          <img src={active.thumbnail} alt="" width={88} height={66} decoding="async" />
          <div className="cocihub-carousel-culture-copy">
            <h2 className="font-serif font-bold text-foreground">{active.title}</h2>
            <p className="text-muted-foreground">{active.description}</p>
          </div>
          <ArrowRight className="shrink-0 text-brand" size={22} aria-hidden="true" />
        </Link>
      </div>
      {count > 1 ? <div className="cocihub-carousel-controls">
        {slides.map((slide, index) => <button key={slide.slug} type="button" className="cocihub-carousel-dot" aria-label={slide.title} aria-current={index === frame.index ? "true" : undefined} onClick={() => { void select(index, true); }} />)}
        <button type="button" className="cocihub-carousel-pause" disabled={reduced}
          aria-label={reduced ? "Rotación desactivada por movimiento reducido" : paused ? "Reanudar rotación" : "Pausar rotación"}
          title={reduced ? "Rotación desactivada por movimiento reducido" : paused ? "Reanudar rotación" : "Pausar rotación"}
          onClick={() => { if (paused) setPaused(false); else stop(); }}>
          {paused || reduced ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
      </div> : null}
      <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
    </section>
  );
}
