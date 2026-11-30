export class InteractionManager {
  constructor() {
    this.currentTarget = null;
  }

  update(player, interactables) {
    let best = null;
    let bestDist = Infinity;
    let bestPriority = -Infinity;

    for (const item of interactables) {
      if (item.disabled) continue;
      const dx = item.x - player.centerX;
      const dy = item.y - player.centerY;
      const dist = Math.hypot(dx, dy);
      const maxRange = item.range ?? 24;
      const priority = item.priority || 0;
      if (dist <= maxRange && (priority > bestPriority || (priority === bestPriority && dist < bestDist))) {
        best = item;
        bestDist = dist;
        bestPriority = priority;
      }
    }
    this.currentTarget = best;
  }

  renderPrompt(ctx, isMobile = false) {
    if (!this.currentTarget) return;
    const t = this.currentTarget;
    const keyHint = isMobile ? 'A' : 'E';
    const text = `${t.label} [${keyHint}]`;

    ctx.save();
    ctx.font = 'bold 7px "Courier New", monospace';
    const metrics = ctx.measureText(text);
    const padX = 4;
    const w = Math.ceil(metrics.width) + padX * 2;
    const h = 11;
    const bx = Math.round(t.x - w / 2);
    const by = Math.round((t.promptY ?? t.y - 20) - h);

    ctx.fillStyle = 'rgba(20, 36, 54, 0.9)';
    ctx.fillRect(bx, by, w, h);
    ctx.strokeStyle = '#f0c254';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, h - 1);

    ctx.fillStyle = '#fff8e1';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + padX, by + h / 2 + 0.5);
    ctx.restore();
  }
}
