// The opening path is different from the camera used to explore. Stay on the path
// while paused so the free camera's limits do not change the view or the time.
export function opening(duration, linked) {
  let active = !linked,
    paused = false,
    start,
    // With reduced motion draw just the last frame, including the usual arrival.
    progress = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0;
  return {
    get active() {
      return active;
    },
    get playing() {
      return active && !paused;
    },
    get progress() {
      return progress;
    },
    frame(t) {
      if (!paused) {
        if (start === undefined) start = t - progress * duration;
        else progress = Math.min(1, Math.max(0, (t - start) / duration));
      }
      return progress;
    },
    connect(hands, restart) {
      hands.playing(this.playing);
      document.getElementById('play').onclick = () => {
        if (!active) restart();
        this.toggle();
        hands.playing(this.playing, paused);
      };
    },
    toggle() {
      if (!active) {
        start = performance.now();
        progress = 0;
        active = true;
        paused = false;
      } else {
        paused = !paused;
        start = undefined;
      }
    },
    stop() {
      active = false;
    },
  };
}
