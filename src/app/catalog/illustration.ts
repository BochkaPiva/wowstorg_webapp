/** Decorative fallback only. Never replace an actual inventory photograph. */
export function catalogIllustration(name: string) {
  return /лототрон/i.test(name) ? "drum" : /дженг/i.test(name) ? "jenga" : /колесо фортуны/i.test(name) ? "wheel" : null;
}
