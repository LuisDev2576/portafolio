import { DAY, pageAreas, isProject, type Route, type View, type Trace } from '../analytics/model';
import { films, durationOf } from './catalog';

// Los ejemplos existen solo en memoria. No usan el cliente ni la base de Firebase.
export function examples(now: number): View[] {
  const result: View[] = [];
  let seed = 54;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function int(n: number) {
    return Math.floor(random() * n);
  }
  for (let i = 0; i < 216; i++) {
    const first = i === 0;
    let start = now - (first ? 360000 : 900000 + int(29.8 * DAY));
    const uid = 'demo-' + (first ? 'lector' : int(130)),
      visit = 'session-' + i;
    const device = (['desktop', 'mobile', 'mobile', 'desktop', 'tablet'] as const)[int(5)];
    const source = (['linkedin', 'github', 'linkedin', 'direct', 'direct', 'search', 'other'] as const)[
      int(7)
    ];
    const project = first ? 'idoc' : films[int(films.length)].id;
    const route: Route[] = ['home'];
    if (first || random() > 0.18) route.push(project);
    if (!first && random() > 0.67) route.push(films[int(films.length)].id);
    if (first || random() > 0.5) route.push('profile');
    if (route.at(-1) === 'profile' && (first || random() > 0.52)) route.push('cv');
    for (const [idx, page] of route.entries()) {
      const duration = durationOf(page),
        sections: Record<string, number> = {};
      const events: Trace[] = [{ t: 0, k: 'open' }];
      const depth = first ? 100 : Math.min(100, 35 + int(89));
      let t = 1200;
      const add = (value: Omit<Trace, 't'>) => events.push({ ...value, t });
      const click = (i: string, x: number, y: number) => add({ k: 'click', i, a: x, b: y, c: depth });
      add({ k: 'depth', a: Math.min(38, depth) });
      if (isProject(page) && (first || random() > 0.28)) {
        t += 1800;
        click('start', 16, device === 'mobile' ? 22 : 36);
        add({ k: 'play', a: 0 });
        const end = first ? 17000 : Math.min(duration, 2000 + int(duration * 1.3));
        add({ k: 'watch', a: 0, b: end, c: end });
        t += end;
        let finish = end;
        if (first || (end < duration * 0.65 && random() > 0.7)) {
          const at = first ? 40000 : Math.round(duration * 0.7);
          add({ k: 'seek', a: end, b: at });
          t += 400;
          finish = Math.min(duration, at + 8500);
          add({ k: 'watch', a: at, b: finish, c: finish - at });
          t += finish - at;
        }
        add({ k: finish >= duration ? 'finish' : 'pause', a: finish });
        t += 1250;
        add({ k: 'close', a: finish });
        sections.film = t;
      }
      const blocks = pageAreas(page);
      for (const [j, area] of blocks.entries()) {
        if ((j + 1) / blocks.length > depth / 100 && area !== 'film') continue;
        if (area.startsWith('card-') && area !== 'card-' + project && random() > 0.36) continue;
        if (area === 'demo') {
          if (!first && random() < 0.58) continue;
          click('try', device === 'mobile' ? 31 : 22, device === 'mobile' ? 59 : 77);
          t += 1500;
        }
        sections[area] ??= 1300 + int(page === 'cv' ? 8200 : 5600);
        add({ k: 'seen', i: area, a: Math.min(depth, Math.round(35 + (j * 65) / blocks.length)) });
        if (!area.startsWith('reader-')) t += Math.round(sections[area] * (page === 'cv' ? 1 : 0.54));
      }
      if (isProject(page)) {
        sections['slide-1'] = 2800;
        if (random() > 0.52) {
          click('slide-2', 20, 66);
          sections['slide-2'] = 2400;
          t += 2400;
        }
      }
      if (page === 'home') sections['preview-' + project] = 4200;
      add({ k: 'depth', a: depth });
      t += int(5000);
      const next = route[idx + 1];
      if (next === 'cv')
        click(
          'read',
          device === 'mobile' ? 24 : 14,
          device === 'mobile' ? 23 : device === 'tablet' ? 41 : 51,
        );
      else if (next === 'profile') click('nav-profile', device === 'mobile' ? 66 : 77, 3);
      else if (next && isProject(next)) {
        const card = ['aurea-studio', 'casa-sonada', 'idoc', 'funnycat', 'dia-a-dia'].indexOf(next);
        const x = device === 'mobile' ? 50 : [22, 50, 78, 29, 71][card];
        const y = device === 'mobile' ? [42, 51, 61, 75, 84][card] : card < 3 ? 45 : 76;
        if (page === 'home') click('card-' + next, x + int(12) - 6, y + int(5) - 2);
        else click('switch-' + next, 10 + 20 * films.findIndex((f) => f.id === next), 8);
      } else if (page === 'cv' || (page === 'profile' && random() > 0.56))
        click(
          page === 'cv' ? 'cv-reader' : 'cv-profile',
          page === 'cv' ? 80 : 12,
          page === 'cv' ? 5 : device === 'mobile' ? 21 : 48,
        );
      else if (random() > 0.7) click('github', 89, 92);
      t += 700;
      add({ k: 'leave' });
      result.push({
        id: 'example-' + result.length,
        active: t,
        started: start,
        updated: start + t,
        uid,
        visit,
        page,
        seq: 3,
        device,
        source: idx ? 'internal' : source,
        duration,
        depth,
        consent: 1,
        sections,
        events,
      });
      start += t + 600;
    }
  }
  return result;
}
