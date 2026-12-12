export const state = {
    tools: [],
    soonItems: [],
    categories: [],
    currentCategory: 'All Tools',
    toolsLoaded: false,
    pendingRoute: null,
    chatHistory: [],
    chatSending: false,
    hasRenderedOnce: false
};

export const LANG_ALIASES = {
    'c++': 'cpp', 'c#': 'csharp', 'js': 'javascript', 'ts': 'typescript',
    'py': 'python', 'rb': 'ruby', 'sh': 'bash', 'yml': 'yaml', 'html': 'xml'
};

export const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;