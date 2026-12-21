(() => {
  'use strict';
  const pulses = [[0.4,0.56],[0.72,0.88],[1.04,1.2],[1.36,1.52],[2,2.16],[2.32,2.8],[3.28,3.76],[3.92,4.4],[4.56,4.72],[4.88,5.04],[5.52,5.68],[6.16,6.32],[6.48,6.96],[7.12,7.28],[7.44,7.6],[8.08,8.56],[8.72,8.88],[9.36,9.52],[9.68,9.84],[10,10.48],[10.96,11.44],[12.56,12.72],[12.88,13.36],[13.52,13.68],[13.84,14],[14.48,14.64],[14.8,15.28],[15.76,16.24],[16.72,17.2],[17.68,17.84]];
  const audio = document.getElementById('transmission');
  const listen = document.getElementById('listen');
  const art = document.getElementById('signal-art');
  const form = document.getElementById('answer-form');
  const input = document.getElementById('answer');
  const status = document.getElementById('answer-status');
  let frame = 0;
  audio.volume = 0.8;
  function animate() {
    const t = audio.currentTime;
    const on = !audio.paused && !audio.ended && pulses.some(([a,b]) => t >= a && t < b);
    art.classList.toggle('pulse-on', on);
    if (!audio.paused && !audio.ended) frame = requestAnimationFrame(animate);
  }
  function updatePlayback() {
    cancelAnimationFrame(frame);
    const active = !audio.paused && !audio.ended;
    art.classList.toggle('is-playing', active);
    listen.setAttribute('aria-pressed', String(active));
    listen.setAttribute('aria-label', active ? 'Pause transmission' : 'Play transmission');
    listen.title = active ? 'Pause' : 'Listen';
    if (active) frame = requestAnimationFrame(animate);
    else art.classList.remove('pulse-on');
  }
  audio.addEventListener('play', updatePlayback);
  audio.addEventListener('pause', updatePlayback);
  audio.addEventListener('ended', updatePlayback);
  audio.addEventListener('error', () => { status.textContent = 'Transmission unavailable. Try again.'; updatePlayback(); });
  listen.addEventListener('click', async () => {
    if (!audio.paused && !audio.ended) { audio.pause(); return; }
    if (audio.ended) audio.currentTime = 0;
    try { await audio.play(); }
    catch { status.textContent = 'Transmission unavailable. Try again.'; }
  });
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true') {
      input.removeAttribute('aria-invalid');
      status.textContent = '';
    }
  });
  const expected = 'b57b9003abee21c15e5a74e766583d72c32e6c7e453ebd0ab7d7c3490ad22c06';
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const normalized = input.value.normalize('NFKC').toLowerCase().replace(/[\s-]+/g, '');
    if (!normalized) return;
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
      const token = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
      if (token !== expected) {
        input.setAttribute('aria-invalid','true');
        status.textContent = 'not quite.';
        input.focus(); input.select(); return;
      }
      status.textContent = 'received.';
      input.removeAttribute('aria-invalid');
      audio.pause();
      try { localStorage.setItem('palimpsest.completed.02','1'); }
      catch { sessionStorage.setItem('palimpsest.completed.02','1'); }
      location.assign('../03/');
    } catch {
      status.textContent = 'Unable to verify. Try again.';
    } finally { button.disabled = false; }
  });
})();
