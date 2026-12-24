/* Contact details: change them here and in index.html. */
const EMAIL = 'nischal@skyeratech.com';
const WHATSAPP = '9779749434678';
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${EMAIL}`;

{
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const sendButton = document.getElementById('send-email');
  const sent = document.getElementById('sent');
  const bubble = document.getElementById('bubble');
  const pause = document.getElementById('pause');

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Bot ---------- */
  const verdicts = ['Needs more salt.', 'Getting there.', 'Ooh. Keep that one.', 'Two more minutes.', 'No peeking.'];
  window.bot.onFrame((name, t, round) => {
    if (name !== 'cook') return;
    const speaking = t > 4.1 && t < 5.8;
    if (speaking) bubble.textContent = verdicts[round % verdicts.length];
    bubble.classList.toggle('on', speaking);
  });

  const labelPause = () => { pause.textContent = window.bot.isPlaying() ? 'Pause the bot' : 'Play the bot'; };
  if (!window.bot.isPlaying()) bubble.classList.add('on');
  labelPause();
  pause.hidden = false;
  pause.addEventListener('click', () => {
    window.bot.play(!window.bot.isPlaying());
    labelPause();
  });

  /* ---------- Form ---------- */
  const rules = {
    name: (v) => (v ? '' : 'Please add your name.'),
    email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? '' : 'Please add a valid email so we can reply.'),
    message: (v) => (v ? '' : 'Please write a short message.'),
  };
  form.noValidate = true;

  const value = (name) => form.elements[name].value.trim();

  function check(name) {
    const problem = rules[name](value(name));
    form.elements[name].setAttribute('aria-invalid', problem ? 'true' : 'false');
    document.getElementById(`${name}-error`).textContent = problem;
    return !problem;
  }

  function checkAll(names) {
    const bad = names.filter((name) => !check(name));
    if (bad.length) form.elements[bad[0]].focus();
    return bad.length === 0;
  }

  for (const name in rules) {
    form.elements[name].addEventListener('input', () => {
      if (form.elements[name].getAttribute('aria-invalid') === 'true') check(name);
    });
  }

  function asText() {
    const lines = [`Hi Skyera Tech, I'm ${value('name')}.`, '', value('message'), ''];
    if (value('email')) lines.push(`Email: ${value('email')}`);
    if (value('phone')) lines.push(`Phone: ${value('phone')}`);
    return lines.join('\n').trim();
  }

  // Same details, sent as a WhatsApp chat instead. Email is optional on this route.
  document.getElementById('send-whatsapp').addEventListener('click', () => {
    form.elements.email.setAttribute('aria-invalid', 'false');
    document.getElementById('email-error').textContent = '';
    if (!checkAll(['name', 'message'])) return;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(asText())}`, '_blank', 'noopener');
  });

  function showFailure() {
    const mail = document.createElement('a');
    mail.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Website enquiry')}&body=${encodeURIComponent(asText())}`;
    mail.textContent = 'send it from your own email app';
    status.replaceChildren('Your message did not go through. Try again, use the WhatsApp button, or ', mail, '. What you typed is still here.');
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    if (!checkAll(['name', 'email', 'message'])) return;

    sendButton.disabled = true;
    sendButton.textContent = 'Sending…';
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json();
      if (!response.ok || String(result.success) !== 'true') throw new Error(result.message || 'Not sent');
      document.getElementById('sent-name').textContent = value('name').split(/\s+/)[0];
      form.reset();
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
    } catch (error) {
      console.error('Contact form:', error);
      showFailure();
    } finally {
      sendButton.disabled = false;
      sendButton.textContent = 'Send message';
    }
  });

  document.getElementById('again').addEventListener('click', () => {
    sent.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
}
