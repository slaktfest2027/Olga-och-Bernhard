// The reply form. Plain, old-fashioned JavaScript on purpose: no build step,
// no libraries, and it runs on old tablets and phones too.
(function () {
  'use strict';

  var CONFIG = window.SLAKTFEST || {};
  var MAX_PERSONS = 20;
  var SEND_TIMEOUT_MS = 25000;
  // The organisers' rule: from your 12th birthday you count as an adult.
  var AGE_LABELS = { 'adult': 'vuxen', 'child': 'barn under 12 år' };

  function $(id) { return document.getElementById(id); }

  function isPlaceholder(value) {
    return /^\[NEEDS INPUT/.test(value || '');
  }

  function isMissing(value) {
    return !value || isPlaceholder(value);
  }

  // On your own computer the form never talks to the real sheet: it posts to
  // tools/dev_server.py instead, so testing can't put rubbish among the answers.
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var endpoint = isLocal ? '/rsvp' : (isMissing(CONFIG.endpoint) ? '' : CONFIG.endpoint);
  var contactEmail = isMissing(CONFIG.contactEmail) ? '' : CONFIG.contactEmail;

  var form = $('osa');
  var partJa = $('part-ja');
  var partNej = $('part-nej');
  var persons = $('persons');
  var addButton = $('add-person');
  var sendArea = $('send-area');
  var sendButton = $('send');
  var summary = $('summary');
  var sendError = $('send-error');
  var thanks = $('thanks');
  var template = $('person-tpl');

  // One id per visit. Sending again with the same id replaces the earlier
  // answer in the sheet, which is what "Ändra mitt svar" relies on.
  var answerId = makeId();
  var rowCounter = 0;
  var sending = false;

  // ---------- Page furniture ----------

  function showDraftBanner() {
    var missing = [];
    if (isMissing(CONFIG.endpoint)) missing.push('adressen dit svaren skickas');
    if (isMissing(CONFIG.contactEmail)) missing.push('kontaktadress');
    if (isPlaceholder(CONFIG.replyBy)) missing.push('sista svarsdag');
    // Open questions marked by hand in index.html.
    var marks = document.querySelectorAll('[data-missing]');
    for (var i = 0; i < marks.length; i++) missing.push(marks[i].getAttribute('data-missing'));
    if (!missing.length) return;
    var banner = $('draft');
    banner.textContent = 'UTKAST. Sidan är inte klar att skickas ut. Saknas: ' +
      missing.join(', ') + '.' + (isLocal ? ' (Testläge: svaren sparas bara på den här datorn.)' : '');
    banner.hidden = false;
  }

  // A red mark in the page where a value from config.js is still missing,
  // so nobody sends the link out with a hole in the text.
  function missingMark(what) {
    var mark = document.createElement('strong');
    mark.className = 'missing';
    mark.textContent = 'SAKNAS: ' + what;
    return mark;
  }

  function fillStaticText() {
    var replyBy = $('reply-by');
    if (isPlaceholder(CONFIG.replyBy)) {
      replyBy.textContent = 'Svara senast ';
      replyBy.appendChild(missingMark('sista svarsdag'));
      replyBy.hidden = false;
    } else if (CONFIG.replyBy) {
      replyBy.textContent = CONFIG.replyBy;
      replyBy.hidden = false;
    }
    $('privacy').textContent = CONFIG.privacy || '';

    var links = document.querySelectorAll('[data-contact-link]');
    for (var i = 0; i < links.length; i++) {
      if (contactEmail) {
        links[i].href = 'mailto:' + contactEmail;
        links[i].textContent = contactEmail;
      } else {
        links[i].parentNode.replaceChild(missingMark('kontaktadress'), links[i]);
      }
    }
  }

  // ---------- Choice rows ----------

  // Marks the tapped row. Done with a class because :has() is too new for
  // the oldest devices we expect.
  function syncChoices(scope) {
    var radios = scope.querySelectorAll('.choice input[type="radio"]');
    for (var i = 0; i < radios.length; i++) {
      var row = radios[i].parentNode;
      if (radios[i].checked) row.classList.add('is-checked');
      else row.classList.remove('is-checked');
    }
  }

  function attendingValue() {
    var radios = form.querySelectorAll('input[name="attending"]');
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].checked) return radios[i].value;
    }
    return '';
  }

  function onAttendingChange() {
    var value = attendingValue();
    partJa.hidden = value !== 'ja';
    partNej.hidden = value !== 'nej';
    sendArea.hidden = !value;
    $('err-attending').hidden = true;
    sendError.hidden = true;
    if (value === 'ja' && !persons.children.length) addPerson(false);
    syncChoices(form);
    updateSummary();
  }

  // ---------- People ----------

  function addPerson(focus) {
    if (persons.children.length >= MAX_PERSONS) return;
    rowCounter += 1;
    var holder = document.createElement('div');
    holder.appendChild(document.importNode(template.content, true));
    var row = holder.querySelector('.person');

    var nameId = 'namn-' + rowCounter;
    row.querySelector('.name-label').setAttribute('for', nameId);
    var nameInput = row.querySelector('.name');
    nameInput.id = nameId;
    nameInput.setAttribute('autocomplete', persons.children.length ? 'off' : 'name');
    row.querySelector('.name-error').id = nameId + '-fel';

    var dietId = 'kost-' + rowCounter;
    row.querySelector('.diet-label').setAttribute('for', dietId);
    row.querySelector('.diet-help').id = dietId + '-hjalp';
    var dietInput = row.querySelector('.diet');
    dietInput.id = dietId;
    dietInput.setAttribute('aria-describedby', dietId + '-hjalp');

    var radios = row.querySelectorAll('input[type="radio"]');
    for (var i = 0; i < radios.length; i++) radios[i].name = 'alder-' + rowCounter;

    persons.appendChild(row);
    renumber();
    syncChoices(row);
    updateSummary();
    if (focus) nameInput.focus();
  }

  function removePerson(row) {
    persons.removeChild(row);
    renumber();
    updateSummary();
    addButton.focus();
  }

  function renumber() {
    var rows = persons.children;
    for (var i = 0; i < rows.length; i++) {
      rows[i].querySelector('.person-nr').textContent = String(i + 1);
      rows[i].querySelector('.age').setAttribute('aria-label', 'Ålder, person ' + (i + 1));
      // You can't remove the only row: there is nothing to answer without it.
      rows[i].querySelector('.remove').hidden = rows.length === 1;
    }
    addButton.hidden = rows.length >= MAX_PERSONS;
  }

  function readPersons() {
    var list = [];
    var rows = persons.children;
    for (var i = 0; i < rows.length; i++) {
      var name = clean(rows[i].querySelector('.name').value);
      if (!name) continue; // empty rows are simply left out
      var child = rows[i].querySelector('input[value="child"]').checked;
      list.push({
        name: name,
        age: child ? 'child' : 'adult',
        diet: clean(rows[i].querySelector('.diet').value)
      });
    }
    return list;
  }

  function clean(text) {
    return String(text || '').replace(/\s+/g, ' ').replace(/^ | $/g, '');
  }

  function countText(list) {
    var adults = 0;
    var children = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].age === 'child') children += 1; else adults += 1;
    }
    var parts = [];
    if (adults) parts.push(adults + (adults === 1 ? ' vuxen' : ' vuxna'));
    if (children) parts.push(children + ' barn under 12 år');
    return parts.join(' och ');
  }

  function updateSummary() {
    var text = '';
    if (attendingValue() === 'ja') {
      var list = readPersons();
      if (list.length) {
        text = 'Du anmäler ' + list.length + (list.length === 1 ? ' person: ' : ' personer: ') +
          countText(list) + '.';
      }
    }
    summary.textContent = text;
    summary.hidden = !text;
  }

  // ---------- Remembering the answer on this device ----------

  // The sent answer is kept in the browser's own storage, on the guest's
  // device only. Coming back then shows "you have already answered" instead
  // of an empty form, which is what makes people answer twice. If storage is
  // switched off we simply don't remember.
  var STORE_KEY = 'slaktfest2027-svar';
  var MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli',
    'augusti', 'september', 'oktober', 'november', 'december'];

  function saveAnswer(payload) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        id: payload.id,
        attending: payload.attending,
        persons: payload.persons,
        sent: new Date().getTime()
      }));
    } catch (e) { /* no storage: nothing to remember */ }
  }

  // Returns the remembered answer, or null if there is none we can trust.
  function loadAnswer() {
    var saved;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { return null; }
    if (!saved || typeof saved.id !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(saved.id)) return null;
    if (typeof saved.attending !== 'boolean') return null;
    if (!saved.persons || !saved.persons.length || saved.persons.length > MAX_PERSONS) return null;
    var list = [];
    for (var i = 0; i < saved.persons.length; i++) {
      var person = saved.persons[i] || {};
      var name = clean(person.name).slice(0, 120);
      if (!name) return null;
      list.push({
        name: name,
        // 'upto12' is what the page stored before the age limit was settled.
        age: (person.age === 'child' || person.age === 'upto12') ? 'child' : 'adult',
        diet: clean(person.diet).slice(0, 200)
      });
    }
    return {
      id: saved.id,
      attending: saved.attending,
      persons: list,
      sent: typeof saved.sent === 'number' ? saved.sent : 0
    };
  }

  function dateText(time) {
    var date = new Date(time);
    return date.getDate() + ' ' + MONTHS[date.getMonth()] + ' ' + date.getFullYear();
  }

  function setAttending(value) {
    var radios = form.querySelectorAll('input[name="attending"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === value;
  }

  function clearForm() {
    setAttending('');
    while (persons.firstChild) persons.removeChild(persons.firstChild);
    $('decliner').value = '';
    setInvalid($('decliner'), $('err-decliner'), false);
    onAttendingChange();
  }

  // Puts a remembered answer back in the form, ready for "Ändra mitt svar".
  function fillForm(answer) {
    clearForm();
    setAttending(answer.attending ? 'ja' : 'nej');
    if (answer.attending) {
      for (var i = 0; i < answer.persons.length; i++) {
        addPerson(false);
        var row = persons.lastChild;
        row.querySelector('.name').value = answer.persons[i].name;
        row.querySelector('.diet').value = answer.persons[i].diet;
        row.querySelector('input[value="' + answer.persons[i].age + '"]').checked = true;
      }
    } else {
      $('decliner').value = answer.persons[0].name;
    }
    onAttendingChange();
  }

  // ---------- Sending ----------

  function setInvalid(input, errorEl, invalid) {
    if (invalid) input.classList.add('is-invalid'); else input.classList.remove('is-invalid');
    if (invalid) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    errorEl.hidden = !invalid;
  }

  // Returns what to send, or null after pointing out what is missing.
  function collect() {
    var attending = attendingValue();
    if (!attending) {
      $('err-attending').hidden = false;
      form.querySelector('input[name="attending"]').focus();
      return null;
    }

    if (attending === 'nej') {
      var decliner = $('decliner');
      var name = clean(decliner.value);
      setInvalid(decliner, $('err-decliner'), !name);
      if (!name) { decliner.focus(); return null; }
      return { id: answerId, attending: false, persons: [{ name: name, age: 'adult', diet: '' }] };
    }

    // A name is missing if nobody at all is named, or if a box has a
    // specialkost written in it but no name: that answer would otherwise be lost.
    var list = readPersons();
    var rows = persons.children;
    var firstInvalid = null;
    for (var i = 0; i < rows.length; i++) {
      var nameInput = rows[i].querySelector('.name');
      var missing = !clean(nameInput.value) &&
        ((i === 0 && !list.length) || !!clean(rows[i].querySelector('.diet').value));
      setInvalid(nameInput, rows[i].querySelector('.name-error'), missing);
      if (missing && !firstInvalid) firstInvalid = nameInput;
    }
    if (firstInvalid) { firstInvalid.focus(); return null; }
    return { id: answerId, attending: true, persons: list };
  }

  function setSending(on) {
    sending = on;
    sendButton.disabled = on;
    sendButton.textContent = on ? 'Skickar …' : 'Skicka svar';
  }

  function send(payload) {
    if (!endpoint) {
      return Promise.reject(new Error('not-configured'));
    }
    var options = {
      method: 'POST',
      // text/plain keeps this a "simple" request, which is what a Google
      // Apps Script web app can answer from another site.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    };
    var timer = null;
    if (window.AbortController) {
      var controller = new AbortController();
      options.signal = controller.signal;
      timer = setTimeout(function () { controller.abort(); }, SEND_TIMEOUT_MS);
    }
    return fetch(endpoint, options).then(function (response) {
      if (!response.ok) throw new Error('http-' + response.status);
      return response.json();
    }).then(function (result) {
      if (timer) clearTimeout(timer);
      if (!result || result.ok !== true) throw new Error('rejected');
    }, function (error) {
      if (timer) clearTimeout(timer);
      throw error;
    });
  }

  // "Anna Berg, vuxen. Specialkost: laktosfritt"
  function personAsText(person) {
    return person.name + ', ' + AGE_LABELS[person.age] +
      (person.diet ? '. Specialkost: ' + person.diet : '');
  }

  function answerAsText(payload) {
    var lines = ['Svar på intressekollen inför släktfesten den 28 augusti 2027.', ''];
    if (!payload.attending) {
      lines.push('Vi kan tyvärr inte komma.', '', 'Namn: ' + payload.persons[0].name);
    } else {
      lines.push('Vi vill gärna komma:');
      for (var i = 0; i < payload.persons.length; i++) {
        lines.push('- ' + personAsText(payload.persons[i]));
      }
    }
    return lines.join('\r\n');
  }

  function showSendError(payload, error) {
    var notConfigured = error && error.message === 'not-configured';
    $('send-error-text').textContent = notConfigured
      ? 'Formuläret är inte inkopplat ännu.'
      : (contactEmail
        ? 'Försök gärna en gång till. Om det fortfarande inte går kan du skicka svaret som ett mejl med knappen här under.'
        : 'Försök gärna en gång till om en liten stund.');
    if (contactEmail) {
      $('send-error-mail-link').href = 'mailto:' + contactEmail +
        '?subject=' + encodeURIComponent('Svar: släktfest 2027') +
        '&body=' + encodeURIComponent(answerAsText(payload));
      $('send-error-mail').hidden = false;
    }
    sendError.hidden = false;
  }

  // "returning" is true when the guest comes back to a device that has
  // already sent an answer.
  function showThanks(payload, returning) {
    var list = $('thanks-list');
    while (list.firstChild) list.removeChild(list.firstChild);

    $('thanks-title').textContent = returning
      ? 'Du har redan svarat från den här enheten'
      : 'Tack, vi har fått ditt svar!';
    var when = $('thanks-when');
    when.hidden = !(returning && payload.sent);
    if (!when.hidden) when.textContent = 'Svaret skickades den ' + dateText(payload.sent) + '.';

    if (payload.attending) {
      $('thanks-lead').textContent = 'Vi har antecknat ' + payload.persons.length +
        (payload.persons.length === 1 ? ' person:' : ' personer:');
      for (var i = 0; i < payload.persons.length; i++) {
        var item = document.createElement('li');
        item.textContent = personAsText(payload.persons[i]);
        list.appendChild(item);
      }
      $('thanks-note').textContent = 'Svaret är inte bindande. Vi återkommer med en riktig inbjudan.';
    } else {
      $('thanks-lead').textContent = 'Vi har antecknat att ni tyvärr inte kan komma. Tack för att du svarade, ' +
        payload.persons[0].name + '.';
      $('thanks-note').textContent = 'Skulle det ändra sig är ni varmt välkomna att svara igen.';
    }
    list.hidden = !payload.attending;

    form.hidden = true;
    thanks.hidden = false;
    // Someone just opening the page again should start at the top as usual.
    if (returning) return;
    thanks.focus();
    // Scroll to the "Svara här" heading, so the receipt isn't glued to the top edge.
    var section = $('svara');
    if (section.scrollIntoView) section.scrollIntoView();
  }

  function sendAnswer() {
    if (sending) return;
    sendError.hidden = true;
    var payload = collect();
    if (!payload) return;

    setSending(true);
    send(payload).then(function () {
      setSending(false);
      saveAnswer(payload);
      showThanks(payload, false);
    }, function (error) {
      setSending(false);
      showSendError(payload, error);
    });
  }

  function makeId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var id = '';
    for (var i = 0; i < 32; i++) id += Math.floor(Math.random() * 16).toString(16);
    return id;
  }

  // ---------- Wiring ----------

  form.addEventListener('change', function (event) {
    var target = event.target;
    if (target.name === 'attending') onAttendingChange();
    else if (target.type === 'radio') { syncChoices(form); updateSummary(); }
  });

  form.addEventListener('input', function (event) {
    var target = event.target;
    if (target.classList.contains('is-invalid') && clean(target.value)) {
      var errorEl = target.id === 'decliner' ? $('err-decliner') : $(target.id + '-fel');
      setInvalid(target, errorEl, false);
    }
    if (target.classList.contains('name')) updateSummary();
  });

  persons.addEventListener('click', function (event) {
    if (event.target.classList.contains('remove')) removePerson(event.target.parentNode);
  });

  addButton.addEventListener('click', function () { addPerson(true); });

  // Only the "Skicka svar" button sends. The Enter key ("Go" on a phone
  // keyboard) must never send a half-filled answer: in a text box it only
  // puts the keyboard away.
  sendButton.addEventListener('click', sendAnswer);
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  form.addEventListener('keydown', function (event) {
    var target = event.target;
    if (event.key !== 'Enter' && event.keyCode !== 13) return;
    if (target.tagName !== 'INPUT') return;
    event.preventDefault();
    if (target.type === 'text') target.blur();
  });

  $('change').addEventListener('click', function () {
    thanks.hidden = true;
    form.hidden = false;
    form.querySelector('input[name="attending"]:checked').focus();
  });

  // A second household on the same device: an empty form and a new id, so
  // the first answer is left alone in the sheet.
  $('answer-new').addEventListener('click', function () {
    answerId = makeId();
    clearForm();
    thanks.hidden = true;
    form.hidden = false;
    form.querySelector('input[name="attending"]').focus();
  });

  showDraftBanner();
  fillStaticText();

  var remembered = loadAnswer();
  if (remembered) {
    answerId = remembered.id;
    fillForm(remembered);
    showThanks(remembered, true);
  } else {
    form.hidden = false;
    // Browsers may restore a ticked choice after "back" or reload.
    if (attendingValue()) onAttendingChange();
  }
})();
