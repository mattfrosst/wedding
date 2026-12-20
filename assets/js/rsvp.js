// Runs the RSVP form: adds people, checks answers, sends them to the Google Sheet.
(function () {
  const MAX_PEOPLE = 12;
  const form = document.getElementById('rsvp');
  const people = document.getElementById('people');
  const addButton = document.getElementById('add');
  const sendButton = form.querySelector('.send');
  const problem = document.getElementById('problem');
  const template = document.getElementById('person');
  // Stays the same if a guest has to press Send twice, so they are only saved once.
  const submissionId = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  let count = 0;

  function addPerson() {
    const id = ++count;
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelectorAll('[data-field]').forEach(function (input) {
      if (input.type === 'radio') { input.name = 'coming-' + id; return; }
      input.id = input.dataset.field + '-' + id;
      const field = input.closest('.field');
      field.querySelector('label').htmlFor = input.id;
      const hint = field.querySelector('.hint');
      if (hint) { hint.id = input.id + '-hint'; input.setAttribute('aria-describedby', hint.id); }
    });
    card.addEventListener('change', function (e) {
      if (e.target.dataset.field !== 'coming') return;
      card.querySelectorAll('[data-if-coming]').forEach(function (f) { f.hidden = e.target.value !== 'Yes'; });
    });
    card.querySelector('[data-remove]').addEventListener('click', function () {
      card.remove();
      renumber();
      addButton.focus();
    });
    people.append(card);
    renumber();
    return card;
  }

  function renumber() {
    [...people.children].forEach(function (card, i) {
      card.querySelector('h2').textContent = i === 0 ? 'About you' : 'Person ' + (i + 1);
      card.querySelector('[data-remove]').hidden = i === 0;
      if (i === 0) card.querySelector('[data-field=name]').autocomplete = 'name';
    });
    addButton.hidden = people.children.length >= MAX_PEOPLE;
  }

  function showError(target, text) {
    const field = target.closest('.field');
    const note = document.createElement('span');
    note.className = 'error';
    note.id = 'error-' + (target.id || target.name);
    note.textContent = text;
    field.append(note);
    target.setAttribute('aria-invalid', 'true');
    target.setAttribute('aria-describedby', ((target.getAttribute('aria-describedby') || '') + ' ' + note.id).trim());
  }

  function clearErrors() {
    form.querySelectorAll('.error').forEach(function (note) {
      form.querySelectorAll('[aria-describedby~="' + note.id + '"]').forEach(function (el) {
        const rest = el.getAttribute('aria-describedby').split(' ').filter(function (x) { return x !== note.id; }).join(' ');
        if (rest) el.setAttribute('aria-describedby', rest); else el.removeAttribute('aria-describedby');
      });
      note.remove();
    });
    form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
    problem.hidden = true;
  }

  function check() {
    clearErrors();
    [...people.children].forEach(function (card) {
      const name = card.querySelector('[data-field=name]');
      if (!name.value.trim()) showError(name, 'Please type a name.');
      if (!card.querySelector('[data-field=coming]:checked')) {
        showError(card.querySelector('[data-field=coming]'), 'Please choose Yes or No.');
      }
    });
    const email = form.elements.email;
    if (!email.value.trim() && !form.elements.phone.value.trim()) {
      showError(email, 'Please give us an email address or a phone number.');
    } else if (!email.checkValidity()) {
      showError(email, 'Please check this email address. It should look like name@example.com.');
    }
    const first = form.querySelector('[aria-invalid]');
    if (first) first.focus();
    return !first;
  }

  function collect() {
    const reply = { submission_id: submissionId };
    new FormData(form).forEach(function (value, key) {
      if (!key.startsWith('coming-')) reply[key] = value.trim();
    });
    reply.people = [...people.children].map(function (card) {
      const person = {};
      card.querySelectorAll('[data-field]').forEach(function (input) {
        if (input.type === 'radio' && !input.checked) return;
        if (input.closest('[hidden]')) return;
        person[input.dataset.field] = input.value.trim();
      });
      return person;
    });
    return reply;
  }

  function showThanks(reply) {
    const list = document.getElementById('summary');
    reply.people.forEach(function (p) {
      const li = document.createElement('li');
      li.textContent = p.name + ': ' + (p.coming === 'Yes' ? 'coming' : 'not coming');
      list.append(li);
    });
    form.hidden = true;
    const thanks = document.getElementById('thanks');
    thanks.hidden = false;
    thanks.focus();
    window.scrollTo(0, 0);
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (sendButton.disabled || !check()) return;
    const reply = collect();
    const label = sendButton.textContent;
    sendButton.disabled = true;
    sendButton.textContent = 'Sending…';
    const stop = new AbortController();
    const timer = setTimeout(function () { stop.abort(); }, 45000);
    try {
      // A plain-text body is needed: Google does not accept a JSON content type from other sites.
      const response = await fetch(form.dataset.url, { method: 'POST', body: JSON.stringify(reply), signal: stop.signal });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error);
      showThanks(reply);
    } catch (err) {
      console.error('RSVP not sent:', err);
      problem.textContent = 'Sorry, we could not confirm that your reply was sent. Your answers are still here. Please check your internet connection and press the button again.';
      problem.hidden = false;
      sendButton.disabled = false;
      sendButton.textContent = label;
    } finally {
      clearTimeout(timer);
    }
  });

  addButton.addEventListener('click', function () {
    addPerson().querySelector('[data-field=name]').focus();
  });
  addPerson();
})();
