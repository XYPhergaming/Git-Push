import { state, LANG_ALIASES } from './model.js';

const $ = id => document.getElementById(id);

export const initShader = () => {
  const canvas = $('shader-canvas');
  if (!canvas) return;
  const gl = canvas.getContext('webgl2');
  if (!gl) return;

  const vsSrc = `#version 300 es
  in vec2 position; void main() { gl_Position = vec4(position, 0.0, 1.0); }`;
  const fsSrc = `#version 300 es
  precision highp float; uniform float u_time; uniform vec2 u_resolution; uniform float u_speed; uniform vec3 u_radii; uniform vec2 u_smoothK; out vec4 fragColor;
  float sdCircle(vec2 p, float r) { return length(p) - r; }
  float opSmoothUnion(float d1, float d2, float k) { float h = clamp(0.5 + 0.5 * (d2 - d1) / k, 0.0, 1.0); return mix(d2, d1, h) - k * h * (1.0 - h); }
  float mapScene(vec2 uv) { float t = u_time * u_speed; vec2 p1 = vec2(cos(t * 0.5), sin(t * 0.5)) * 0.3; vec2 p2 = vec2(cos(t * 0.7 + 2.1), sin(t * 0.6 + 2.1)) * 0.4; vec2 p3 = vec2(cos(t * 0.4 + 4.2), sin(t * 0.8 + 4.2)) * 0.35; float b1 = sdCircle(uv - p1, u_radii.x); float b2 = sdCircle(uv - p2, u_radii.y); float b3 = sdCircle(uv - p3, u_radii.z); float u12 = opSmoothUnion(b1, b2, u_smoothK.x); return opSmoothUnion(u12, b3, u_smoothK.y); }
  void main() { vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / u_resolution.y; float d = mapScene(uv); vec3 base = vec3(0.01 / abs(d)); vec3 pha = 0.5 + 0.5 * cos(u_time * 0.5 + uv.xyx + vec3(0,1,2)); vec3 col = clamp(base * pha, 0.0, 1.0); fragColor = vec4(col * 0.6, 1.0); }`;

  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };

  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return;

  const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,1,-1,-1,1,1,1,-1]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, "position"); gl.enableVertexAttribArray(posLoc); gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "u_resolution"); const uTime = gl.getUniformLocation(prog, "u_time"); const uSpeed = gl.getUniformLocation(prog, "u_speed"); const uRadii = gl.getUniformLocation(prog, "u_radii"); const uK = gl.getUniformLocation(prog, "u_smoothK");

  const resize = () => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  if (window.ResizeObserver) { new ResizeObserver(resize).observe(canvas.parentElement); } else { window.addEventListener('resize', resize); }
  setTimeout(resize, 100);

  const animate = (t) => {
    gl.uniform2f(uRes, canvas.width, canvas.height); gl.uniform1f(uTime, t * 0.001); gl.uniform1f(uSpeed, 0.6); gl.uniform3fv(uRadii, [0.25, 0.18, 0.3]); gl.uniform2fv(uK, [0.2, 0.3]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
};

export const init3DChatModel = (onNavigate) => {
  const container = $('chat-3d-container');
  if (!container) return;

  const SIZE = 80;
  let droneX = Math.max(0, document.documentElement.clientWidth - SIZE - 20);
  let droneY = Math.max(0, window.innerHeight - SIZE - 20);
  let targetX = droneX, targetY = droneY;
  container.style.transform = `translate(${droneX}px, ${droneY}px)`;

  const updateBounds = () => ({ maxW: Math.max(0, document.documentElement.clientWidth - SIZE), maxH: Math.max(0, window.innerHeight - SIZE) });
  const pickTarget = () => { const { maxW, maxH } = updateBounds(); targetX = Math.random() * maxW; targetY = Math.random() * maxH; };
  setInterval(pickTarget, 4000); pickTarget();

  const applyFallback = () => {
    container.innerHTML = `<div class="fallback-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>`;
  };
  const bindClick = () => { container.onclick = () => { if (window.location.pathname !== '/chat') onNavigate('/chat'); }; };

  try {
    if (typeof THREE === 'undefined') { applyFallback(); bindClick(); return; }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, SIZE / SIZE, 0.1, 1000);
    camera.position.z = 3.5;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(SIZE, SIZE); renderer.setPixelRatio(window.devicePixelRatio); container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.2));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5); dirLight.position.set(5, 5, 5); scene.add(dirLight);

    let model = null, mixer = null; const clock = new THREE.Clock();
    if (THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      loader.load('https://kit-v-01-00-00-m.vercel.app/drone_chat_bot.glb', (gltf) => {
        model = gltf.scene; const box = new THREE.Box3().setFromObject(model); const center = box.getCenter(new THREE.Vector3()); const size = box.getSize(new THREE.Vector3());
        model.position.x += (model.position.x - center.x); model.position.y += (model.position.y - center.y); model.position.z += (model.position.z - center.z);
        const maxDim = Math.max(size.x, size.y, size.z); const scale = 2.5 / maxDim; model.scale.set(scale, scale, scale);
        if (gltf.animations && gltf.animations.length > 0) { mixer = new THREE.AnimationMixer(model); gltf.animations.forEach(clip => mixer.clipAction(clip).play()); }
        scene.add(model);
      }, undefined, () => applyFallback());
    } else { applyFallback(); }

    const animate = () => {
      requestAnimationFrame(animate); const delta = clock.getDelta(); const elapsedTime = clock.getElapsedTime(); if (mixer) mixer.update(delta);
      const dx = targetX - droneX; const dy = targetY - droneY; const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 2) { droneX += (dx / dist) * 1.2; droneY += (dy / dist) * 1.2; }
      container.style.transform = `translate(${droneX}px, ${droneY}px)`;
      if (model) { model.position.y = Math.sin(elapsedTime * 2) * 0.1; model.rotation.z = Math.sin(elapsedTime * 1.5) * 0.05; }
      renderer.render(scene, camera);
    };
    animate(); bindClick();
  } catch (err) { console.error('3D model failed:', err); applyFallback(); bindClick(); }
};

