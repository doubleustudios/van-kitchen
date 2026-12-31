import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { joystick, type Joystick } from './joystick.ts';

const move = vi.fn();
let stick: Joystick;
beforeEach(() => {
  move.mockClear();
  stick = joystick(move);
  stick.element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
  stick.element.setPointerCapture = () => { throw new Error('No capture'); };
  document.body.replaceChildren(stick.element);
});
afterEach(() => stick.dispose());

const pointer = (target: EventTarget, type: string, x: number, y: number, pointerId = 1) =>
  target.dispatchEvent(new PointerEvent(type, { pointerId, button: 0, clientX: x, clientY: y, bubbles: true }));
const down = () => pointer(stick.element, 'pointerdown', 50, 50);

describe('joystick', () => {
  it('has a centered zero, an upward positive y, and clamps diagonals', () => {
    down();
    expect(move).toHaveBeenLastCalledWith(0, 0);
    pointer(stick.element, 'pointermove', 86, 14);
    expect(move.mock.lastCall![0]).toBeCloseTo(Math.SQRT1_2);
    expect(move.mock.lastCall![1]).toBeCloseTo(Math.SQRT1_2);
    pointer(window, 'pointerup', 86, 14);
    expect(move).toHaveBeenLastCalledWith(0, 0);
  });

  it('ignores other fingers and releases beyond the control if capture fails', () => {
    down();
    pointer(stick.element, 'pointermove', 86, 50);
    expect(move).toHaveBeenLastCalledWith(1, 0);
    pointer(stick.element, 'pointerup', 50, 50, 2);
    expect(move).toHaveBeenLastCalledWith(1, 0);
    pointer(document.body, 'pointerup', 200, 50);
    expect(move).toHaveBeenLastCalledWith(0, 0);
    expect(stick.element.classList.contains('is-pushed')).toBe(false);
  });

  it.each(['pointercancel', 'lostpointercapture'])('resets on %s', (type) => {
    down();
    pointer(stick.element, 'pointermove', 14, 50);
    pointer(stick.element, type, 14, 50);
    expect(move).toHaveBeenLastCalledWith(0, 0);
  });

  it('resets on blur and ignores old input after explicit release or disposal', () => {
    down();
    pointer(stick.element, 'pointermove', 86, 50);
    window.dispatchEvent(new Event('blur'));
    expect(move).toHaveBeenLastCalledWith(0, 0);
    down();
    pointer(stick.element, 'pointermove', 86, 50);
    stick.release();
    const count = move.mock.calls.length;
    stick.release();
    pointer(stick.element, 'pointermove', 50, 14);
    expect(move).toHaveBeenCalledTimes(count);
    stick.dispose();
    down();
    expect(move).toHaveBeenCalledTimes(count);
  });
});
