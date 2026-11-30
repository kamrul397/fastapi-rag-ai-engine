// DocuSense AI Studio Client Logic

// Global tab switcher accessible anywhere
function docuSenseSwitchTab(tabId) {
  const navTabs = document.querySelectorAll('.nav-tab');
  const tabPanes = document.querySelectorAll('.tab-pane');

  navTabs.forEach(t => t.classList.remove('active'));
  tabPanes.forEach(p => p.classList.remove('active'));

  const tabBtn = document.querySelector(`.nav-tab[data-tab="${tabId}"]`);
  const pane = document.getElementById(tabId);
  if (tabBtn && pane) {
    tabBtn.classList.add('active');
    pane.classList.add('active');
  }
}
window.docuSenseSwitchTab = docuSenseSwitchTab;

document.addEventListener('DOMContentLoaded', () => {
  // 1. Check Backend Health
  const statusIndicator = document.querySelector('.status-indicator');
  const backendStatusText = document.getElementById('backend-status');

  async function checkHealth() {
    try {
      const res = await fetch('/');
      if (res.ok) {
        statusIndicator.classList.add('online');
        backendStatusText.textContent = 'Backend Online (Gemini & ChromaDB Ready)';
      }
    } catch {
      statusIndicator.classList.remove('online');
      backendStatusText.textContent = 'Backend Disconnected';
    }
  }
  checkHealth();

  // 2. Tab Navigation
  const navTabs = document.querySelectorAll('.nav-tab');

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.tab;
      docuSenseSwitchTab(targetId);
    });
  });

  // 3. User Manual Handlers
  const openGuideBtn = document.getElementById('open-guide-btn');
  openGuideBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    docuSenseSwitchTab('user-manual');
  });

  document.querySelectorAll('.manual-action-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'quick-ingest') {
        docuSenseSwitchTab('document-ingest');
        loadSampleDocBtn?.click();
      } else if (action === 'quick-chat') {
        docuSenseSwitchTab('rag-chat');
        document.getElementById('rag-input')?.focus();
      } else if (action === 'quick-search') {
        docuSenseSwitchTab('semantic-search');
        document.getElementById('search-query')?.focus();
      }
    });
  });

  // 4. Range Slider Value Sync
  const rangeSync = [
    { input: 'search-top-k', val: 'top-k-val' },
    { input: 'chunk-size', val: 'chunk-size-val' },
    { input: 'chunk-overlap', val: 'chunk-overlap-val' },
    { input: 'stream-temp', val: 'stream-temp-val' },
  ];
  rangeSync.forEach(({ input, val }) => {
    const el = document.getElementById(input);
    const label = document.getElementById(val);
    if (el && label) {
      el.addEventListener('input', () => { label.textContent = el.value; });
    }
  });

  // 5. Sample Document Preset Loader
  const loadSampleDocBtn = document.getElementById('load-sample-doc-btn');
  const docTitleInput = document.getElementById('doc-title');
  const docContentInput = document.getElementById('doc-content');

  loadSampleDocBtn?.addEventListener('click', () => {
    docTitleInput.value = 'python_ecosystem_master_guide';
    docContentInput.value = `FastAPI is a modern, high-performance web framework for building APIs with Python based on standard Python type hints. It is on par with NodeJS and Go in terms of speed, and it generates automatic Swagger UI documentation at /docs.

ChromaDB is an open-source AI-native embedding vector database designed to store knowledge as vectors for LLM applications. It uses HNSW indexing for fast nearest neighbor search and operates locally in-process without requiring external database servers.

Meanwhile, Django is a full-stack batteries-included web framework that includes a built-in ORM, admin panel, and session authentication system out of the box.

In AI engineering, Retrieval-Augmented Generation (RAG) is the pattern of retrieving factual context from a vector database and injecting it into the LLM prompt to prevent hallucinations and provide source citations.`;
  });

  // 6. Document Ingestion Form
  const ingestForm = document.getElementById('ingest-form');
  const ingestSubmitBtn = document.getElementById('ingest-submit-btn');
  const ingestFeedback = document.getElementById('ingest-feedback');

  ingestForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnSpinner = ingestSubmitBtn.querySelector('.btn-spinner');
    btnSpinner.classList.remove('hidden');
    ingestSubmitBtn.disabled = true;
    ingestFeedback.classList.add('hidden');

    try {
      const payload = {
        title: docTitleInput.value.trim(),
        content: docContentInput.value.trim(),
        chunk_size: parseInt(document.getElementById('chunk-size').value, 10),
        chunk_overlap: parseInt(document.getElementById('chunk-overlap').value, 10),
      };

      const res = await fetch('/api/documents/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to ingest document');

      ingestFeedback.className = 'feedback-badge feedback-success';
      ingestFeedback.textContent = `✅ Successfully ingested "${data.document_title}"! Generated ${data.chunks_created} vector chunks in ChromaDB.`;
      ingestFeedback.classList.remove('hidden');
    } catch (err) {
      alert(`Ingestion Error: ${err.message}`);
    } finally {
      btnSpinner.classList.add('hidden');
      ingestSubmitBtn.disabled = false;
    }
  });

  // 7. Semantic Vector Search Form
  const searchForm = document.getElementById('search-form');
  const searchSubmitBtn = document.getElementById('search-submit-btn');
  const searchResultsContainer = document.getElementById('search-results-container');

  searchForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('search-query').value.trim();
    const top_k = parseInt(document.getElementById('search-top-k').value, 10);

    const btnSpinner = searchSubmitBtn.querySelector('.btn-spinner');
    btnSpinner.classList.remove('hidden');
    searchSubmitBtn.disabled = true;

    try {
      const res = await fetch('/api/documents/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, top_k })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Search failed');

      if (!data.results || data.results.length === 0) {
        searchResultsContainer.innerHTML = `
          <div class="empty-state">
            <span class="empty-icon">📭</span>
            <p>No matching vectors found. Try ingesting some documents first!</p>
          </div>
        `;
        return;
      }

      searchResultsContainer.innerHTML = data.results.map((r, i) => {
        const percent = Math.max(0, Math.min(100, Math.round(r.similarity_score * 100)));
        return `
          <div class="search-result-card">
            <div class="result-card-header">
              <span class="result-source">#${i + 1} • ${r.metadata?.source || 'Document'} <span class="chunk-chip">${r.id}</span></span>
              <div class="similarity-bar-container">
                <span>${(r.similarity_score).toFixed(3)} (${percent}%)</span>
                <div class="similarity-bar">
                  <div class="similarity-fill" style="width: ${percent}%;"></div>
                </div>
              </div>
            </div>
            <p class="result-card-content">${escapeHtml(r.content)}</p>
          </div>
        `;
      }).join('');
    } catch (err) {
      alert(`Search Error: ${err.message}`);
    } finally {
      btnSpinner.classList.add('hidden');
      searchSubmitBtn.disabled = false;
    }
  });

  // 8. Grounded RAG Q&A Assistant
  const ragForm = document.getElementById('rag-form');
  const ragInput = document.getElementById('rag-input');
  const ragSubmitBtn = document.getElementById('rag-submit-btn');
  const chatMessages = document.getElementById('chat-messages');
  const structuredToggle = document.getElementById('rag-structured-toggle');
  const clearChatBtn = document.getElementById('clear-chat-btn');

  clearChatBtn?.addEventListener('click', () => {
    chatMessages.innerHTML = `
      <div class="message assistant-message">
        <div class="message-avatar">🤖</div>
        <div class="message-body">
          <p>Chat cleared! Ready for new questions based on your ChromaDB knowledge base.</p>
        </div>
      </div>
    `;
  });

  // Sample Query Pills
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('sample-pill')) {
      ragInput.value = e.target.dataset.query;
      ragForm.dispatchEvent(new Event('submit'));
    }
  });

  ragForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const question = ragInput.value.trim();
    if (!question) return;

    appendMessage('user', escapeHtml(question));
    ragInput.value = '';

    const btnSpinner = ragSubmitBtn.querySelector('.btn-spinner');
    btnSpinner.classList.remove('hidden');
    ragSubmitBtn.disabled = true;

    const loadingId = 'loading-' + Date.now();
    appendMessage('assistant', '<span class="text-muted">Searching ChromaDB and consulting Gemini model...</span>', loadingId);

    try {
      const isStructured = structuredToggle.checked;
      const endpoint = isStructured ? '/api/rag/ask-structured' : '/api/rag/ask';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, top_k: 3, temperature: 0.1 })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to get answer');

      const loadingMsg = document.getElementById(loadingId);
      if (loadingMsg) loadingMsg.remove();

      if (isStructured && data.data) {
        const { answer, found_in_context, confidence, cited_chunk_ids } = data.data;
        const confidenceClass = `badge-confidence-${confidence || 'medium'}`;
        
        let metaHtml = `
          <div class="meta-row">
            <span class="badge ${confidenceClass}">Confidence: ${confidence}</span>
            <span class="badge ${found_in_context ? 'badge-confidence-high' : 'badge-confidence-low'}">
              ${found_in_context ? 'Grounded in Context' : 'Missing from Docs'}
            </span>
            ${(cited_chunk_ids || []).map(id => `<span class="chunk-chip">Ref: ${id}</span>`).join(' ')}
          </div>
        `;

        appendMessage('assistant', `<p>${escapeHtml(answer)}</p>${metaHtml}`);
      } else {
        appendMessage('assistant', `<p>${escapeHtml(data.answer)}</p>`);
      }
    } catch (err) {
      const loadingMsg = document.getElementById(loadingId);
      if (loadingMsg) loadingMsg.remove();
      appendMessage('assistant', `<p style="color: var(--danger);">Error: ${escapeHtml(err.message)}</p>`);
    } finally {
      btnSpinner.classList.add('hidden');
      ragSubmitBtn.disabled = false;
    }
  });

  function appendMessage(role, htmlContent, id = null) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${role}-message`;
    if (id) msgDiv.id = id;

    const avatar = role === 'assistant' ? '🤖' : '👤';
    msgDiv.innerHTML = `
      <div class="message-avatar">${avatar}</div>
      <div class="message-body">${htmlContent}</div>
    `;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // 9. Server-Sent Events (SSE) Live Token Streaming Sandbox
  const streamForm = document.getElementById('stream-form');
  const streamSubmitBtn = document.getElementById('stream-submit-btn');
  const streamOutput = document.getElementById('stream-output');
  const tokenCountBadge = document.getElementById('stream-token-count');

  streamForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const prompt = document.getElementById('stream-prompt').value.trim();
    const temperature = parseFloat(document.getElementById('stream-temp').value);

    const btnSpinner = streamSubmitBtn.querySelector('.btn-spinner');
    btnSpinner.classList.remove('hidden');
    streamSubmitBtn.disabled = true;

    streamOutput.textContent = '';
    tokenCountBadge.textContent = 'Streaming...';

    try {
      const res = await fetch('/api/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, temperature })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Streaming connection failed');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let accumulatedTokens = 0;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunkText = decoder.decode(value, { stream: true });
        const lines = chunkText.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const rawData = line.slice(6);
            streamOutput.textContent += rawData;
            accumulatedTokens++;
            tokenCountBadge.textContent = `Tokens received: ~${accumulatedTokens}`;
          }
        }
      }
      tokenCountBadge.textContent = `Finished (~${accumulatedTokens} tokens)`;
    } catch (err) {
      streamOutput.textContent = `Streaming Error: ${err.message}`;
    } finally {
      btnSpinner.classList.add('hidden');
      streamSubmitBtn.disabled = false;
    }
  });

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
