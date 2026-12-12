import { getHTML } from './design/html.js';
import { state, SAFE_ID } from './design/model.js';
import * as ui from './design/ui_ux.js';

let BACKEND_API = "";

async function loadBackendUrl() {
  if (window.location.protocol === 'file:') { BACKEND_API = "https://just-testing-phi.vercel.app/api"; return; }
  try {
    const res = await fetch('/api/backend');
    if (!res.ok) throw new Error('Not Vercel environment');
    const data = await res.json();
    if (data && data.apiUrl) { BACKEND_API = data.apiUrl; return; }
  } catch (e) { console.warn('Vercel API not found. Using fallback.'); }
  BACKEND_API = "https://just-testing-phi.vercel.app/api"; // Fallback
}

async function apiFetch(path, opts = {}) {
  const res = await fetch(BACKEND_API + path, { ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  let payload = null;
  try { payload = await res.json(); } catch { throw new Error('Invalid server response'); }
  if (!res.ok || !payload || payload.success === false) throw new Error(payload?.error || ('HTTP ' + res.status));
  return payload;
}

const getCurrentRoute = () => { let p = window.location.pathname; if (p.endsWith('/')) p = p.slice(0, -1); if (!p) p = '/'; return p; };
const navigateTo = (path) => { try { history.pushState({}, '', path); } catch (_) {} handleRoute(); };

const loadAndRender = async () => {
  try {
    const res = await apiFetch('/tools');
    const data = res.data || {};
    state.tools = data.tools.filter(t => !t.isComingSoon);
    state.soonItems = data.tools.filter(t => t.isComingSoon);
    state.categories = data.categories.map(c => ({ name: c }));
    state.toolsLoaded = true;
    ui.buildCategoryTabs(); ui.renderAll();

    if (state.pendingRoute) {
      if (tryOpenToolByFormattedId(state.pendingRoute)) {
        if (document.getElementById('mainContent')) document.getElementById('mainContent').style.display = '';
        if (document.getElementById('chatView')) document.getElementById('chatView').style.display = 'none';
        if (document.getElementById('chat-3d-container')) document.getElementById('chat-3d-container').style.display = 'none';
      } else { try { history.replaceState({}, '', '/'); } catch (_) {} showHomeView(); }
      state.pendingRoute = null;
    }
  } catch (e) {
    console.error(e); state.toolsLoaded = true; ui.renderAll();
  }
};

const tryOpenToolByFormattedId = (formattedId) => {
  const rawId = decodeURIComponent(formattedId);
  const t = state.tools.find(x => x.id === rawId);
  if (!t) return false;
  ui.openToolUI(t, apiFetch);
  return true;
};

const clickTool = (t) => {
  ui.openToolUI(t, apiFetch);
  try { history.pushState({ toolId: t.id }, '', '/' + encodeURIComponent(t.id)); } catch (_) {}
};

const showHomeView = () => {
  ui.closeToolUI();
  if (document.getElementById('mainContent')) document.getElementById('mainContent').style.display = '';
  if (document.getElementById('chatView')) document.getElementById('chatView').style.display = 'none';
  if (document.getElementById('chat-3d-container')) document.getElementById('chat-3d-container').style.display = 'flex';
};

const showChatView = () => {
  ui.closeToolUI();
  if (document.getElementById('mainContent')) document.getElementById('mainContent').style.display = 'none';
  if (document.getElementById('chatView')) document.getElementById('chatView').style.display = 'flex';
  if (document.getElementById('chat-3d-container')) document.getElementById('chat-3d-container').style.display = 'none';
  ui.renderChatUI();
  setTimeout(() => { if (document.getElementById('chatInput')) document.getElementById('chatInput').focus(); }, 80);
};

const handleRoute = () => {
  const path = getCurrentRoute();
  if (path === '/' || path === '') { showHomeView(); return; }
  if (path === '/chat') { showChatView(); return; }
  const toolFormattedId = path.slice(1);
  if (!state.toolsLoaded) { state.pendingRoute = toolFormattedId; showHomeView(); return; }
  if (tryOpenToolByFormattedId(toolFormattedId)) {
    if (document.getElementById('mainContent')) document.getElementById('mainContent').style.display = '';
    if (document.getElementById('chatView')) document.getElementById('chatView').style.display = 'none';
    if (document.getElementById('chat-3d-container')) document.getElementById('chat-3d-container').style.display = 'none';
    return;
  }
  try { history.replaceState({}, '', '/'); } catch (_) {}
  showHomeView();
};

const sendChatMessage = async () => {
  if (state.chatSending || !document.getElementById('chatInput')) return;
  const text = document.getElementById('chatInput').value.trim();
  if (!text) return;

  state.chatSending = true; document.getElementById('chatInput').value = '';
  if (document.getElementById('chatSend')) document.getElementById('chatSend').disabled = true;

  state.chatHistory.push({ text, isUser: true }); ui.addChatBubble(text, true);
  document.getElementById('chatScroll').scrollTop = document.getElementById('chatScroll').scrollHeight;
  ui.addLoaderBubble('cl_active');

  try {
    const res = await apiFetch('/chat', {
      method: 'POST',
      body: JSON.stringify({ messages: state.chatHistory.slice(-10) })
    });
    ui.removeBubble('cl_active');
    const reply = res.data.content;
    state.chatHistory.push({ text: reply, isUser: false }); ui.addChatBubble(reply, false);
  } catch (err) {
    ui.removeBubble('cl_active'); ui.addChatBubble('Error: ' + (err.message || 'Something went wrong.'), false);
  } finally {
    state.chatSending = false;
    if (document.getElementById('chatSend')) document.getElementById('chatSend').disabled = false;
    document.getElementById('chatScroll').scrollTop = document.getElementById('chatScroll').scrollHeight;
    if (document.getElementById('chatInput')) document.getElementById('chatInput').focus();
  }
};

async function boot() {
  document.getElementById('app').innerHTML = getHTML();
  
  ui.initShader();
  ui.init3DChatModel(navigateTo);
  await loadBackendUrl(); 
  await loadAndRender(); 
  handleRoute();

  window.addEventListener('popstate', handleRoute);
  window.addEventListener('open-tool', (e) => clickTool(e.detail));
  
  document.getElementById('close-modal-btn').onclick = () => { ui.closeToolUI(); try { history.replaceState({}, '', '/'); } catch (_) {} handleRoute(); };
  document.getElementById('chat-back').onclick = () => navigateTo('/');
  document.getElementById('chatSend').onclick = sendChatMessage;
  document.getElementById('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); } });

  document.getElementById('search-input').addEventListener('input', () => {
    document.getElementById('search-clear').classList.toggle('hidden', !document.getElementById('search-input').value);
    ui.renderAll();
  });
  document.getElementById('search-clear').onclick = () => {
    document.getElementById('search-input').value = ''; document.getElementById('search-clear').classList.add('hidden');
    ui.renderAll(); document.getElementById('search-input').focus();
  };
  
  document.getElementById('chatMessages').addEventListener('click', (e) => {
    const btn = e.target.closest('.copy-btn'); if (!btn) return;
    navigator.clipboard.writeText(decodeURIComponent(btn.getAttribute('data-code'))).then(() => {
      const original = btn.textContent; btn.textContent = 'Copied!'; setTimeout(() => btn.textContent = original, 2000);
    }).catch(() => { btn.textContent = 'Failed'; setTimeout(() => btn.textContent = 'Copy', 2000); });
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();