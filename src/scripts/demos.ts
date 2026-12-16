function options(
  root: HTMLElement,
  attribute: string,
  onSelect: (button: HTMLButtonElement, index: number) => void,
) {
  const buttons = root.querySelectorAll<HTMLButtonElement>('[' + attribute + ']');
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => {
      for (const el of buttons) el.setAttribute('aria-pressed', String(el === button));
      onSelect(button, i);
    });
  });
}

function mountSamples(root: HTMLElement) {
  const image = root.querySelector<HTMLImageElement>('[data-demo-image]')!;
  const label = root.querySelector('[data-location]');
  options(root, 'data-source', (button) => {
    image.src = button.dataset.source!;
    image.alt = button.dataset.label!;
    if (label) label.textContent = button.dataset.locationLabel!;
  });
}

function mountOpportunities(root: HTMLElement) {
  const list = root.querySelector('ol')!;
  const offers = [...list.querySelectorAll('li')];
  const ranking = root.querySelector('[data-ranking]')!;
  options(root, 'data-sector', (button, index) => {
    ranking.textContent =
      'Por afinidad con el perfil de ' + button.textContent?.toLocaleLowerCase('es');
    for (let i = 0; i < offers.length; i++) list.append(offers[(index + i) % offers.length]);
  });
}

function mountFabrics(root: HTMLElement) {
  const photo = root.querySelector<HTMLImageElement>('[data-model-image]')!;
  const title = root.querySelector('[data-fabric-title]')!;
  const message = root.querySelector('[data-message]')!;
  let request = 0;
  async function change() {
    const current = ++request;
    const model = root.querySelector<HTMLButtonElement>('[data-model][aria-pressed="true"]')!;
    const swatch = root.querySelector<HTMLButtonElement>('[data-fabric][aria-pressed="true"]')!;
    const name = model.textContent!.trim();
    const fabric = swatch.title;
    const next = new Image();
    const src = '/media/funnycat/telas/' + model.dataset.model + '-' + swatch.dataset.fabric + '.webp';
    title.textContent = fabric;
    photo.setAttribute('aria-busy', 'true');
    message.textContent =
      'Hola, Funny Cat. Me interesa el gimnasio ' + name + ' en tela ' + fabric + '.';
    next.src = src;
    try {
      await next.decode();
      if (current !== request) return;
      photo.src = src;
      photo.alt = 'Gimnasio ' + name + ' en tela ' + fabric;
      photo.hidden = false;
    } catch {
      if (current !== request) return;
      photo.hidden = true;
      message.textContent =
        'No se pudo cargar esta tela. Prueba otra muestra o vuelve a seleccionarla.';
    } finally {
      if (current === request) photo.removeAttribute('aria-busy');
    }
  }
  options(root, 'data-model', change);
  options(root, 'data-fabric', change);
}

function mountWeek(root: HTMLElement) {
  const habits = [...root.querySelectorAll<HTMLButtonElement>('[data-habit]')];
  const progress = root.querySelector<HTMLElement>('[data-progress]')!;
  // Un bit por día, empezando el lunes. El ejemplo vive solo en esta pestaña.
  const week = [55, 29, 15, 17];
  let day = 4;
  let group = 'Todos';
  function showDay() {
    let total = 0,
      completed = 0;
    habits.forEach((habit, index) => {
      habit.hidden = group !== 'Todos' && group !== habit.dataset.group;
      if (habit.hidden) return;
      const checked = Boolean(week[index] & (1 << day));
      habit.setAttribute('aria-pressed', String(checked));
      if (checked) completed++;
      habit.querySelectorAll('.habit-week i').forEach((mark, j) => {
        const done = Boolean(week[index] & (1 << j));
        mark.toggleAttribute('data-done', done);
        mark.toggleAttribute('data-selected', j === day);
        if (done) total++;
      });
    });
    const dayName = root.querySelector('[data-day="' + day + '"]')?.getAttribute('aria-label');
    progress.textContent =
      dayName +
      ' · ' +
      completed +
      ' de ' +
      habits.filter((h) => !h.hidden).length +
      ' · ' +
      total +
      ' en la semana';
  }
  options(root, 'data-filter', (button) => {
    group = button.dataset.filter!;
    showDay();
  });
  options(root, 'data-day', (_, i) => {
    day = i;
    showDay();
  });
  habits.forEach((habit, i) =>
    habit.addEventListener('click', () => {
      week[i] ^= 1 << day;
      showDay();
    }),
  );
  showDay();
}

export async function mountDemo(root: HTMLElement) {
  switch (root.dataset.demo) {
    case 'funnycat':
      mountFabrics(root);
      break;
    case 'casa-sonada':
      try {
        const { mountHouse } = await import('./house');
        await mountHouse(root);
      } catch {
        // La imagen estática sigue disponible si el navegador no puede leer el modelo.
        root.querySelector('canvas')!.hidden = true;
        root.querySelector<HTMLElement>('.model-toolbar [role=group]')!.hidden = true;
        root.querySelector('[data-model-status]')!.textContent =
          'Vista previa de la maqueta. No se pudo cargar el modelo interactivo.';
      }
      break;
    case 'dia-a-dia':
      mountWeek(root);
      break;
    default:
      if (root.querySelector('[data-sector]')) mountOpportunities(root);
      else mountSamples(root);
  }
}