export const renderAll = () => {
  if (!state.toolsLoaded) return;
  const term = $('search-input').value.trim().toLowerCase();
  const filterList = (arr) => arr.filter(t => (state.currentCategory === 'All Tools' || (t.category || 'Uncategorized') === state.currentCategory) && (!term || (t.title || '').toLowerCase().includes(term)));

  const draw = (list, containerId, isSoon) => {
    const container = $(containerId);
    if (!container) return;
    container.innerHTML = '';
    if (!list.length) { container.innerHTML = '<div class="text-sm text-gray-400 col-span-full text-center py-8">No tools found</div>'; return; }
    list.forEach((t, i) => {
      const card = document.createElement('div');
      card.className = 'tool-card';
      if (!state.hasRenderedOnce) { card.classList.add('animate-enter'); card.style.animationDelay = (i * 0.05) + 's'; }
      if (isSoon) { card.style.opacity = '0.5'; card.style.cursor = 'not-allowed'; card.setAttribute('aria-disabled', 'true'); }
      const wrap = document.createElement('div'); wrap.className = 'flex-grow';
      const title = document.createElement('h3'); title.className = 'tool-title'; title.textContent = t.title || 'Untitled'; wrap.appendChild(title);
      const tag = document.createElement('div'); tag.className = 'card-category-tag'; tag.textContent = t.category || 'Uncategorized'; card.appendChild(wrap); card.appendChild(tag);
      if (!isSoon) card.onclick = () => window.dispatchEvent(new CustomEvent('open-tool', { detail: t }));
      container.appendChild(card);
    });
  };

  draw(filterList(state.tools.filter(t => t.isNew)), 'new-tools', false);
  draw(filterList(state.tools), 'all-tools', false);
  draw(filterList(state.soonItems), 'coming-soon-tools', true);
  state.hasRenderedOnce = true;
};

export const buildCategoryTabs = () => {
  const container = $('category-tabs');
  if (!container) return;
  container.innerHTML = '';
  const counts = { 'All Tools': state.tools.length + state.soonItems.length };
  [...state.tools, ...state.soonItems].forEach(t => { const c = t.category || 'Uncategorized'; counts[c] = (counts[c] || 0) + 1; });
  const list = ['All Tools', ...state.categories.map(c => c.name).filter(n => counts[n] > 0)];
  if (!list.includes(state.currentCategory)) state.currentCategory = 'All Tools';

  list.forEach(c => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'category-tab' + (c === state.currentCategory ? ' active' : '');
    btn.textContent = c;
    btn.onclick = () => {
      state.currentCategory = c;
      container.querySelectorAll('.category-tab').forEach(x => x.classList.toggle('active', x.textContent === c));
      renderAll();
    };
    container.appendChild(btn);
  });
};

