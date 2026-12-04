"use client";

import {
  useState,
} from "react";

import Image from "next/image";


type RecipeAuthorAttributionProps = {
  displayName: string;
  avatarUrl: string | null;
};


/* =========================================================
   AUTHOR INITIALS
========================================================= */

function getAuthorInitials(
  displayName: string,
): string {
  const words =
    displayName
      .trim()
      .split(/\s+/u)
      .filter(Boolean);


  if (
    words.length === 0
  ) {
    return "UC";
  }


  return words
    .slice(0, 2)
    .map(
      (word) =>
        Array.from(word)[0] ?? "",
    )
    .join("")
    .toLocaleUpperCase("es-ES");
}


/* =========================================================
   RECIPE AUTHOR ATTRIBUTION
========================================================= */

export function RecipeAuthorAttribution({
  displayName,
  avatarUrl,
}: RecipeAuthorAttributionProps) {
  const [
    failedAvatarUrl,
    setFailedAvatarUrl,
  ] =
    useState<string | null>(
      null,
    );


  const safeDisplayName =
    displayName.trim() ||
    "Usuario de CociHub";


  const initials =
    getAuthorInitials(
      safeDisplayName,
    );


  const showAvatar =
    Boolean(
      avatarUrl &&
      failedAvatarUrl !== avatarUrl,
    );


  return (
    <div
      className="flex min-w-0 items-center gap-3"
    >
      <div
        className="
          relative
          flex
          size-11
          shrink-0
          items-center
          justify-center
          overflow-hidden
          rounded-full
          border
          border-border
          bg-brand/10
          text-brand
        "
      >
        {showAvatar && avatarUrl ? (
          <Image
            unoptimized
            src={avatarUrl}
            alt=""
            width={44}
            height={44}
            referrerPolicy="no-referrer"
            className="size-full object-cover"
            onError={() => {
              setFailedAvatarUrl(
                avatarUrl,
              );
            }}
          />
        ) : (
          <span
            aria-hidden="true"
            className="text-sm font-bold"
          >
            {initials}
          </span>
        )}
      </div>


      <div className="min-w-0">
        <p
          className="
            text-[11px]
            font-medium
            text-muted-foreground
          "
        >
          Compartida por
        </p>

        <p
          className="
            break-words
            text-sm
            font-semibold
            leading-5
            text-foreground
          "
        >
          {safeDisplayName}
        </p>
      </div>
    </div>
  );
}