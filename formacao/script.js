// Envio AJAX para o Formspree, com alternativa HTML caso o JavaScript não carregue.
(() => {
  const form = document.getElementById('interest-form');
  if (!form || !/^https:\/\/formspree\.io\/f\/[a-z0-9]+\/?$/i.test(form.action)) return;

  const button = form.querySelector('button[type="submit"]');
  const status = document.getElementById('form-status');
  if (!button || !status) return;

  const originalLabel = button.innerHTML;
  let sending = false;
  let submitted = false;

  function showStatus(message, kind) {
    status.textContent = message;
    status.className = 'form-status ' + kind;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || submitted || !form.reportValidity()) return;

    sending = true;
    button.disabled = true;
    button.textContent = 'A enviar…';
    form.setAttribute('aria-busy', 'true');
    showStatus('Estamos a enviar o seu contacto. Aguarde um momento.', 'pending');

    const data = new FormData(form);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        const error = new Error('submission-failed');
        const details = Array.isArray(result.errors)
          ? result.errors.map(item => item.message).filter(message => typeof message === 'string').join(' ')
          : '';
        error.details = details;
        throw error;
      }

      submitted = true;
      form.reset();
      button.textContent = 'Contacto enviado';
      showStatus('Obrigada! Recebemos o seu interesse. Entraremos em contacto consigo.', 'success');
    } catch (error) {
      const message = error.name === 'AbortError'
        ? 'O envio está a demorar e não conseguimos confirmar a receção. Os seus dados continuam preenchidos. Pode contactar-nos por e-mail: vilarejoleitura@gmail.com.'
        : error.details
          ? 'O formulário não foi aceite: ' + error.details + ' Os seus dados continuam preenchidos.'
          : 'Não foi possível confirmar o envio. Os seus dados continuam preenchidos. Tente novamente ou escreva para vilarejoleitura@gmail.com.';
      showStatus(message, 'error');
    } finally {
      clearTimeout(timeout);
      sending = false;
      form.removeAttribute('aria-busy');
      if (!submitted) {
        button.disabled = false;
        button.innerHTML = originalLabel;
      }
    }
  });
})();

