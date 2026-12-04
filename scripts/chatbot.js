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
  if (window.YellowMessengerPlugin?.openBot) {
    callback();
  } else if (attempts > 0) {
    setTimeout(() => whenBotReady(callback, attempts - 1), 200);
  }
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
    launcher.hidden = true;
    whenBotReady(() => window.YellowMessengerPlugin.openBot());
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

/**
 * Loads the Yellow.ai widget and adds the chat launcher.
 */
export default function loadChatbot() {
  if (window.ymConfig) return;
  window.ymConfig = {
    bot: CHATBOT_CONFIG.bot,
    host: CHATBOT_CONFIG.host,
    hideChatButton: true,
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
  document.head.append(script);
  createLauncher();
}
