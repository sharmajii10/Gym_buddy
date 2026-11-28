const PALETTE = ['#f3ba60', '#e0dbf3', '#b6b1c0', '#202022', '#736a6a'];
const PIECE_COUNT = 40;
const LIFETIME_MS = 2200;

export function fireConfetti(message = 'New PR!') {
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';

  for (let i = 0; i < PIECE_COUNT; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    piece.style.animationDelay = `${Math.random() * 0.3}s`;
    piece.style.setProperty('--rot', `${Math.random() * 360}deg`);
    layer.appendChild(piece);
  }

  const toast = document.createElement('div');
  toast.className = 'pr-toast';
  toast.textContent = message;

  document.body.appendChild(layer);
  document.body.appendChild(toast);

  setTimeout(() => {
    layer.remove();
    toast.remove();
  }, LIFETIME_MS);
}
