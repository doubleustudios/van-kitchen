/**
 * Makes a button act when it is let go. Sliding off before letting go cancels
 * the press, and sliding back on brings it back, the same for a mouse, a finger
 * and the keyboard.
 *
 * The browser's own click is not enough: a small wobble of a child's finger
 * cancels it, and holding Enter repeats it.
 */
export function onPress(button: HTMLButtonElement, act: () => void): void {
  let pointer: number | null = null;
  let key: string | null = null;
  let active: AbortController | null = null;

  const show = (pressed: boolean) => button.classList.toggle('is-pressed', pressed);
  const isOver = (event: PointerEvent) => {
    const box = button.getBoundingClientRect();
    return (
      event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
    );
  };
  const cancel = () => {
    pointer = null;
    active?.abort();
    active = null;
    key = null;
    show(false);
  };

  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer !== null || button.disabled) return;
    pointer = event.pointerId;
    active = new AbortController();
    const options = { signal: active.signal, capture: true };
    window.addEventListener('pointermove', move, options);
    window.addEventListener('pointerup', letGo, options);
    window.addEventListener('pointercancel', cancelPointer, options);
    window.addEventListener('blur', cancel, { signal: active.signal });
    window.addEventListener('pagehide', cancel, options);
    document.addEventListener('visibilitychange', hidden, options);
    try {
      button.setPointerCapture(event.pointerId);
    } catch {
      // Window listeners handle release outside when native capture fails.
    }
    show(true);
  });
  const move = (event: PointerEvent) => {
    if (event.pointerId === pointer) show(isOver(event));
  };
  const letGo = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    const inside = isOver(event);
    cancel();
    if (inside && !button.disabled && button.isConnected) act();
  };
  const cancelPointer = (event: PointerEvent) => {
    if (event.pointerId === pointer) cancel();
  };
  const hidden = () => {
    if (document.hidden) cancel();
  };
  button.addEventListener('lostpointercapture', cancelPointer);
  // Only for the keyboard. Safari on a Mac takes focus off a button as the mouse
  // presses it, which must not cancel the press.
  button.addEventListener('blur', () => {
    if (key !== null) cancel();
  });

  button.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (event.repeat || button.disabled) return;
    key = event.key;
    show(true);
  });
  button.addEventListener('keyup', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (event.key !== key) return;
    cancel();
    if (!button.disabled) act();
  });

  // Screen readers and other assistive tools click without a pointer or a key.
  button.addEventListener('click', (event) => {
    if (event.detail === 0 && !button.disabled) act();
  });
}
