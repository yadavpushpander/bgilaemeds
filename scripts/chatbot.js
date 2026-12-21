/*
 * Yellow.ai chatbot, mirroring www.bajajgeneralinsurance.com:
 * the widget's own chat button is hidden and a round launcher ("boing") opens the bot.
 * Campaign parameters from the URL (src, param1-3, gclid) are passed to the bot.
 */

const CHATBOT_CONFIG = {
  bot: 'x1714103142268',
  host: 'https://r0.cloud.yellow.ai',
  widget: 'https://cdn.yellowmessenger.com/plugin/widget-v2/latest/dist/main.min.js',
  launcherImage: '/images/chatbot/chat-launcher.webp',
  launcherLabel: 'Chat with us',
};

function scriptNonce() {
  const withNonce = document.querySelector('script[nonce]');
  return withNonce ? withNonce.nonce || withNonce.getAttribute('nonce') : '';
}

function urlParam(name) {
  return new URLSearchParams(window.location.search).get(name) || '';
}

function whenBotReady(callback, attempts = 50) {
  if (document.getElementById('ymIframe')?.offsetWidth) {
    callback(true);
  } else if (attempts > 0) {
    setTimeout(() => whenBotReady(callback, attempts - 1), 200);
  } else {
    callback(false);
  }
}

function loadWidget() {
  if (window.YellowMessengerPlugin?.openBot) return null;
  window.ymConfig = window.ymConfig || {
    bot: CHATBOT_CONFIG.bot,
    host: CHATBOT_CONFIG.host,
    hideChatButton: true,
    autoOpen: true,
    payload: {
      type: '',
      data_source: urlParam('src'),
      param1: urlParam('param1'),
      param2: urlParam('param2'),
      param3: urlParam('param3'),
      gclid: urlParam('gclid'),
    },
  };
  const script = document.createElement('script');
  script.src = CHATBOT_CONFIG.widget;
  script.async = true;
  const nonce = scriptNonce();
  if (nonce) script.nonce = nonce;
  return script;
}

function createLauncher() {
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'chatbot-launcher';
  launcher.setAttribute('aria-label', CHATBOT_CONFIG.launcherLabel);
  const img = document.createElement('img');
  img.src = `${window.hlx?.codeBasePath || ''}${CHATBOT_CONFIG.launcherImage}`;
  img.alt = '';
  img.width = 40;
  img.height = 40;
  launcher.append(img);
  launcher.addEventListener('click', () => {
    if (launcher.hasAttribute('aria-busy')) return;
    launcher.setAttribute('aria-busy', 'true');
    const script = loadWidget();
    const finish = (ready) => {
      launcher.removeAttribute('aria-busy');
      if (ready) {
        launcher.hidden = true;
      } else {
        script?.remove();
      }
    };
    if (script) {
      script.addEventListener('load', () => whenBotReady(finish), { once: true });
      script.addEventListener('error', () => finish(false), { once: true });
      document.head.append(script);
    } else {
      window.YellowMessengerPlugin.openBot();
      whenBotReady(finish);
    }
  });
  // the widget posts "ym-bot-closed" when the visitor closes the chat
  window.addEventListener('message', (e) => {
    try {
      const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (data && data.event_code === 'ym-bot-closed') launcher.hidden = false;
    } catch (err) {
      // ignore messages that are not from the widget
    }
  });
  document.body.append(launcher);
}

/** Mounts the launcher. The vendor widget loads when the visitor opens chat. */
export default function loadChatbot() {
  if (!window.ymConfig && !document.querySelector('.chatbot-launcher')) createLauncher();
}
