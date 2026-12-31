// The contact list form. It sends the email address to the Kit form named in index.html.
(() => {
  const form = document.querySelector('.join'), note = document.querySelector('.join-note'), id = form.dataset.kitForm.trim();
  if (!/^\d+$/.test(id)) return; // no Kit form yet, so the email link stays
  form.action = `https://app.kit.com/forms/${id}/subscriptions`;
  form.hidden = false; note.textContent = '';
  const button = form.querySelector('button');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    button.disabled = true; note.textContent = 'Adding you…';
    try {
      const reply = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      const data = await reply.json();
      if (data.status === 'quarantined' && /^https:\/\/([\w-]+\.)*kit\.com\//.test(data.url)) { location.href = data.url; return; } // Kit wants to check it's a person
      if (!reply.ok || data.status !== 'success') throw new Error(data.status);
      form.reset(); note.textContent = 'Almost done. Check your email for a link to confirm.';
    } catch {
      note.innerHTML = 'That didn’t go through. Try again, or <a href="mailto:aellis69@vols.utk.edu?subject=Add%20me%20to%20your%20contact%20list">email me</a> and I’ll add you.';
    }
    button.disabled = false;
  });
})();
