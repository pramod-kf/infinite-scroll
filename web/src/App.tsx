import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { fetchItemsPage } from './api/items';
import type { FeedItem } from './types/items';
import './App.css';

const PAGE_LIMIT = 20;
/** Minimum loaded rows before “Jump to top” is allowed (two pages at default page size). */
const SHOW_JUMP_TO_TOP_AFTER_ITEMS = 40;
/** Hide “Jump to top” near the page top; show after scrolling at least this many px (window). */
const MIN_SCROLL_Y_FOR_JUMP_TOP = 120;

export default function App() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** Tracks vertical scroll so we hide “Jump to top” at the top of the page but keep it visible mid-list. */
  const [viewportScrollY, setViewportScrollY] = useState(0);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  /** Set true before prepending to `items`; next commit scrolls the window to the top. */
  const shouldScrollToTopAfterItemsChangeRef = useRef(false);

  const loadingRef = useRef(false);
  const nextCursorRef = useRef<string | null>(null);
  const hasMoreRef = useRef(true);

  useEffect(() => {
    nextCursorRef.current = nextCursor;
  }, [nextCursor]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  const fetchNextPage = useCallback(async (mode: 'initial' | 'more') => {
    if (loadingRef.current) {
      return;
    }

    if (mode === 'more' && !hasMoreRef.current) {
      return;
    }

    loadingRef.current = true;
    setErrorMessage(null);

    const shouldResetList = mode === 'initial';

    if (shouldResetList) {
      setInitialLoading(true);
      setItems([]);
      nextCursorRef.current = null;
      hasMoreRef.current = true;
    } else {
      setLoadingMore(true);
    }

    try {
      const cursor = shouldResetList ? undefined : nextCursorRef.current ?? undefined;
      if (!shouldResetList && !cursor) {
        return;
      }

      const page = await fetchItemsPage(cursor, PAGE_LIMIT);

      setItems((prev) => {
        const base = shouldResetList ? [] : prev;
        const existingIds = new Set(base.map((item) => item.id));
        const merged = [...base];

        for (const item of page.data) {
          if (!existingIds.has(item.id)) {
            merged.push(item);
            existingIds.add(item.id);
          }
        }

        return merged;
      });

      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
      nextCursorRef.current = page.nextCursor;
      hasMoreRef.current = page.hasMore;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error';
      setErrorMessage(message);
    } finally {
      loadingRef.current = false;
      setInitialLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void fetchNextPage('initial');
  }, [fetchNextPage]);

  const prependItemAtTop = useCallback((item: FeedItem) => {
    shouldScrollToTopAfterItemsChangeRef.current = true;
    setItems((prev) => [item, ...prev]);
  }, []);

  const addDemoItemAtTop = useCallback(() => {
    const id = `local-${Date.now()}`;
    prependItemAtTop({
      id,
      title: `New item (${new Date().toLocaleTimeString()})`,
      description: 'Prepended row — view scrolls to the top.',
      createdAt: new Date().toISOString(),
    });
  }, [prependItemAtTop]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const syncScroll = () => {
      setViewportScrollY(window.scrollY);
    };

    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll);
    syncScroll();

    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, []);

  /** After list length changes (e.g. infinite load), sync in case scroll changed without a scroll event. */
  useEffect(() => {
    setViewportScrollY(window.scrollY);
  }, [items.length]);

  const showJumpToTopFab =
    items.length >= SHOW_JUMP_TO_TOP_AFTER_ITEMS && viewportScrollY > MIN_SCROLL_Y_FOR_JUMP_TOP;

  useLayoutEffect(() => {
    if (!shouldScrollToTopAfterItemsChangeRef.current) {
      return;
    }
    shouldScrollToTopAfterItemsChangeRef.current = false;
    scrollToTop();
  }, [items, scrollToTop]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) {
          return;
        }

        void fetchNextPage('more');
      },
      {
        root: null,
        rootMargin: '400px 0px',
        threshold: 0,
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage]);

  const stats = useMemo(() => {
    return {
      loaded: items.length,
      cursor: nextCursor ?? 'start',
    };
  }, [items.length, nextCursor]);

  return (
    <div className="page" id="top">
      <header className="header">
        <div>
          <h1>Infinite scroll POC</h1>
          <p className="subtitle">
            React loads pages from NestJS using cursor pagination (<code>GET /items</code>).
          </p>
        </div>

        <div className="headerActions">
          <div className="stats">
            <div>
              <span className="label">Loaded items</span>
              <span className="value">{stats.loaded}</span>
            </div>
            <div>
              <span className="label">Next cursor</span>
              <span className="value mono">{stats.cursor}</span>
            </div>
          </div>
          <button type="button" className="button" onClick={addDemoItemAtTop}>
            Add item at top
          </button>
        </div>
      </header>

      <main className="main">
        {initialLoading ? (
          <div className="panel muted">Loading first page…</div>
        ) : null}

        <ul className="list" aria-busy={initialLoading || loadingMore}>
          {items.map((item) => (
            <li key={item.id} className="card">
              <div className="cardTitleRow">
                <div className="title">{item.title}</div>
                <div className="mono meta">{formatIso(item.createdAt)}</div>
              </div>
              <div className="description">{item.description}</div>
              <div className="mono tiny">id: {item.id}</div>
            </li>
          ))}
        </ul>

        <div ref={sentinelRef} className="sentinel" aria-hidden="true" />

        {loadingMore ? <div className="panel muted">Loading more…</div> : null}

        {!hasMore && !initialLoading ? (
          <div className="panel ok">End of results — everything is loaded.</div>
        ) : null}

        {errorMessage ? (
          <div className="panel error">
            <div>
              <strong>Could not load the next page.</strong>
              <div className="small">{errorMessage}</div>
            </div>
            <button
              type="button"
              className="button"
              onClick={() => void fetchNextPage(items.length === 0 ? 'initial' : 'more')}
            >
              Retry
            </button>
          </div>
        ) : null}
      </main>

      {showJumpToTopFab ? (
        <div className="jumpToTopFab" role="presentation">
          <button
            type="button"
            className="button jumpToTopFabButton"
            onClick={scrollToTop}
            aria-label="Scroll to top of page"
          >
            Jump to top
          </button>
        </div>
      ) : null}
    </div>
  );
}

function formatIso(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
