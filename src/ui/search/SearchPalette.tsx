import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
import { type SearchDocument, type SearchResult, search } from "@/modules/search/client";
import { Icon } from "../icons/Icon";
import { highlightTerms } from "./highlight";
import { SearchButton } from "./SearchButton";

interface SearchPaletteProps {
  /** Loads the search index; called on the first opening only. */
  readonly loadIndex: () => Promise<readonly SearchDocument[]>;
  readonly navigate: (url: string) => void;
}

const MINIMUM_QUERY_LENGTH = 2;

function Highlighted(props: { readonly text: string; readonly query: string }) {
  return (
    <For each={highlightTerms(props.text, props.query)}>
      {(part) => (part.isMatch ? <mark>{part.text}</mark> : part.text)}
    </For>
  );
}

/** Search palette: a modal dialog with a combobox listing the matching sections. */
export function SearchPalette(props: SearchPaletteProps) {
  const listboxId = createUniqueId();
  const optionId = (index: number) => `${listboxId}-option-${index}`;
  let dialog: HTMLDialogElement | undefined;
  let input: HTMLInputElement | undefined;
  let isIndexRequested = false;

  const [documents, setDocuments] = createSignal<readonly SearchDocument[]>();
  const [isIndexUnavailable, setIndexUnavailable] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const [activeIndex, setActiveIndex] = createSignal(-1);

  const results = createMemo<SearchResult[]>(() => {
    const loaded = documents();
    return loaded ? search(loaded, query()) : [];
  });

  const status = () => {
    if (isIndexUnavailable()) return "La recherche est indisponible pour le moment.";
    if (query().trim().length < MINIMUM_QUERY_LENGTH) return "Tape au moins deux caractères.";
    if (!documents()) return "Chargement de l'index…";
    const count = results().length;
    if (count === 0) return `Aucun résultat pour « ${query().trim()} ».`;
    return count === 1 ? "1 résultat." : `${count} résultats.`;
  };

  const open = () => {
    if (!isIndexRequested) {
      isIndexRequested = true;
      props.loadIndex().then(setDocuments, () => setIndexUnavailable(true));
    }
    dialog?.showModal();
    input?.focus();
  };

  const close = () => dialog?.close();

  const openResult = (result: SearchResult | undefined) => {
    if (!result) return;
    close();
    props.navigate(result.url);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const count = results().length;
    if (event.key === "ArrowDown" && count > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % count);
    } else if (event.key === "ArrowUp" && count > 0) {
      event.preventDefault();
      setActiveIndex((current) => (current <= 0 ? count - 1 : current - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      openResult(results()[Math.max(activeIndex(), 0)]);
    }
  };

  return (
    <>
      <SearchButton onClick={open} />
      <dialog ref={dialog} class="md-search-dialog" aria-label="Rechercher dans la documentation">
        <div class="md-search">
          <Icon name="search" class="size-[18px] shrink-0" />
          <input
            ref={input}
            type="search"
            role="combobox"
            aria-label="Rechercher dans la documentation"
            aria-autocomplete="list"
            aria-controls={listboxId}
            aria-expanded={results().length > 0}
            aria-activedescendant={activeIndex() >= 0 ? optionId(activeIndex()) : undefined}
            placeholder="Une notion, une techno, un hook…"
            autocomplete="off"
            value={query()}
            onInput={(event) => {
              setQuery(event.currentTarget.value);
              setActiveIndex(-1);
            }}
            onKeyDown={onKeyDown}
          />
          <button type="button" class="md-search-dialog__close" onClick={close}>
            <span class="sr-only">Fermer la recherche</span>
            <span class="md-search-dialog__shortcut" aria-hidden="true">
              Échap
            </span>
          </button>
        </div>
        <p role="status" class="md-search-dialog__status">
          {status()}
        </p>
        <div id={listboxId} role="listbox" aria-label="Résultats" class="md-search-dialog__results">
          <For each={results()}>
            {(result, index) => (
              // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: combobox pattern, the options stay unfocused and the field handles the keyboard (arrows, Enter) through aria-activedescendant.
              <div
                id={optionId(index())}
                role="option"
                aria-selected={index() === activeIndex()}
                class="md-search-result"
                onClick={() => openResult(result)}
                onMouseMove={() => setActiveIndex(index())}
              >
                <span class="md-search-result__title">
                  <Highlighted text={result.title} query={query()} />
                  <Show when={result.heading}>
                    {(heading) => (
                      <span class="md-search-result__heading">
                        {" › "}
                        <Highlighted text={heading()} query={query()} />
                      </span>
                    )}
                  </Show>
                </span>
                <span class="md-search-result__excerpt">
                  <Highlighted text={result.excerpt} query={query()} />
                </span>
              </div>
            )}
          </For>
        </div>
      </dialog>
    </>
  );
}
