"use client";

import Image from "next/image";
import { useState } from "react";
import type { AutomaticProfileHero } from "@/lib/profile/automatic-profile-hero";

export function AutomaticProfileHeroImage({
  imageUrls,
  fallbackBackground,
  sizes,
}: AutomaticProfileHero & { sizes: string }) {
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const imageUrl = imageUrls.find((url) => !unavailable.includes(url));

  if (!imageUrl) {
    return (
      <div
        className="absolute inset-0"
        aria-hidden="true"
        style={{ background: fallbackBackground }}
      />
    );
  }

  return (
    <Image
      key={imageUrl}
      src={imageUrl}
      unoptimized
      alt=""
      fill
      sizes={sizes}
      className="object-cover"
      aria-hidden="true"
      onError={() => setUnavailable((previous) =>
        previous.includes(imageUrl) ? previous : [...previous, imageUrl],
      )}
    />
  );
}
