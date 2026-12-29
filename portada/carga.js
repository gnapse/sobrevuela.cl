// The scene reports weighted milestones, not an estimate of remaining time.
export function loading() {
  const screen = document.getElementById('load'),
    status = screen.querySelector('[role=status]'),
    meter = screen.querySelector('progress'),
    number = screen.querySelector('b');
  let last = -1;
  function update(value, label) {
    if (!screen.contains(meter)) return;
    const percent = Math.floor(value * 100);
    if (percent < last) return;
    if (label && status.textContent !== label) status.textContent = label;
    if (!percent || percent === last) return;
    last = percent;
    meter.value = percent;
    number.textContent = percent + '%';
  }
  function finish() {
    update(1, 'Vuelo listo');
    screen.className = 'off';
    screen.setAttribute('aria-hidden', 'true');
  }
  return { update, finish };
}
