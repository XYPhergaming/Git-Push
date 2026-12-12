export const getHTML = () => `
<div id="tool-modal" role="dialog" aria-modal="true">
  <div class="modal-header">
    <div class="flex items-center gap-2 overflow-hidden flex-1">
      <button type="button" id="close-modal-btn" class="flex-shrink-0 border-none cursor-pointer bg-transparent p-2 text-gray-900" aria-label="Close">
        <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      <h3 id="modal-tool-title" class="text-base md:text-lg font-bold text-gray-900 truncate">Tool</h3>
    </div>
  </div>
  <iframe id="tool-iframe" title="Tool content" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads allow-pointer-lock" referrerpolicy="no-referrer" allow="clipboard-read; clipboard-write; microphone; camera; geolocation"></iframe>
</div>

<div id="mainContent" class="flex-grow flex flex-col overflow-hidden relative">
  <header id="appHeader" class="pt-8 pb-8 px-4 md:pt-12 md:pb-12 animate-enter flex-shrink-0 relative z-10">
    <canvas id="shader-canvas"></canvas>
    <div class="header-content container mx-auto max-w-4xl text-center">
      <h1 class="text-4xl md:text-7xl font-extrabold mb-6 md:mb-8 tracking-tight drop-shadow-lg">KITOX</h1>
      <div id="search-wrapper" class="relative w-full max-w-2xl mx-auto shadow-2xl rounded-full">
        <input type="text" id="search-input" placeholder="Search developer tools..." class="w-full py-3 md:py-4 pl-5 md:pl-6 pr-12 rounded-full bg-white text-gray-900 text-sm md:text-base focus:outline-none" autocomplete="off">
        <button type="button" id="search-clear" class="absolute right-2 top-1.5 md:top-2 p-2 bg-black text-white rounded-full border-none cursor-pointer hover:bg-gray-800 transition-colors hidden" aria-label="Clear search">
          <svg class="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  </header>

  <div id="frozen-categories" class="flex-shrink-0 z-10 border-b border-gray-200" style="background: var(--bg-body);">
    <div class="container mx-auto px-4 py-3 max-w-7xl">
      <div id="category-tabs" class="category-tabs"></div>
    </div>
  </div>

  <main class="flex-grow flex flex-col overflow-hidden relative" style="min-height:0;">
    <div id="homeView" class="flex-grow overflow-y-auto">
      <div class="container mx-auto px-4 py-6 max-w-7xl">
        <section class="mb-10"><h2 class="section-heading">New</h2><div class="grid-section" id="new-tools"><div class="skeleton-card"></div><div class="skeleton-card"></div></div></section>
        <section class="mb-10"><h2 class="section-heading">All Tools</h2><div class="grid-section" id="all-tools"><div class="skeleton-card"></div><div class="skeleton-card"></div></div></section>
        <section class="mb-10"><h2 class="section-heading text-gray-400">Coming Soon</h2><div class="grid-section opacity-60" id="coming-soon-tools"><div class="skeleton-card"></div><div class="skeleton-card"></div></div></section>
      </div>
    </div>
  </main>
</div>

<div id="chatView" style="display:none;">
  <div class="chat-page-header">
    <div class="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <button id="chat-back" class="chat-back-btn" aria-label="Back to home">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 18l-6-6 6-6"/></svg>
        </button>
        <span class="chat-page-title">Kitox for Development</span>
      </div>
    </div>
  </div>
  <div id="chatScroll"><div id="chatMessages"></div></div>
  <div class="chat-input-area">
    <div class="chat-input-wrapper">
      <input type="text" id="chatInput" class="chat-input" placeholder="Ask about coding, APIs, debugging...">
      <button id="chatSend" class="chat-send">Send</button>
    </div>
  </div>
</div>

<div id="chat-3d-container" title="Ask Kitox AI"></div>
`;