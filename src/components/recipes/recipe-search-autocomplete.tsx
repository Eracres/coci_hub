/* eslint-disable @next/next/no-img-element */

"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  ArrowRight,
  ChefHat,
  Clock3,
  LoaderCircle,
  Search,
} from "lucide-react";

import Link from "next/link";

import {
  useRouter,
} from "next/navigation";


const MIN_SEARCH_LENGTH =
  2;

const SEARCH_DELAY_MS =
  280;


type SearchSuggestion = {
  id:
    string;

  title:
    string;

  slug:
    string;

  shortDescription:
    string | null;

  imageUrl:
    string | null;

  totalMinutes:
    number;

  difficulty:
    "easy" |
    "medium" |
    "hard" |
    null;
};


type SearchSuggestionResponse = {
  results:
    SearchSuggestion[];

  total?:
    number;

  error?:
    string;
};


function getDifficultyLabel(
  difficulty:
    SearchSuggestion["difficulty"],
) {
  switch (
    difficulty
  ) {
    case "easy":
      return "Fácil";

    case "medium":
      return "Media";

    case "hard":
      return "Difícil";

    default:
      return null;
  }
}


type RecipeSearchAutocompleteProps = {
  initialQuery?: string;
  embedded?: boolean;
};

export function RecipeSearchAutocomplete({
  initialQuery = "",
  embedded = false,
}: RecipeSearchAutocompleteProps = {}) {
  const router =
    useRouter();

  const listboxId =
    useId();


  const containerRef =
    useRef<HTMLDivElement>(
      null,
    );


  const [
    query,
    setQuery,
  ] =
    useState(initialQuery);

  const [activated, setActivated] = useState(false);


  const [
    results,
    setResults,
  ] =
    useState<
      SearchSuggestion[]
    >(
      [],
    );


  const [
    total,
    setTotal,
  ] =
    useState(
      0,
    );


  const [
    loading,
    setLoading,
  ] =
    useState(
      false,
    );


  const [
    open,
    setOpen,
  ] =
    useState(
      false,
    );


  const [searchError, setSearchError] = useState<"invalid" | "unavailable" | null>(null);

  const [
    selectedIndex,
    setSelectedIndex,
  ] =
    useState(
      -1,
    );


  const trimmedQuery =
    query.trim();

  const listVisible =
    open &&
    !loading &&
    results.length > 0;

  const activeOptionId =
    listVisible &&
    selectedIndex >= 0 &&
    selectedIndex < results.length
      ? `${listboxId}-option-${selectedIndex}`
      : undefined;


  useEffect(
    () => {
      if (
        !activated ||
        trimmedQuery.length <
        MIN_SEARCH_LENGTH
      ) {
        return;
      }


      const controller =
        new AbortController();


      const timeout =
        window.setTimeout(
          async () => {
            setLoading(
              true,
            );


            try {
              const response =
                await fetch(
                  `/api/recipes/search-suggestions?q=${encodeURIComponent(
                    trimmedQuery,
                  )}`,
                  {
                    signal:
                      controller.signal,

                    cache:
                      "no-store",
                  },
                );


              if (response.status === 400) {
                if (!controller.signal.aborted) {
                  setSearchError("invalid");
                }
                return;
              }

              if (
                !response.ok
              ) {
                throw new Error(
                  "Search request failed",
                );
              }


              const data =
                (
                  await response.json()
                ) as SearchSuggestionResponse;

              if (controller.signal.aborted) {
                return;
              }

              setSearchError(null);
              setResults(
                data.results ??
                  [],
              );

              setTotal(
                data.total ??
                  0,
              );


              setSelectedIndex(
                -1,
              );

            } catch (
              error
            ) {
              if (
                controller.signal.aborted ||
                (
                  error instanceof DOMException &&
                  error.name === "AbortError"
                )
              ) {
                return;
              }


              console.error(
                "RECIPE SEARCH AUTOCOMPLETE ERROR:",
                error,
              );


              setSearchError("unavailable");
              setResults(
                [],
              );

              setTotal(
                0,
              );


              setSelectedIndex(
                -1,
              );

            } finally {
              if (
                !controller.signal.aborted
              ) {
                setLoading(
                  false,
                );
              }
            }
          },
          SEARCH_DELAY_MS,
        );


      return () => {
        window.clearTimeout(
          timeout,
        );

        controller.abort();
      };
    },
    [
      activated,
      trimmedQuery,
    ],
  );


  function handleKeyDown(
    event:
      React.KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (
      event.key ===
      "Escape"
    ) {
      if (open) {
        event.preventDefault();
      }

      setOpen(
        false,
      );

      setSelectedIndex(
        -1,
      );

      return;
    }


    if (
      loading ||
      results.length === 0
    ) {
      return;
    }

    if (
      !open &&
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp"
    ) {
      return;
    }


    if (
      event.key ===
      "ArrowDown"
    ) {
      event.preventDefault();
      setOpen(true);


      setSelectedIndex(
        (
          current,
        ) =>
          current >=
          results.length -
            1
            ? 0
            : current +
              1,
      );

      return;
    }


    if (
      event.key ===
      "ArrowUp"
    ) {
      event.preventDefault();
      setOpen(true);


      setSelectedIndex(
        (
          current,
        ) =>
          current <=
          0
            ? results.length -
              1
            : current -
              1,
      );

      return;
    }


    if (
      event.key ===
        "Enter" &&
      selectedIndex >=
        0
    ) {
      event.preventDefault();


      const selectedRecipe =
        results[
          selectedIndex
        ];


      if (
        selectedRecipe
      ) {
        router.push(
          `/recipes/${selectedRecipe.slug}`,
        );

        setOpen(
          false,
        );
      }
    }
  }


  function handleBlur(
    event:
      React.FocusEvent<HTMLDivElement>,
  ) {
    const nextTarget =
      event.relatedTarget;


    if (
      nextTarget instanceof Node &&
      containerRef.current?.contains(
        nextTarget,
      )
    ) {
      return;
    }


    setOpen(
      false,
    );

    setSelectedIndex(
      -1,
    );
  }


  const searchBar = (
    <div className="cocihub-search-bar">
      <div className="cocihub-search-inner">
        <Search
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />


        <input
          type="search"
          role="combobox"
          name="search"
          value={
            query
          }
          placeholder={embedded ? "Busca una receta..." : "Buscar recetas..."}
          aria-label="Buscar recetas"
          aria-autocomplete="list"
          aria-expanded={listVisible}
          aria-controls={
            listVisible ? listboxId : undefined
          }
          aria-activedescendant={activeOptionId}
          autoComplete="off"
          onChange={
            (
              event,
            ) => {
              const nextQuery = event.target.value;

              const nextTrimmedQuery =
                nextQuery.trim();

              const canSearch =
                nextTrimmedQuery.length >=
                MIN_SEARCH_LENGTH;

              setQuery(nextQuery);

              if (
                nextTrimmedQuery !== trimmedQuery
              ) {
                setSearchError(null);
                setResults([]);
                setTotal(0);
                setSelectedIndex(-1);
                setLoading(canSearch);
              }

              if (canSearch) {
                if (!activated) setLoading(true);
                setActivated(true);
              }
              setOpen(canSearch);
            }
          }
          onFocus={
            () => {
              if (
                trimmedQuery.length >=
                MIN_SEARCH_LENGTH
              ) {
                if (!activated) {
                  setLoading(true);
                  setActivated(true);
                }
                setOpen(true);
              }
            }
          }
          onKeyDown={
            handleKeyDown
          }
          className="cocihub-search-input"
        />
      </div>


      <button
        type="submit"
        className="cocihub-button cocihub-button--primary cocihub-button--lg cocihub-search-submit"
      >
        Buscar
      </button>
    </div>
  );

  return (
    <div
      ref={
        containerRef
      }
      className={embedded
        ? "cocihub-catalogue-search relative min-w-0"
        : "relative mx-auto mt-9 max-w-4xl"}
      onBlur={
        handleBlur
      }
    >
      {embedded ? searchBar : (
        <form action="/recipes" method="get" role="search">
          {searchBar}
        </form>
      )}


      {open ? (
        <div
          className="absolute left-0 right-0 top-full z-40 cocihub-search-panel"
        >
          {embedded ? (
            <p className="px-4 pt-3 text-xs text-muted-foreground">
              Sugerencias de todo el recetario
            </p>
          ) : null}
          {loading ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 px-5 py-6 text-sm text-muted-foreground"
            >
              <LoaderCircle
                className="size-4 animate-spin cocihub-search-spinner"
                aria-hidden="true"
              />

              Buscando recetas...
            </div>
          ) : searchError ? (
            <div role="status" className="px-5 py-6 text-center">
              <p className="text-sm font-semibold cocihub-search-error">
                {searchError === "invalid"
                  ? "El texto de búsqueda no es válido"
                  : "No hemos podido cargar las sugerencias"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {searchError === "invalid"
                  ? "Prueba con un texto de búsqueda diferente."
                  : "Inténtalo de nuevo o utiliza Buscar."}
              </p>
            </div>
          ) : results.length >
            0 ? (
            <>
              <div
                id={listboxId}
                role="listbox"
                aria-label="Sugerencias de recetas"
                className="p-2"
              >
                {results.map(
                  (
                    recipe,
                    index,
                  ) => {
                    const difficultyLabel =
                      getDifficultyLabel(
                        recipe.difficulty,
                      );


                    return (
                      <Link
                        key={
                          recipe.id
                        }
                        href={`/recipes/${recipe.slug}`}
                        id={`${listboxId}-option-${index}`}
                        role="option"
                        tabIndex={-1}
                        aria-selected={
                          selectedIndex ===
                          index
                        }
                        onMouseEnter={
                          () =>
                            setSelectedIndex(
                              index,
                            )
                        }
                        onClick={
                          () =>
                            setOpen(
                              false,
                            )
                        }
                        className="cocihub-search-option"
                      >
                        <div className="cocihub-search-thumb">
                          {recipe.imageUrl ? (
                            <img
                              src={
                                recipe.imageUrl
                              }
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center cocihub-search-accent">
                              <ChefHat
                                className="size-6"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>


                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif text-base font-bold text-foreground">
                            {
                              recipe.title
                            }
                          </p>


                          {recipe.shortDescription ? (
                            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                              {
                                recipe.shortDescription
                              }
                            </p>
                          ) : null}


                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs cocihub-search-meta">
                            {recipe.totalMinutes >
                            0 ? (
                              <span className="inline-flex items-center gap-1">
                                <Clock3
                                  className="size-3.5 cocihub-search-accent"
                                  aria-hidden="true"
                                />

                                {
                                  recipe.totalMinutes
                                } min
                              </span>
                            ) : null}


                            {difficultyLabel ? (
                              <span>
                                {
                                  difficultyLabel
                                }
                              </span>
                            ) : null}
                          </div>
                        </div>


                        <ArrowRight
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  },
                )}
              </div>


              {embedded ? (
                <button
                  type="submit"
                  className="cocihub-search-all w-full cursor-pointer text-left"
                >
                  <span>Buscar con los filtros seleccionados</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={`/recipes?search=${encodeURIComponent(
                    trimmedQuery,
                  )}`}
                  onClick={
                    () =>
                      setOpen(
                        false,
                      )
                  }
                  className="cocihub-search-all"
                >
                  <span>
                    Ver todos los resultados para “
                    {
                      trimmedQuery
                    }
                    ”
                  </span>

                  <span className="text-xs font-medium text-muted-foreground">
                    {
                      total
                    }{" "}
                    {total ===
                    1
                      ? "resultado"
                      : "resultados"}
                  </span>
                </Link>
              )}
            </>
          ) : (
            <div
              role="status"
              className="px-5 py-6 text-center"
            >
              <p className="text-sm font-semibold text-foreground">
                No encontramos coincidencias
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Prueba con otro nombre de receta.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
