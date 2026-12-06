// DocuSense AI Studio Client Application
document.addEventListener('DOMContentLoaded', () => {
  const statusDot = document.getElementById('status-dot');
  const backendStatusText = document.getElementById('backend-status');

  // 1. Backend Health Check
  async function checkHealth() {
    try {
      const res = await fetch('/');
      if (res.ok) {
        statusDot.classList.add('online');
        statusDot.classList.remove('offline');
        backendStatusText.textContent = 'API Online';
      } else {
        throw new Error('Non-OK response');
      }
    } catch {
      statusDot.classList.remove('online');
      statusDot.classList.add('offline');
      backendStatusText.textContent = 'API Disconnected';
    }
  }
  checkHealth();

  // 2. Sidebar View Navigation
  const navItems = document.querySelectorAll('.nav-item');
  const viewPanes = document.querySelectorAll('.view-pane');

  function switchView(viewId) {
    navItems.forEach(item => {
      const isTarget = item.dataset.view === viewId;
      item.classList.toggle('active', isTarget);
      if (isTarget) {
        item.setAttribute('aria-current', 'page');
        item.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else {
        item.removeAttribute('aria-current');
      }
    });

    viewPanes.forEach(pane => {
      const isTarget = pane.id === viewId;
      pane.classList.toggle('active', isTarget);
      pane.hidden = !isTarget;
    });
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
  });

  // 3. Range Slider Sync
  const rangeBindings = [
    { inputId: 'search-top-k', labelId: 'top-k-val' },
    { inputId: 'chunk-size', labelId: 'chunk-size-val' },
    { inputId: 'chunk-overlap', labelId: 'chunk-overlap-val' },
    { inputId: 'stream-temp', labelId: 'stream-temp-val' },
  ];

  rangeBindings.forEach(({ inputId, labelId }) => {
    const input = document.getElementById(inputId);
    const label = document.getElementById(labelId);
    if (input && label) {
      input.addEventListener('input', () => {
        label.textContent = input.value;
        if (inputId === 'chunk-size' || inputId === 'chunk-overlap') {
          updateDocStats();
        }
      });
    }
  });

  // 4. Document Ingestion + Live Chunk Estimation + File Import
  const loadSampleDocBtn = document.getElementById('load-sample-doc-btn');
  const fileImportInput = document.getElementById('file-import-input');
  const docTitleInput = document.getElementById('doc-title');
  const docContentInput = document.getElementById('doc-content');
  const docStatsLabel = document.getElementById('doc-stats');
  const chunkSizeInput = document.getElementById('chunk-size');
  const chunkOverlapInput = document.getElementById('chunk-overlap');
  const ingestForm = document.getElementById('ingest-form');
  const ingestSubmitBtn = document.getElementById('ingest-submit-btn');
  const ingestFeedback = document.getElementById('ingest-feedback');

  function updateDocStats() {
    const len = docContentInput.value.trim().length;
    const size = parseInt(chunkSizeInput.value, 10) || 250;
    const overlap = parseInt(chunkOverlapInput.value, 10) || 0;
    const step = Math.max(1, size - Math.min(overlap, size - 1));
    const estChunks = len === 0 ? 0 : len <= size ? 1 : Math.ceil((len - overlap) / step);
    docStatsLabel.textContent = `${len.toLocaleString()} chars • ~${estChunks} chunk${estChunks === 1 ? '' : 's'}`;
  }

  docContentInput?.addEventListener('input', updateDocStats);

  function populateSampleGuide() {
    docTitleInput.value = 'python_ecosystem_master_guide';
    docContentInput.value = `FastAPI is a modern, high-performance web framework for building APIs with Python based on standard Python type hints. It is on par with NodeJS and Go in terms of speed, and it generates automatic Swagger UI documentation at /docs.

ChromaDB is an open-source AI-native embedding vector database designed to store knowledge as vectors for LLM applications. It uses HNSW indexing for fast nearest neighbor search and operates locally in-process without requiring external database servers.

Meanwhile, Django is a full-stack batteries-included web framework that includes a built-in ORM, admin panel, and session authentication system out of the box.

In AI engineering, Retrieval-Augmented Generation (RAG) is the pattern of retrieving factual context from a vector database and injecting it into the LLM prompt to prevent hallucinations and provide source citations.`;
    updateDocStats();
  }

  loadSampleDocBtn?.addEventListener('click', populateSampleGuide);

  fileImportInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      docTitleInput.value = file.name.replace(/\.[^.]+$/, '');
      docContentInput.value = String(reader.result || '');
      updateDocStats();
    };
    reader.readAsText(file);
    fileImportInput.value = '';
  });

  ingestForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const spinner = ingestSubmitBtn.querySelector('.spinner');
    spinner.classList.remove('hidden');
    ingestSubmitBtn.disabled = true;
    ingestFeedback.classList.add('hidden');

    try {
      const payload = {
        title: docTitleInput.value.trim(),
        content: docContentInput.value.trim(),
        chunk_size: parseInt(chunkSizeInput.value, 10),
        chunk_overlap: parseInt(chunkOverlapInput.value, 10),
      };

      const res = await fetch('/api/documents/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to ingest document');

      ingestFeedback.className = 'status-banner success';
      ingestFeedback.innerHTML = `
        <span>Indexed <strong>"${escapeHtml(data.document_title)}"</strong> into ${data.chunks_created} vector chunk(s).</span>
        <button type="button" class="btn btn-secondary btn-xs" id="jump-to-rag-btn">Ask in RAG Chat →</button>
      `;
      ingestFeedback.classList.remove('hidden');

      document.getElementById('jump-to-rag-btn')?.addEventListener('click', () => {
        switchView('rag-chat');
        document.getElementById('rag-input')?.focus();
      });
    } catch (err) {
      ingestFeedback.className = 'status-banner error';
      ingestFeedback.textContent = `Ingestion Error: ${err.message}`;
      ingestFeedback.classList.remove('hidden');
    } finally {
      spinner.classList.add('hidden');
      ingestSubmitBtn.disabled = false;
    }
  });

  // 5. Semantic Vector Search
  const searchForm = document.getElementById('search-form');
  const searchSubmitBtn = document.getElementById('search-submit-btn');
  const searchResultsContainer = document.getElementById('search-results-container');

  searchForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('search-query').value.trim();
    const top_k = parseInt(document.getElementById('search-top-k').value, 10);
    if (!query) return;

    const spinner = searchSubmitBtn.querySelector('.spinner');
    spinner.classList.remove('hidden');
    searchSubmitBtn.disabled = true;

    try {
      const res = await fetch('/api/documents/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, top_k }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Search failed');

      if (!data.results || data.results.length === 0) {
        searchResultsContainer.innerHTML = `
          <div class="empty-card">
            <h2>No Matching Vectors Found</h2>
            <p>Your local ChromaDB store is empty or no chunks matched. Try ingesting a document first.</p>
          </div>
        `;
        return;
      }

      searchResultsContainer.innerHTML = data.results.map((item, idx) => {
        const pct = Math.max(0, Math.min(100, Math.round(item.similarity_score * 100)));
        return `
          <article class="result-card">
            <div class="result-top">
              <div class="result-title">
                <span class="rank-badge">#${idx + 1}</span>
                <span>${escapeHtml(item.metadata?.source || 'Document')}</span>
                <span class="chunk-pill">${escapeHtml(item.id)}</span>
              </div>
              <div class="score-meter">
                <span>${item.similarity_score.toFixed(4)} (${pct}%)</span>
                <div class="meter-track" aria-hidden="true">
                  <div class="meter-fill" style="width: ${pct}%;"></div>
                </div>
              </div>
            </div>
            <p class="result-body">${escapeHtml(item.content)}</p>
          </article>
        `;
      }).join('');
    } catch (err) {
      searchResultsContainer.innerHTML = `
        <div class="status-banner error">Search Error: ${escapeHtml(err.message)}</div>
      `;
    } finally {
      spinner.classList.add('hidden');
      searchSubmitBtn.disabled = false;
    }
  });

  // 6. Grounded RAG Assistant
  const ragForm = document.getElementById('rag-form');
  const ragInput = document.getElementById('rag-input');
  const ragSubmitBtn = document.getElementById('rag-submit-btn');
  const ragTopKSelect = document.getElementById('rag-top-k');
  const chatMessages = document.getElementById('chat-messages');
  const structuredToggle = document.getElementById('rag-structured-toggle');
  const clearChatBtn = document.getElementById('clear-chat-btn');

  clearChatBtn?.addEventListener('click', () => {
    chatMessages.innerHTML = `
      <article class="msg msg-assistant">
        <div class="msg-avatar" aria-hidden="true">AI</div>
        <div class="msg-content">
          <p>Conversation cleared. Ready for new grounded questions from your ChromaDB knowledge base.</p>
          <div class="prompt-chips">
            <span class="chips-label">Try asking:</span>
            <button type="button" class="chip-btn" data-query="What is ChromaDB and what is it designed for?">What is ChromaDB?</button>
            <button type="button" class="chip-btn" data-query="What is Django and what does it include?">What is Django?</button>
            <button type="button" class="chip-btn" data-query="How can I bake a chocolate cake?">Chocolate cake? (Guardrail test)</button>
          </div>
        </div>
      </article>
    `;
  });

  // IME-safe Enter check
  ragInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.isComposing) {
      e.preventDefault();
    }
  });

  // Sample Query Chips
  chatMessages?.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip-btn');
    if (chip) {
      ragInput.value = chip.dataset.query || '';
      ragForm.requestSubmit();
    }
  });

  ragForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const question = ragInput.value.trim();
    if (!question) return;

    appendMessage('user', `<p class="msg-text">${escapeHtml(question)}</p>`);
    ragInput.value = '';

    const spinner = ragSubmitBtn.querySelector('.spinner');
    spinner.classList.remove('hidden');
    ragSubmitBtn.disabled = true;

    const loadingId = `loading-${Date.now()}`;
    appendMessage('assistant', '<span class="stat-muted">Retrieving vectors from ChromaDB &amp; generating answer...</span>', loadingId);

    try {
      const isStructured = structuredToggle.checked;
      const topK = parseInt(ragTopKSelect.value, 10) || 3;
      const endpoint = isStructured ? '/api/rag/ask-structured' : '/api/rag/ask';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, top_k: topK, temperature: 0.1 }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to generate answer');

      document.getElementById(loadingId)?.remove();

      if (isStructured && data.data) {
        const { answer, found_in_context, confidence, cited_chunk_ids } = data.data;
        const confLevel = ['high', 'medium', 'low'].includes(confidence) ? confidence : 'medium';
        const retrievedSources = data.retrieved_sources || [];

        const citationsHtml = (cited_chunk_ids || [])
          .map(id => `<span class="chunk-pill">Ref: ${escapeHtml(id)}</span>`)
          .join('');

        const sourcesListHtml = retrievedSources.length
          ? `<details class="sources-disclosure">
              <summary>Retrieved Chunks (${retrievedSources.length})</summary>
              <div class="sources-list">
                ${retrievedSources.map(s => `
                  <div class="source-row">
                    <span>${escapeHtml(s.id)} (${escapeHtml(s.source)})</span>
                    <span>${(s.similarity_score * 100).toFixed(1)}% match</span>
                  </div>
                `).join('')}
              </div>
            </details>`
          : '';

        const html = `
          <p class="msg-text">${escapeHtml(answer)}</p>
          <div class="msg-meta">
            <span class="status-pill pill-${confLevel}">Confidence: ${escapeHtml(confLevel)}</span>
            <span class="status-pill ${found_in_context ? 'pill-high' : 'pill-low'}">
              ${found_in_context ? '✓ Grounded in Context' : '✕ Not in Docs'}
            </span>
            ${citationsHtml}
          </div>
          ${sourcesListHtml}
        `;
        appendMessage('assistant', html);
      } else {
        appendMessage('assistant', `<p class="msg-text">${escapeHtml(data.answer)}</p>`);
      }
    } catch (err) {
      document.getElementById(loadingId)?.remove();
      appendMessage('assistant', `<div class="status-banner error">${escapeHtml(err.message)}</div>`);
    } finally {
      spinner.classList.add('hidden');
      ragSubmitBtn.disabled = false;
    }
  });

  function appendMessage(role, htmlContent, id = null) {
    const article = document.createElement('article');
    article.className = `msg msg-${role}`;
    if (id) article.id = id;

    article.innerHTML = `
      <div class="msg-avatar" aria-hidden="true">${role === 'assistant' ? 'AI' : 'YOU'}</div>
      <div class="msg-content">${htmlContent}</div>
    `;
    chatMessages.appendChild(article);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // 7. Live Token Stream (SSE)
  const streamForm = document.getElementById('stream-form');
  const streamSubmitBtn = document.getElementById('stream-submit-btn');
  const streamOutput = document.getElementById('stream-output');
  const tokenCountBadge = document.getElementById('stream-token-count');
  const streamLatencyBadge = document.getElementById('stream-latency');
  const streamLiveDot = document.getElementById('stream-live-dot');
  const copyStreamBtn = document.getElementById('copy-stream-btn');

  copyStreamBtn?.addEventListener('click', async () => {
    const text = streamOutput.textContent || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const orig = copyStreamBtn.textContent;
      copyStreamBtn.textContent = 'Copied!';
      setTimeout(() => { copyStreamBtn.textContent = orig; }, 1500);
    } catch {
      // Ignore clipboard failures
    }
  });

  streamForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const prompt = document.getElementById('stream-prompt').value.trim();
    const temperature = parseFloat(document.getElementById('stream-temp').value);
    if (!prompt) return;

    const spinner = streamSubmitBtn.querySelector('.spinner');
    spinner.classList.remove('hidden');
    streamSubmitBtn.disabled = true;
    streamLiveDot.classList.add('streaming');

    streamOutput.textContent = '';
    tokenCountBadge.textContent = '0 chunks';
    const startTime = performance.now();
    let timerId = setInterval(() => {
      streamLatencyBadge.textContent = `${((performance.now() - startTime) / 1000).toFixed(1)}s`;
    }, 100);

    try {
      const res = await fetch('/api/generate-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, temperature }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Streaming failed');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let chunkCount = 0;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        for (const line of text.split('\n')) {
          if (line.startsWith('data: ')) {
            streamOutput.textContent += line.slice(6);
            chunkCount++;
            tokenCountBadge.textContent = `${chunkCount} chunks`;
            streamOutput.scrollTop = streamOutput.scrollHeight;
          }
        }
      }
    } catch (err) {
      streamOutput.textContent = `Streaming Error: ${err.message}`;
    } finally {
      clearInterval(timerId);
      streamLatencyBadge.textContent = `${((performance.now() - startTime) / 1000).toFixed(2)}s`;
      streamLiveDot.classList.remove('streaming');
      spinner.classList.add('hidden');
      streamSubmitBtn.disabled = false;
    }
  });

  // 8. User Manual Jump Buttons
  document.querySelectorAll('.manual-jump-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'quick-ingest') {
        switchView('document-ingest');
        populateSampleGuide();
      } else if (action === 'quick-chat') {
        switchView('rag-chat');
        ragInput?.focus();
      } else if (action === 'quick-search') {
        switchView('semantic-search');
        document.getElementById('search-query')?.focus();
      }
    });
  });

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
