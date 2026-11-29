const DEFAULT_SECONDS = 90;
let intervalId = null;
let remaining = 0;

function ensureBar() {
  let bar = document.getElementById('rest-timer-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'rest-timer-bar';
    bar.className = 'rest-timer-bar';
    bar.innerHTML = `
      <span class="rest-timer-label">Rest</span>
      <span class="rest-timer-time"></span>
      <button type="button" class="rest-timer-skip">Skip</button>`;
    document.body.appendChild(bar);
    bar.querySelector('.rest-timer-skip').addEventListener('click', stopRestTimer);
  }
  return bar;
}

function render() {
  const bar = ensureBar();
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  bar.querySelector('.rest-timer-time').textContent = `${mins}:${String(secs).padStart(2, '0')}`;
}

export function startRestTimer(seconds = DEFAULT_SECONDS) {
  clearInterval(intervalId);
  remaining = seconds;
  const bar = ensureBar();
  bar.classList.remove('done');
  bar.classList.add('visible');
  // Reserve space for the bar by pushing page content up, instead of just
  // floating over it — otherwise anything positioned underneath (e.g. the
  // Complete Workout button) is unreachable for the whole rest period.
  document.body.classList.add('has-rest-timer');
  render();

  intervalId = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      clearInterval(intervalId);
      intervalId = null;
      remaining = 0;
      render();
      bar.classList.add('done');
      if (navigator.vibrate) navigator.vibrate(300);
      setTimeout(stopRestTimer, 3000);
      return;
    }
    render();
  }, 1000);
}

export function stopRestTimer() {
  clearInterval(intervalId);
  intervalId = null;
  document.getElementById('rest-timer-bar')?.classList.remove('visible');
  document.body.classList.remove('has-rest-timer');
}
