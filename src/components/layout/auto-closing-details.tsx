"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";

import {
  usePathname,
} from "next/navigation";


type AutoClosingDetailsProps = {
  children: ReactNode;
  className?: string;
};


export function AutoClosingDetails({
  children,
  className,
}: AutoClosingDetailsProps) {

  const detailsRef =
    useRef<HTMLDetailsElement>(null);

  const pathname =
    usePathname();


  function closeMenu() {
    if (detailsRef.current) {
      detailsRef.current.open = false;
    }
  }


  // Close on navigation

  useEffect(() => {
    if (detailsRef.current) {
      detailsRef.current.open = false;
    }
  }, [pathname]);


  // Close on outside click or Escape

  useEffect(() => {

    function handleOutsideClick(
      event: PointerEvent,
    ) {
      const details = detailsRef.current;

      if (
        details?.open &&
        event.target instanceof Node &&
        !details.contains(event.target)
      ) {
        details.open = false;
      }
    }


    function handleEscape(
      event: KeyboardEvent,
    ) {
      const details = detailsRef.current;

      if (
        event.key === "Escape" &&
        details?.open
      ) {
        details.open = false;

        details
          .querySelector("summary")
          ?.focus();
      }
    }


    document.addEventListener(
      "pointerdown",
      handleOutsideClick,
    );

    document.addEventListener(
      "keydown",
      handleEscape,
    );


    return () => {

      document.removeEventListener(
        "pointerdown",
        handleOutsideClick,
      );

      document.removeEventListener(
        "keydown",
        handleEscape,
      );

    };

  }, []);


  return (
    <details
      ref={detailsRef}
      className={className}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("a[href]")
        ) {
          closeMenu();
        }
      }}
      onSubmitCapture={closeMenu}
    >
      {children}
    </details>
  );

}