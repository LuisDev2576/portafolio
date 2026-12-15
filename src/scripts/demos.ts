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

function mountWeek(root: HTMLElement) {
  const habits = root.querySelectorAll<HTMLButtonElement>('[data-habit]');
  const progress = root.querySelector<HTMLElement>('[data-progress]')!;
  // Un bit por día, empezando el lunes. El ejemplo vive solo en esta pestaña.
  const week = [55, 29, 15, 17];
  let day = 4;
  function showDay() {
    let total = 0,
      completed = 0;
    habits.forEach((habit, index) => {
      const checked = Boolean(week[index] & (1 << day));
      habit.setAttribute('aria-pressed', String(checked));
      if (checked) completed++;
      for (let j = 0; j < 7; j++) total += (week[index] >> j) & 1;
    });
    const dayName = root.querySelector('[data-day="' + day + '"]')?.getAttribute('aria-label');
    progress.textContent =
      dayName + ' · ' + completed + ' de ' + habits.length + ' · ' + total + ' en la semana';
  }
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
    case 'licitaradar':
      mountOpportunities(root);
      break;
    case 'dia-a-dia':
      mountWeek(root);
      break;
    default:
      mountSamples(root);
  }
}
