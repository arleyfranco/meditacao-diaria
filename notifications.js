(() => {
  const test = document.body.hasAttribute('data-notification-test') || new URLSearchParams(location.search).get('teste-avisos') === '1';
  const devotionTag = test ? 'md_daily_devotional' : 'md_daily_live';
  const readingTag = test ? 'md_bible_2027' : 'md_bible_2027_live';
  const $ = id => document.getElementById(id);
  const panel = $('md-alerts'), save = $('md-save'), status = $('md-status');
  const devotion = $('md-devotion'), reading = $('md-reading');
  if (!panel || !save || !status || !devotion || !reading) return;
  panel.hidden = false;
  panel.open = test;
  save.disabled = true;
  status.textContent = 'Carregando opções de avisos…';
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async sdk => {
    try {
      await sdk.init({
        appId: '845cc9ab-d6b9-456d-821a-814458630c68',
        serviceWorkerOverrideForTypical: true,
        path: new URL('push/', location.href).pathname,
        serviceWorkerPath: 'OneSignalSDKWorker.js',
        serviceWorkerParam: {scope: new URL('push/', location.href).pathname}
      });
      if (!sdk.Notifications.isPushSupported()) {
        status.textContent = 'No iPhone, adicione esta página à Tela de Início e abra pelo novo ícone. Use um navegador compatível no Android.';
        return;
      }
      const sub = sdk.User.PushSubscription;
      let tags = {};
      try { tags = (await sdk.User.getTags()) || {}; } catch { /* Existing preferences can load after init. */ }
      devotion.checked = tags[devotionTag] === 'yes';
      reading.checked = tags[readingTag] === 'yes';
      status.textContent = '';
      save.disabled = false;
      save.onclick = async () => {
        save.disabled = true;
        try {
          const selected = devotion.checked || reading.checked;
          const ready = () => Boolean(sub.id && sub.token && sub.optedIn);
          if (selected && !ready()) {
            status.textContent = 'Registrando este aparelho no OneSignal…';
            await sub.optIn();
            if (!sdk.Notifications.permission) {
              status.textContent = 'Autorize as notificações no celular para receber os avisos.';
              return;
            }
            for (let i = 0; i < 60 && !ready(); i++) {
              await new Promise(resolve => setTimeout(resolve, 250));
            }
            if (!ready()) {
              status.textContent = 'O OneSignal ainda não confirmou o cadastro deste aparelho. Feche e reabra o aplicativo antes de tentar novamente.';
              return;
            }
          }
          if (sub.id) {
            await sdk.User.addTags({
              [devotionTag]: devotion.checked ? 'yes' : 'no',
              [readingTag]: reading.checked ? 'yes' : 'no'
            });
          }
          status.textContent = devotion.checked || reading.checked
            ? 'Preferências registradas neste aparelho.' + (test ? ' Código de teste: ' + sub.id : '')
            : 'Nenhum aviso selecionado.';
        } catch (error) {
          console.warn('OneSignal: falha no cadastro', error?.message);
          status.textContent = 'Não foi possível salvar. Tente novamente.';
        } finally {
          save.disabled = false;
        }
      };
    } catch (error) {
      console.warn('OneSignal: falha de inicialização', error?.message);
      const message = String(error?.message || error?.name || '');
      const reason = /origin|domain|allowed.*site/i.test(message) ? 'endereço do site recusado'
        : /worker|scope/i.test(message) ? 'serviço de avisos do navegador'
        : /storage|indexeddb|quota/i.test(message) ? 'armazenamento do navegador'
        : /fetch|network|load|timeout/i.test(message) ? 'conexão com o OneSignal'
        : /permission|notallowed/i.test(message) ? 'permissão de notificações'
        : 'inicialização do OneSignal';
      status.textContent = 'Falha ao iniciar os avisos: ' + reason + '. Diagnóstico v8.';
      const reload = document.createElement('button');
      reload.type = 'button';
      reload.className = 'btn secondary';
      reload.textContent = 'Recarregar teste';
      reload.onclick = () => location.reload();
      if (!test) { status.textContent = 'Não foi possível conectar os avisos. Tente novamente mais tarde.'; return; }
      const diagnostic = document.createElement('p');
      const safeMessage = message
        .replace(/\bhttps?:\/\/[^\s"'<>]+/gi, value => {
          try {
            const url = new URL(value);
            return url.origin === location.origin ? url.origin + url.pathname : url.origin;
          } catch { return '[endereço oculto]'; }
        })
        .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, '[e-mail oculto]')
        .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[identificador oculto]')
        .replace(/\s+/g, ' ').slice(0, 320);
      diagnostic.textContent = 'Detalhe do navegador: ' + (error?.name || 'Erro') + ' — ' + (safeMessage || 'sem descrição');
      status.after(diagnostic, reload);
    }
  });
  const script = document.createElement('script');
  script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
  script.onerror = () => { status.textContent = 'Não foi possível carregar os avisos.'; };
  document.head.append(script);
})();
