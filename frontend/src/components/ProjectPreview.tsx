import { useCallback, useEffect, useRef, useState } from 'react';
import type { Project } from '../types';

interface Props {
  project: Project;
  projects?: Project[];
}

/** Keep decoded screenshots mounted so slow responses cannot replace a newer selection. */
export default function ProjectPreview({ project, projects }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(!projects);
  const [status, setStatus] = useState<Record<string, 'ready' | 'failed'>>({});
  const [previous, setPrevious] = useState<string | null>(null);
  const url = project.screenshotUrl;
  const loading = !!url && !status[url];
  const visible = loading ? previous : url && status[url] === 'ready' ? url : null;

  const decode = useCallback((image: HTMLImageElement) => {
    const src = image.getAttribute('src');
    if (!src) return;
    const mark = (result: 'ready' | 'failed') =>
      setStatus(prev => prev[src] === result ? prev : { ...prev, [src]: result });
    image.decode().then(() => mark('ready'), () => mark('failed'));
  }, []);

  useEffect(() => {
    // A prerendered image may have finished loading before React attached onLoad.
    const image = frame.current?.querySelector('img');
    if (image?.complete) decode(image);
  }, [decode]);

  useEffect(() => {
    if (near || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: '500px' });
    observer.observe(frame.current.closest('section') ?? frame.current);
    return () => observer.disconnect();
  }, [near]);

  useEffect(() => {
    if (!loading) setPrevious(visible);
  }, [loading, visible]);

  return (
    <div ref={frame} aria-busy={loading}
      className="relative grid min-w-0 overflow-hidden border-2 border-ink bg-cream">
      <div className="col-start-1 row-start-1 aspect-video w-full" />
      {!visible && (
        <div className="term-lines col-start-1 row-start-1 flex flex-col justify-center bg-[#efe9d8] p-4 font-mono text-xs font-bold leading-relaxed text-royal">
          {project.panelLines.map((line) => <p key={line}>{line}</p>)}
          <p className="mt-3 text-[11px] tracking-wider text-ink">{project.panelFooter}</p>
        </div>
      )}
      {(projects ?? [project]).map((item) => {
        const src = item.screenshotUrl;
        if (!src || (!near && src !== url && src !== visible)) return null;
        const show = visible === src;
        return (
          <img key={src} src={src} alt={item.screenshotAlt ?? `${item.name} preview`}
            width={960} height={540} loading={near ? 'eager' : 'lazy'}
            aria-hidden={!show || loading}
            onLoad={event => decode(event.currentTarget)}
            onError={() => setStatus(prev => ({ ...prev, [src]: 'failed' }))}
            className={`absolute inset-0 size-full object-contain motion-safe:transition-opacity motion-safe:duration-250 ${show ? 'opacity-100' : 'opacity-0'}`}
          />
        );
      })}
      {loading && (
        <span className="absolute inset-x-0 bottom-0 bg-ink px-3 py-2 font-mono text-xs font-bold text-white">
          Loading {project.name}…
        </span>
      )}
    </div>
  );
}
