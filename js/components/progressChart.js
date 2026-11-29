const WIDTH = 320;
const HEIGHT = 180;
const PAD_LEFT = 36;
const PAD_RIGHT = 12;
const PAD_TOP = 16;
const PAD_BOTTOM = 28;

function topValue(entry, timed) {
  const field = timed ? 'seconds' : 'weight';
  return entry.sets.reduce((max, s) => Math.max(max, s[field] || 0), 0);
}

function formatShortDate(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function renderProgressChartHTML(history, timed) {
  const points = [...history]
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((entry) => ({ date: entry.date, value: topValue(entry, timed) }));

  if (points.length === 0) {
    return '<p class="empty-state">No sessions yet. Log a set to start a trend line.</p>';
  }

  if (points.length === 1) {
    return `
      <div class="chart-wrap">
        <p class="empty-state">Log at least one more session to see a trend. So far: ${points[0].value}${timed ? 's' : 'kg'} on ${formatShortDate(points[0].date)}.</p>
      </div>`;
  }

  const values = points.map((p) => p.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueSpan = maxValue - minValue || 1;
  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;

  const coords = points.map((p, i) => {
    const x = PAD_LEFT + (points.length === 1 ? 0 : (i / (points.length - 1)) * plotWidth);
    const y = PAD_TOP + plotHeight - ((p.value - minValue) / valueSpan) * plotHeight;
    return { ...p, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const baselineY = PAD_TOP + plotHeight;

  const unit = timed ? 's' : 'kg';

  return `
    <div class="chart-wrap">
      <svg
        class="progress-chart"
        viewBox="0 0 ${WIDTH} ${HEIGHT}"
        role="img"
        aria-label="Progress chart: ${unit === 'kg' ? 'top weight' : 'longest hold'} per session, from ${formatShortDate(points[0].date)} to ${formatShortDate(points[points.length - 1].date)}"
      >
        <line class="chart-baseline" x1="${PAD_LEFT}" y1="${baselineY}" x2="${WIDTH - PAD_RIGHT}" y2="${baselineY}" />
        <text class="chart-axis-label" x="${PAD_LEFT - 6}" y="${PAD_TOP + 4}" text-anchor="end">${maxValue}${unit}</text>
        <text class="chart-axis-label" x="${PAD_LEFT - 6}" y="${baselineY}" text-anchor="end">${minValue}${unit}</text>
        <text class="chart-axis-label" x="${PAD_LEFT}" y="${HEIGHT - 6}" text-anchor="start">${formatShortDate(points[0].date)}</text>
        <text class="chart-axis-label" x="${WIDTH - PAD_RIGHT}" y="${HEIGHT - 6}" text-anchor="end">${formatShortDate(points[points.length - 1].date)}</text>
        <path class="chart-line" d="${linePath}" fill="none" />
        ${coords
          .map((c) => `<circle class="chart-point" data-idx="${points.indexOf(c)}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" />`)
          .join('')}
        <line class="chart-crosshair" x1="0" y1="${PAD_TOP}" x2="0" y2="${baselineY}" style="display:none" />
        <circle class="chart-point-hover" r="6" style="display:none" />
      </svg>
      <div class="chart-tooltip" style="display:none"></div>
    </div>`;
}

export function wireProgressChart(container, history, timed) {
  const wrap = container.querySelector('.chart-wrap');
  const svg = wrap?.querySelector('.progress-chart');
  if (!svg) return;

  const points = [...history]
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((entry) => ({ date: entry.date, value: topValue(entry, timed) }));
  const circles = [...svg.querySelectorAll('.chart-point')];
  const crosshair = svg.querySelector('.chart-crosshair');
  const hoverPoint = svg.querySelector('.chart-point-hover');
  const tooltip = wrap.querySelector('.chart-tooltip');
  const unit = timed ? 's' : 'kg';

  function showAt(idx) {
    const circle = circles[idx];
    if (!circle) return;
    const cx = Number(circle.getAttribute('cx'));
    const cy = Number(circle.getAttribute('cy'));

    crosshair.setAttribute('x1', cx);
    crosshair.setAttribute('x2', cx);
    crosshair.style.display = '';
    hoverPoint.setAttribute('cx', cx);
    hoverPoint.setAttribute('cy', cy);
    hoverPoint.style.display = '';

    const point = points[idx];
    tooltip.textContent = `${point.value}${unit} · ${formatShortDate(point.date)}`;
    tooltip.style.display = '';
    const pct = (cx / WIDTH) * 100;
    tooltip.style.left = `${pct}%`;
    tooltip.style.transform = pct > 70 ? 'translateX(-100%)' : pct < 15 ? 'translateX(0)' : 'translateX(-50%)';
  }

  function hide() {
    crosshair.style.display = 'none';
    hoverPoint.style.display = 'none';
    tooltip.style.display = 'none';
  }

  function nearestIndex(clientX) {
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * WIDTH;
    let closest = 0;
    let closestDist = Infinity;
    circles.forEach((circle, i) => {
      const dist = Math.abs(Number(circle.getAttribute('cx')) - relX);
      if (dist < closestDist) {
        closestDist = dist;
        closest = i;
      }
    });
    return closest;
  }

  svg.addEventListener('pointermove', (e) => showAt(nearestIndex(e.clientX)));
  svg.addEventListener('pointerdown', (e) => showAt(nearestIndex(e.clientX)));
  svg.addEventListener('pointerleave', hide);
}
