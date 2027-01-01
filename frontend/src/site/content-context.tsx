import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { content as contentApi } from '../api';
import type { MediaItem, SiteContent, ThemeColors } from '../api';

type State = { data: SiteContent | null; error: string | null };

const ContentContext = createContext<State>({ data: null, error: null });

/** The admin preview loads the site with ?preview=1 and feeds it a draft. */
export const PREVIEW_READY = 'yupara:preview-ready';
export const PREVIEW_DATA = 'yupara:preview-data';

export function isPreview(): boolean {
  return new URLSearchParams(window.location.search).has('preview');
}

/**
 * Loads the site content once and shares it with every component.
 *
 * Previously each of Header, Footer and the page called useOverview()
 * separately, so one navigation cost three identical requests.
 */
export function ContentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ data: null, error: null });
  const preview = isPreview();

  useEffect(() => {
    if (preview) return;
    let cancelled = false;
    contentApi
      .getSiteContent()
      .then((data) => !cancelled && setState({ data, error: null }))
      .catch((err) => !cancelled && setState({ data: null, error: err?.message ?? 'Erro ao carregar o conteúdo.' }));
    return () => {
      cancelled = true;
    };
  }, [preview]);

  useEffect(() => {
    if (!preview) return;

    function onMessage(event: MessageEvent) {
      // The admin serves the iframe from this same origin.
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== PREVIEW_DATA) return;
      setState({ data: event.data.content as SiteContent, error: null });
    }

    window.addEventListener('message', onMessage);
    // Ask for the draft on every load, so navigating inside the preview
    // does not leave the iframe empty.
    window.parent?.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [preview]);

  useApplyTheme(state.data);

  return <ContentContext.Provider value={state}>{children}</ContentContext.Provider>;
}

/** Renders the site from data held by the admin instead of the API. */
export function StaticContentProvider({ data, children }: { data: SiteContent; children: ReactNode }) {
  const value = useMemo(() => ({ data, error: null }), [data]);
  useApplyTheme(data);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContentState(): State {
  return useContext(ContentContext);
}

export function useContent(): SiteContent | null {
  return useContext(ContentContext).data;
}

/** `t('home.hero.title', 'A floresta te espera.')` */
export function useText(): (key: string, fallback?: string) => string {
  const data = useContent();
  const map = useMemo(
    () => Object.fromEntries((data?.content_blocks ?? []).map((block) => [block.key, block.value])),
    [data?.content_blocks],
  );
  return (key: string, fallback = '') => map[key] || fallback;
}

export function useSiteImage(): (key: string) => MediaItem | null {
  const data = useContent();
  const map = useMemo(
    () => Object.fromEntries((data?.site_images ?? []).map((image) => [image.key, image.media])),
    [data?.site_images],
  );
  return (key: string) => map[key] ?? null;
}

/** Maps the admin's theme onto the CSS variables the stylesheet already uses. */
const THEME_VARS: Record<keyof ThemeColors, string> = {
  primary: '--forest',
  secondary: '--gold',
  background: '--cream',
  surface: '--surface',
  text: '--ink',
  muted: '--muted',
};

function useApplyTheme(data: SiteContent | null): void {
  const theme = data?.site_settings.theme;
  useEffect(() => {
    if (!theme?.customized) return;
    const root = document.documentElement;
    const entries = Object.entries(THEME_VARS) as [keyof ThemeColors, string][];
    for (const [key, cssVar] of entries) {
      root.style.setProperty(cssVar, theme.current[key]);
    }
    return () => {
      for (const [, cssVar] of entries) root.style.removeProperty(cssVar);
    };
  }, [theme?.customized, theme?.current]);
}
