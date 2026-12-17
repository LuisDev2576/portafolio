import type { ProjectKey } from '../analytics/model';
type Film = {
  id: ProjectKey;
  name: string;
  src: string;
  duration: string;
  title: string;
  poster: string;
  url: string;
  slides: string[];
};
export const films: Film[] = JSON.parse(document.querySelector<HTMLElement>('#admin')!.dataset.films!);
export function filmFor(id: string) {
  return films.find((f) => f.id === id);
}
export function durationOf(id: string) {
  const [m, s] = (filmFor(id)?.duration ?? '0:00').split(':').map(Number);
  return (m * 60 + s) * 1000;
}
