export class InputManager {
  constructor() {
    this.keys = new Set();
    this.virtualDirs = { up: false, down: false, left: false, right: false };
    this.queuedActions = new Set();

    this._onKeyDown = (e) => {
      const code = e.code;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
      ) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'KeyE' || code === 'Space') this.queuedActions.add('interact');
        if (code === 'KeyQ') this.queuedActions.add('disembark');
        if (code === 'Escape') this.queuedActions.add('pause');
        if (code === 'KeyI') this.queuedActions.add('bag');
        if (code === 'KeyM') this.queuedActions.add('map');
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.resetVirtual();
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  setVirtualDir(dir, active) {
    this.virtualDirs[dir] = active;
  }

  triggerAction(action) {
    this.queuedActions.add(action);
  }

  consumeAction(action) {
    if (this.queuedActions.has(action)) {
      this.queuedActions.delete(action);
      return true;
    }
    return false;
  }

  resetVirtual() {
    this.virtualDirs.up = false;
    this.virtualDirs.down = false;
    this.virtualDirs.left = false;
    this.virtualDirs.right = false;
  }

  getMoveVector() {
    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualDirs.up) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualDirs.down) dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualDirs.left) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualDirs.right) dx += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }
    return { dx, dy };
  }

  isRunning() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
