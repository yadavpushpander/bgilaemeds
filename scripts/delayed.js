// add delayed functionality here
import { loadLaunch } from './martech.js';
import loadChatbot from './chatbot.js';

// Adobe Launch: Adobe Analytics, Web SDK, Audience Manager and the Google / Facebook
// tags it manages. Loads after the GoTrust consent shim.
loadLaunch();

// Yellow.ai chatbot with the site's round chat launcher
loadChatbot();
