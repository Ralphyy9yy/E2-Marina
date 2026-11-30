export class DialogueSystem {
  constructor(atlas, audio) {
    this.atlas = atlas;
    this.audio = audio;
    this.active = false;
    this.lines = [];
    this.index = 0;
    this.charIndex = 0;
    this.typeTimer = 0;
    this.onClose = null;

    this.boxEl = document.getElementById('dialogue-box');
    this.nameEl = document.getElementById('dialogue-name');
    this.pageEl = document.getElementById('dialogue-page');
    this.textEl = document.getElementById('dialogue-text');
    this.portraitCanvas = document.getElementById('dialogue-portrait');
    this.portraitCtx = this.portraitCanvas.getContext('2d');
    this.portraitCtx.imageSmoothingEnabled = false;

    this.btnNext = document.getElementById('btn-dialogue-next');
    this.btnClose = document.getElementById('btn-dialogue-close');

    this.btnNext.addEventListener('click', () => this.advance());
    this.btnClose.addEventListener('click', () => this.close());
    this.boxEl.addEventListener('click', (e) => {
      if (e.target.tagName !== 'BUTTON') this.advance();
    });
  }

  open(speakerName, role, lines, onClose = null) {
    this.active = true;
    this.lines = lines;
    this.index = 0;
    this.charIndex = 0;
    this.typeTimer = 0;
    this.onClose = onClose;

    this.nameEl.textContent = speakerName;
    this.drawPortrait(role);
    this.boxEl.classList.remove('hidden');
    this.updateTextUI();
    this.audio.play('ui');
  }

  drawPortrait(role) {
    const ctx = this.portraitCtx;
    ctx.imageSmoothingEnabled = false;
    const width = this.portraitCanvas.width;
    const height = this.portraitCanvas.height;
    ctx.clearRect(0, 0, width, height);
    const character = this.atlas.characters[role];
    if (character?.portrait) {
      ctx.drawImage(character.portrait, 0, 0);
    } else if (character?.down?.[0]) {
      const sprite = character.down[0];
      const scale = Math.min((width - 2) / sprite.width, (height - 2) / sprite.height);
      const drawW = Math.round(sprite.width * scale);
      const drawH = Math.round(sprite.height * scale);
      ctx.drawImage(sprite, Math.round((width - drawW) / 2), height - 1 - drawH, drawW, drawH);
    }
  }

  updateTextUI() {
    const full = this.lines[this.index] || '';
    this.textEl.textContent = full.slice(0, this.charIndex);
    this.pageEl.textContent = `${this.index + 1}/${this.lines.length}`;
    this.btnNext.textContent = this.index >= this.lines.length - 1 ? 'DONE' : 'NEXT ▶';
  }

  update(dt) {
    if (!this.active) return;
    const full = this.lines[this.index] || '';
    if (this.charIndex < full.length) {
      this.typeTimer += dt;
      while (this.typeTimer >= 0.022 && this.charIndex < full.length) {
        this.typeTimer -= 0.022;
        this.charIndex++;
      }
      this.updateTextUI();
    }
  }

  advance() {
    if (!this.active) return;
    const full = this.lines[this.index] || '';
    if (this.charIndex < full.length) {
      this.charIndex = full.length;
      this.updateTextUI();
      return;
    }
    this.audio.play('ui');
    if (this.index < this.lines.length - 1) {
      this.index++;
      this.charIndex = 0;
      this.updateTextUI();
    } else {
      this.close();
    }
  }

  close() {
    if (!this.active) return;
    this.active = false;
    this.boxEl.classList.add('hidden');
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }
}
