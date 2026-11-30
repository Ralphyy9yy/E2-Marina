export class MobileControls {
  constructor(input, audio) {
    this.input = input;
    this.audio = audio;
    this.isTouchDevice =
      window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
      window.innerWidth <= 820;

    const dpadBtns = document.querySelectorAll('.dpad-btn');
    dpadBtns.forEach((btn) => {
      const dir = btn.dataset.dir;
      const start = (e) => {
        e.preventDefault();
        this.audio.unlock();
        this.isTouchDevice = true;
        btn.classList.add('active');
        this.input.setVirtualDir(dir, true);
      };
      const end = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        this.input.setVirtualDir(dir, false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('pointerleave', end);
    });

    const btnA = document.getElementById('btn-mobile-a');
    const btnB = document.getElementById('btn-mobile-b');

    const bindAction = (btn, action) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        this.isTouchDevice = true;
        btn.classList.add('active');
        this.input.triggerAction(action);
      });
      const release = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    };

    bindAction(btnA, 'interact');
    bindAction(btnB, 'bag');
  }
}
