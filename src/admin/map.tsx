import { useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { isProject, labels, devices, type Route, type View, type Trace } from '../analytics/model';
import { titleOf, indexBy } from './stats';

type Props = { page: Route; device: View['device']; points: Trace[]; depth?: number };
export function Reference({ page, device, points, depth }: Props) {
  const src = isProject(page)
    ? '/media/' + page + '/map-' + device + '.webp'
    : '/assets/maps/' + page + '-' + device + '.webp';
  const scroller = useRef<HTMLDivElement>(null);
  const dots = useMemo(
    () =>
      [...indexBy(points, (p) => p.a + '-' + p.b)].map(([key, group]) => ({
        key,
        x: Math.max(0, Math.min(100, group[0].a || 0)),
        y: Math.max(0, Math.min(100, group[0].b || 0)),
        count: group.length,
        label:
          group.length === 1
            ? titleOf(group[0].i || '')
            : group.length + ' clics · ' + titleOf(group[0].i || ''),
      })),
    [points],
  );
  const current = dots[0]?.y;
  function scroll() {
    const node = scroller.current;
    if (!node) return;
    if (depth === undefined) {
      node.scrollTop = 0;
      return;
    }
    const height = node.scrollHeight;
    if (height <= node.clientHeight) return;
    const offset =
      current !== undefined
        ? (height * current) / 100 - node.clientHeight / 2
        : (height * depth) / 100 - node.clientHeight;
    node.scrollTo({
      top: Math.max(0, offset),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  useLayoutEffect(scroll, [src, depth, current]);
  return (
    <div
      ref={scroller}
      class={'reference ' + device}
      role="region"
      aria-label={'Vista de referencia · ' + labels[page] + ' · ' + devices[device]}
      tabIndex={0}
    >
      <div class="mock">
        <img alt="" src={src} onLoad={scroll} />
        {depth !== undefined && depth > 0 && (
          <span class="depth-line" style={{ top: Math.min(100, depth) + '%' }} />
        )}
        {dots.map((dot) => (
          <i
            key={dot.key}
            title={dot.label}
            style={{
              top: dot.y + '%',
              left: dot.x + '%',
              width: 11 + Math.min(17, 3 * Math.log2(dot.count)) + 'px',
            }}
          />
        ))}
      </div>
    </div>
  );
}