export const openToolUI = async (t, apiFetch) => {
  const container = $('chat-3d-container'); if (container) container.style.display = 'none';
  $('modal-tool-title').textContent = t.title || 'Tool';
  $('tool-modal').classList.add('active');
  document.body.style.overflow = 'hidden';
  
  $('tool-iframe').removeAttribute('src');
  $('tool-iframe').srcdoc = '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:2rem;text-align:center;color:#6b7280"><h2>Loading Tool...</h2></body></html>';

  try {
    const res = await apiFetch('/tools/' + encodeURIComponent(t.id));
    const toolData = res.data;
    if (toolData.url) { $('tool-iframe').removeAttribute('srcdoc'); $('tool-iframe').src = toolData.url; } 
    else if (toolData.htmlContent) { $('tool-iframe').srcdoc = toolData.htmlContent; } 
    else { $('tool-iframe').srcdoc = '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:2rem;text-align:center;color:#6b7280"><h2>Tool unavailable</h2><p>No content provided.</p></body></html>'; }
    apiFetch('/tools/' + encodeURIComponent(t.id) + '/view', { method: 'POST' }).catch(() => {});
  } catch (err) {
    $('tool-iframe').srcdoc = '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:2rem;text-align:center;color:#991b1b"><h2>Error</h2><p>Failed to load tool content.</p></body></html>';
  }
};

export const closeToolUI = () => {
  if (!$('tool-modal').classList.contains('active')) return;
  $('tool-modal').classList.remove('active');
  document.body.style.overflow = '';
  $('tool-iframe').removeAttribute('srcdoc'); $('tool-iframe').removeAttribute('src');
  if ((window.location.pathname === '/' || window.location.pathname === '') && $('chat-3d-container')) $('chat-3d-container').style.display = 'flex';
};

export const processMessageText = (text) => {
  const parts = text.split(/(```[\s\S]*?```)/g);
  let html = '';
  parts.forEach(part => {
    if (part.startsWith('```') && part.endsWith('```') && part.length >= 6) {
      const inner = part.slice(3, -3);
      let lang = 'javascript'; let code = inner;
      const m = inner.match(/^([a-zA-Z0-9+#]+)\r?\n([\s\S]*)$/);
      if (m) { lang = m[1]; code = m[2]; } else { code = inner.replace(/^\r?\n/, ''); }
      const rawCode = code.replace(/\s+$/, ''); const finalLang = (LANG_ALIASES[lang.toLowerCase()] || lang.toLowerCase()).replace(/[^a-z0-9]/g, '') || 'plaintext';
      const escapedCode = rawCode.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); const dataCode = encodeURIComponent(rawCode);
      html += `<div class="code-block-wrapper"><div class="code-header"><span>${finalLang}</span><button class="copy-btn" type="button" data-code="${dataCode}">Copy</button></div><pre><code class="language-${finalLang}">${escapedCode}</code></pre></div>`;
    } else {
      html += part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    }
  });
  return html;
};

export const addChatBubble = (text, isUser) => {
  const container = $('chatMessages'); if (!container) return;
  const b = document.createElement('div'); b.className = 'chat-bubble ' + (isUser ? 'user' : 'ai');
  if (isUser) { b.textContent = text; } else {
    b.innerHTML = processMessageText(text);
    b.querySelectorAll('pre code').forEach((block) => { if (window.hljs && block.dataset.highlighted !== 'yes') { try { hljs.highlightElement(block); } catch (_) {} } });
  }
  container.appendChild(b);
};

export const addLoaderBubble = (id) => {
  const container = $('chatMessages'); if (!container) return;
  const b = document.createElement('div'); b.id = id; b.className = 'chat-loader'; b.innerHTML = '<span></span><span></span><span></span>';
  container.appendChild(b);
};

export const removeBubble = (id) => { const b = document.getElementById(id); if (b) b.remove(); };

export const renderChatUI = () => {
  const container = $('chatMessages'); if (!container) return;
  container.innerHTML = '';
  if (state.chatHistory.length) state.chatHistory.forEach(m => addChatBubble(m.text, m.isUser));
  if (state.chatSending) { addLoaderBubble('cl_active'); if ($('chatSend')) $('chatSend').disabled = true; } 
  else { if ($('chatSend')) $('chatSend').disabled = false; }
  if ($('chatScroll')) $('chatScroll').scrollTop = $('chatScroll').scrollHeight;
};