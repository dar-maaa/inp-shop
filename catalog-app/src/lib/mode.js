export function getModeFromLocation(search = window.location.search) {
  const params = new URLSearchParams(search);
  const mode = params.get('mode');
  return mode === 'optimized' ? 'optimized' : 'baseline';
}

export function modeLabel(mode) {
  return mode === 'optimized' ? 'Оптимізований' : 'Базовий';
}
