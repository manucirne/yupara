import { useEffect, useRef, useState } from 'react';
import type { SiteContent } from '../api';
import { PREVIEW_DATA, PREVIEW_READY } from '../site/content-context';

type Device = 'desktop' | 'mobile';

const DEVICE_WIDTH: Record<Device, string> = { desktop: '100%', mobile: '390px' };

/**
 * The real site, rendered from the unsaved draft.
 *
 * It has to be an iframe rather than a scaled <div>: the stylesheet sizes
 * almost everything in `vw` units, which inside a narrow container would still
 * measure the full browser window and show a layout that is not the real one.
 * An iframe gives the preview its own viewport, which also makes the
 * desktop/mobile switch honest.
 */
export function LivePreview({ content, path }: { content: SiteContent; path: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [ready, setReady] = useState(false);

  // The iframe announces itself on every load, including after the visitor
  // clicks a link inside the preview.
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === PREVIEW_READY) setReady(true);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Debounced so a burst of keystrokes re-renders the site once, not per key.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      frame.current?.contentWindow?.postMessage(
        { type: PREVIEW_DATA, content },
        window.location.origin,
      );
    }, 150);
    return () => window.clearTimeout(timer);
  }, [content, ready]);

  useEffect(() => setReady(false), [path]);

  return (
    <div className="preview">
      <div className="preview-bar">
        <span className="preview-path">{path}</span>
        <div className="preview-devices" role="group" aria-label="Largura da pré-visualização">
          {(['desktop', 'mobile'] as Device[]).map((option) => (
            <button
              type="button"
              key={option}
              className={device === option ? 'is-active' : ''}
              onClick={() => setDevice(option)}
              aria-pressed={device === option}
            >
              {option === 'desktop' ? 'Computador' : 'Celular'}
            </button>
          ))}
        </div>
        <a href={path} target="_blank" rel="noreferrer">Abrir página ↗</a>
      </div>

      <div className="preview-stage">
        <iframe
          ref={frame}
          key={path}
          title="Pré-visualização do site"
          src={`${path}?preview=1`}
          style={{ width: DEVICE_WIDTH[device] }}
        />
      </div>
    </div>
  );
}
