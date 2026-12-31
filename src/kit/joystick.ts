export interface Joystick {
  readonly element: HTMLElement;
  /** Reset input when the game pauses, the screen changes or the control is no longer usable. */
  release(): void;
  /** Reset input and detach event listeners when this control is no longer needed. */
  dispose(): void;
}

/**
 * Optional pointer control: x is right, y is up, magnitude is at most one.
 * The game owns movement rules and must provide equivalent keyboard gameplay.
 */
export function joystick(onPush: (x: number, y: number) => void): Joystick {
  const element = document.createElement('div');
  element.className = 'joystick';
  element.setAttribute('aria-hidden', 'true');
  const knob = document.createElement('div');
  knob.className = 'joystick-knob';
  element.append(knob);
  const lifetime = new AbortController();
  let active: AbortController | null = null;
  let pointer: number | null = null;

  const push = (x: number, y: number) => {
    knob.style.transform = `translate(${x * 50}%, ${-y * 50}%)`;
    onPush(x, y);
  };
  const release = () => {
    const id = pointer;
    if (id === null) return;
    pointer = null;
    active?.abort();
    active = null;
    try {
      if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
    } catch {
      // The browser may already have ended this pointer.
    }
    element.classList.remove('is-pushed');
    push(0, 0);
  };
  const follow = (event: PointerEvent) => {
    const box = element.getBoundingClientRect();
    const reach = Math.min(box.width, box.height) * 0.36;
    if (!(reach > 0) || !Number.isFinite(reach)) {
      release();
      return;
    }
    const x = (event.clientX - box.left - box.width / 2) / reach;
    const y = (box.top + box.height / 2 - event.clientY) / reach;
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      release();
      return;
    }
    const far = Math.max(1, Math.hypot(x, y));
    push(x / far, y / far);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId === pointer) follow(event);
  };
  const letGo = (event: PointerEvent) => {
    if (event.pointerId === pointer) release();
  };
  const visibility = () => {
    if (document.hidden) release();
  };

  element.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer !== null) return;
    pointer = event.pointerId;
    active = new AbortController();
    const options = { signal: active.signal, capture: true };
    // Window listeners cover the case where native capture is unsupported or fails.
    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerup', letGo, options);
    window.addEventListener('pointercancel', letGo, options);
    window.addEventListener('blur', release, { signal: active.signal });
    window.addEventListener('pagehide', release, options);
    document.addEventListener('visibilitychange', visibility, options);
    try {
      element.setPointerCapture(event.pointerId);
    } catch {
      // A pointer released beyond the control is still handled by the listeners above.
    }
    element.classList.add('is-pushed');
    follow(event);
  }, { signal: lifetime.signal });
  element.addEventListener('lostpointercapture', letGo, { signal: lifetime.signal });
  return { element, release, dispose() { release(); lifetime.abort(); } };
}
