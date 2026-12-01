// =========================================================
// SOCIAL MODULE: INSTAGRAM PROFILE, POSTS, FRIENDS & CHAT
// =========================================================

let activeChatThreadId = 'th-PP-1002';
let activeProfileTab = 'posts';
let viewingPlayerId = null;

function safePostImageSrc(image) {
  const prefix = 'data:image/svg+xml;charset=utf-8,';
  return typeof image === 'string' && image.length <= 512 * 1024 && image.startsWith(prefix)
    ? image
    : 'assets/img/logo.svg';
}

// --- INSTAGRAM-STYLE PROFILE VIEW ---
function renderInstagramProfile(targetPlayerId) {
  const p = data.players.find(x => x.id === targetPlayerId) || data.players[0];
  viewingPlayerId = p.id;
  const isMe = currentUser.playerId === p.id || currentUser.role === 'Administrador';
  const playerPosts = data.posts.filter(x => x.playerId === p.id);
  const playerMatches = data.matches.filter(m => m.status === 'Finalizado' && (m.player1 === p.id || m.player2 === p.id));
  const wins = playerMatches.filter(m => m.winner === p.id).length;

  return `
  <div class="ig-profile-wrap animate-in">
    <div class="ig-profile-header">
      <div class="ig-banner">
        <span class="ig-banner-badge">CLUB OFICIAL · ${esc(data.settings.clubName)}</span>
      </div>
      <div class="ig-profile-info">
        <div class="ig-top-row">
          <div class="ig-avatar-ring club-ring">
            <div class="ig-avatar">${esc(p.avatar)}</div>
            <span class="ig-avatar-badge" title="Jugador Verificado">✓</span>
          </div>
          <div class="ig-actions-row">
            ${isMe ? `
              <button class="btn sm primary" data-action="new-post">${icon('plus')} Nueva publicación</button>
              <button class="btn sm" data-action="edit-ig-profile">${icon('edit')} Editar perfil</button>
            ` : `
              <button class="btn sm primary" data-action="open-chat" data-id="${p.id}">${icon('match')} Mensaje</button>
              <button class="btn sm ghost" data-action="challenge-player" data-id="${p.id}">Desafiar ⚔️</button>
            `}
          </div>
        </div>

        <div class="ig-name-row">
          <h2>${esc(p.name)} <span class="pill" style="font-size:10px">${esc(p.level)}</span></h2>
          <span class="ig-handle">${esc(p.handle || '@' + p.name.replace(/\s+/g, '').toLowerCase())}</span>
        </div>

        <div class="ig-stats-bar">
          <div class="ig-stat-item"><strong>${playerPosts.length}</strong> publicaciones</div>
          <div class="ig-stat-item"><strong>${p.followers || 420}</strong> seguidores</div>
          <div class="ig-stat-item"><strong>${p.following || 180}</strong> siguiendo</div>
          <div class="ig-stat-item"><strong>${p.points}</strong> pts ranking</div>
          <div class="ig-stat-item"><strong style="color:var(--lime)">${wins}</strong> victorias oficiales</div>
        </div>

        <div class="ig-bio">${esc(p.bio || 'Jugador federado en Club Center.')}</div>

        <div class="ig-bio-tags">
          <span class="ig-tag">🏓 ${esc(p.level)}</span>
          <span class="ig-tag">⭐ Miembro desde ${formatDate(p.joined)}</span>
          <span class="ig-tag">📍 Bogotá, CO</span>
        </div>
      </div>

      <!-- Instagram Highlights Carousel -->
      <div class="ig-highlights">
        <div class="ig-highlight-item" data-action="view-highlight" data-label="Torneos">
          <div class="ig-highlight-circle"><div class="ig-highlight-inner">🏆</div></div>
          <span class="ig-highlight-label">Torneos</span>
        </div>
        <div class="ig-highlight-item" data-action="view-highlight" data-label="Entrenos">
          <div class="ig-highlight-circle"><div class="ig-highlight-inner">⚡</div></div>
          <span class="ig-highlight-label">Entrenos</span>
        </div>
        <div class="ig-highlight-item" data-action="view-highlight" data-label="Raqueta">
          <div class="ig-highlight-circle"><div class="ig-highlight-inner">🏓</div></div>
          <span class="ig-highlight-label">Mi Paleta</span>
        </div>
        <div class="ig-highlight-item" data-action="view-highlight" data-label="Medallas">
          <div class="ig-highlight-circle"><div class="ig-highlight-inner">🥇</div></div>
          <span class="ig-highlight-label">Medallas</span>
        </div>
        <div class="ig-highlight-item" data-action="view-highlight" data-label="Club">
          <div class="ig-highlight-circle"><div class="ig-highlight-inner">🏟️</div></div>
          <span class="ig-highlight-label">Club OS</span>
        </div>
      </div>
    </div>

    <!-- Navigation Tabs -->
    <div class="ig-tabs">
      <button class="ig-tab ${activeProfileTab === 'posts' ? 'active' : ''}" data-ig-tab="posts">
        ${icon('dashboard')} Publicaciones (${playerPosts.length})
      </button>
      <button class="ig-tab ${activeProfileTab === 'gear' ? 'active' : ''}" data-ig-tab="gear">
        ${icon('match')} Equipo & Raqueta
      </button>
      <button class="ig-tab ${activeProfileTab === 'matches' ? 'active' : ''}" data-ig-tab="matches">
        ${icon('trophy')} Historial de Partidos
      </button>
    </div>

    <!-- Tab Content -->
    <div id="igTabContent">
      ${renderProfileTabContent(activeProfileTab, p, playerPosts, playerMatches)}
    </div>
  </div>`;
}

function renderProfileTabContent(tab, playerObj, posts, matches) {
  if (tab === 'posts') {
    if (!posts.length) {
      return emptyBlock('Sin publicaciones aún', 'Comparte fotos de tus entrenamientos o torneos en el club.', 'users');
    }
    return `
    <div class="ig-feed-grid">
      ${posts.map(post => `
        <article class="ig-post-card" data-action="view-post" data-id="${esc(post.id)}">
        <img src="${esc(safePostImageSrc(post.image))}" alt="Post" class="ig-post-img" loading="lazy">
          <span class="ig-post-badge">${formatDate(post.date)}</span>
          <div class="ig-post-overlay">
          <span>❤️ ${esc(post.likes)}</span>
            <span>💬 ${(post.comments || []).length}</span>
          </div>
        </article>
      `).join('')}
    </div>`;
  }

  if (tab === 'gear') {
    return `
    <div class="grid" style="grid-template-columns:1fr 1fr;gap:16px">
      <div class="panel">
        <div class="panel-head">
          <div><h2>Descripción de Paleta y Gomas</h2><p>Equipo oficial homologado</p></div>
          <span class="role-tag">EQUIPO DE JUEGO</span>
        </div>
        <p style="font-size:13px;line-height:1.6;color:#d1dee2;white-space:pre-wrap">
          ${esc(playerObj.gearDescription || 'El jugador aún no ha registrado la descripción técnica de su paleta.')}
        </p>
      </div>
      <div class="panel">
        <div class="panel-head"><div><h2>Especificaciones técnicas</h2><p>Estilo y balance</p></div></div>
        <div style="display:grid;gap:12px;font-size:12px">
          <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)">
            <span class="subtle">Estilo de juego:</span><strong>${playerObj.level === 'Élite' || playerObj.level === 'Avanzado' ? 'Ofensivo rápido (OFF+)' : 'All-round equilibrado'}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)">
            <span class="subtle">Caucho Derecho:</span><strong>Tensor 2.1mm Alta adherencia</strong>
          </div>
          <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)">
            <span class="subtle">Caucho Revés:</span><strong>Control & Spin Esponja Media</strong>
          </div>
          <div style="display:flex;justify-content:space-between;padding:8px 0">
            <span class="subtle">Peso aproximado:</span><strong>184 gramos</strong>
          </div>
        </div>
      </div>
    </div>`;
  }

  if (tab === 'matches') {
    return `
    <div class="panel">
      <div class="panel-head">
        <div><h2>Historial oficial de encuentros</h2><p>Partidos disputados en el club</p></div>
      </div>
      <div class="match-list">
        ${matches.reverse().map(m => matchRow(m, true)).join('') || emptyBlock('Sin partidos disputados', 'Tus resultados oficiales aparecerán aquí.', 'match')}
      </div>
    </div>`;
  }
}

// Modal for Post Detail (Photo + Comments like Instagram)
function viewPostModal(postId) {
  const post = data.posts.find(x => x.id === postId);
  if (!post) return;
  const author = player(post.playerId);

  const commentsHtml = (post.comments || []).map(c => {
    const commenter = player(c.playerId);
    return `
    <div class="ig-comment-item">
      <span class="avatar" style="width:28px;height:28px;font-size:10px">${esc(commenter.avatar)}</span>
      <div>
        <strong>${esc(commenter.name)}</strong> <small class="subtle">· ${esc(c.time || 'Reciente')}</small>
        <p>${esc(c.text)}</p>
      </div>
    </div>`;
  }).join('');

  openModal('Publicación del Club', `${author.name} · ${formatDate(post.date)}`, `
    <div class="ig-modal-detail">
      <div class="ig-modal-photo-wrap">
        <img src="${esc(safePostImageSrc(post.image))}" class="ig-modal-photo" alt="Foto">
      </div>
      <div class="ig-modal-comments-wrap">
        <div class="ig-modal-author">
          <span class="avatar">${esc(author.avatar)}</span>
          <div>
            <strong style="font-size:12px;display:block">${esc(author.name)}</strong>
            <small class="subtle">${esc(author.handle || '@' + author.name.replace(/\s+/g, '').toLowerCase())}</small>
          </div>
        </div>
        <div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.06);font-size:12px;color:#cbd5d8;line-height:1.5">
          ${esc(post.caption)}
        </div>
        <div class="ig-comments-list" id="postCommentsList">
          ${commentsHtml || '<div class="subtle" style="font-size:11px;text-align:center;padding:20px">Sé el primero en comentar...</div>'}
        </div>
        <div class="ig-modal-actions">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <button class="btn sm ghost" id="likePostBtn" style="gap:6px">❤️ <span id="likeCount">${post.likes}</span> Me gusta</button>
            <span class="subtle" style="font-size:11px">${formatDate(post.date)}</span>
          </div>
          <form id="commentForm" class="ig-modal-input-row">
            <input name="commentText" placeholder="Añade un comentario..." required autocomplete="off">
            <button class="btn sm primary">Publicar</button>
          </form>
        </div>
      </div>
    </div>
  `, `<button class="btn" data-cancel>Cerrar</button>`, null, true);

  $('#likePostBtn').onclick = () => {
    post.likes++;
    $('#likeCount').textContent = post.likes;
    sound.point();
    save();
  };

  $('#commentForm').onsubmit = (e) => {
    e.preventDefault();
    const input = e.target.querySelector('input');
    const text = input.value.trim();
    if (!text) return;
    if (!post.comments) post.comments = [];
    post.comments.push({
      id: `c-${Date.now()}`,
      playerId: currentUser.playerId || 'PP-1001',
      text,
      time: 'Justo ahora'
    });
    save();
    sound.point();
    input.value = '';
    viewPostModal(postId);
  };

  $('#modalFoot [data-cancel]').onclick = closeModal;
}

// Modal to create a new post
function newPostModal() {
  const templates = [
    { emoji: '🏆', title: 'Gran Victoria en Torneo', c1: '#1b3a4b', c2: '#0f2027' },
    { emoji: '🏓', title: 'Sesión de Entrenamiento', c1: '#263a18', c2: '#121f0b' },
    { emoji: '⚡', title: 'Nueva Raqueta & Gomas', c1: '#3a2018', c2: '#1c0f0b' },
    { emoji: '🥇', title: 'Líder del Ranking', c1: '#362f14', c2: '#1a1608' }
  ];

  let selectedTemplate = templates[0];

  openModal('Crear nueva publicación', 'Comparte tus logros y momentos con la comunidad del club.', `
    <form id="newPostForm" class="form-grid">
      <div class="form-field full">
        <label>Elige la tarjeta / ilustración de tu publicación</label>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:4px">
          ${templates.map((tpl, idx) => `
            <button type="button" class="action-btn" data-tpl="${idx}" style="height:60px;width:100%;font-size:24px;border-radius:10px;background:linear-gradient(135deg,${tpl.c1},${tpl.c2});border:2px solid ${idx === 0 ? 'var(--lime)' : 'transparent'}">
              ${tpl.emoji}
            </button>
          `).join('')}
        </div>
      </div>
      <div class="form-field full">
        <label>Pie de foto / Descripción</label>
        <textarea name="caption" required placeholder="Describe tu partido, sensaciones de juego o comparte una victoria..." maxlength="400"></textarea>
      </div>
    </form>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>Publicar ahora</button>`);

  $$('[data-tpl]').forEach(btn => {
    btn.onclick = () => {
      $$('[data-tpl]').forEach(b => b.style.borderColor = 'transparent');
      btn.style.borderColor = 'var(--lime)';
      selectedTemplate = templates[Number(btn.dataset.tpl)];
    };
  });

  modalSubmit = () => {
    const f = $('#newPostForm');
    if (!f.reportValidity()) return;
    const caption = f.querySelector('textarea').value.trim();
    const newPost = {
      id: `post-${Date.now()}`,
      playerId: currentUser.playerId || 'PP-1001',
      image: createSvgPost(selectedTemplate.c1, selectedTemplate.c2, selectedTemplate.emoji, selectedTemplate.title),
      caption,
      likes: 1,
      date: iso(today),
      comments: []
    };
    data.posts.unshift(newPost);
    save();
    sound.win();
    closeModal();
    renderPage();
    toast('¡Publicación creada exitosamente!');
  };

  $('#modalFoot [data-cancel]').onclick = closeModal;
}

// Modal to edit player profile
function editProfileModal() {
  const p = data.players.find(x => x.id === (currentUser.playerId || 'PP-1001'));
  if (!p) return;

  openModal('Editar perfil estilo Instagram', 'Actualiza tu biografía, nombre de usuario y datos visibles.', `
    <form id="editProfileForm" class="form-grid">
      ${formField('Nombre completo', 'name', p.name)}
      ${formField('Nombre de usuario (Handle)', 'handle', p.handle || '@' + p.name.replace(/\s+/g, '').toLowerCase())}
      <div class="form-field full">
        <label>Biografía personal</label>
        <textarea name="bio" maxlength="200" placeholder="Escribe sobre tu estilo, logros o metas en el club...">${esc(p.bio || '')}</textarea>
        <small class="subtle">Máximo 200 caracteres.</small>
      </div>
    </form>
  `, `<button class="btn" data-cancel>Cancelar</button><button class="btn primary" data-submit>Guardar cambios</button>`);

  modalSubmit = () => {
    const f = $('#editProfileForm');
    if (!f.reportValidity()) return;
    const values = Object.fromEntries(new FormData(f));
    p.name = values.name.trim();
    p.handle = values.handle.trim().startsWith('@') ? values.handle.trim() : '@' + values.handle.trim();
    p.bio = values.bio.trim();
    save();
    sound.point();
    closeModal();
    renderPage();
    toast('Perfil de Instagram actualizado');
  };

  $('#modalFoot [data-cancel]').onclick = closeModal;
}

// --- AMIGOS (FRIENDS) VIEW ---
function friendsPage() {
  const myId = currentUser.playerId || 'PP-1001';
  const friendsList = data.players.filter(p => p.id !== myId);

  return `
  ${pageHead('Comunidad Deportiva', 'Amigos del Club', 'Conéctate con otros jugadores, organiza retos amistosos y sigue su progreso.', btn('Buscar compañeros', 'find-friends', 'users'))}
  
  <div class="friends-container animate-in">
    <div class="friends-grid">
      ${friendsList.map((f, i) => {
        const isOnline = i % 3 !== 2;
        const matchesWithMe = data.matches.filter(m => m.status === 'Finalizado' && ((m.player1 === myId && m.player2 === f.id) || (m.player2 === myId && m.player1 === f.id)));
        return `
        <article class="friend-card">
          <div class="friend-card-top">
            <div class="friend-avatar-wrap">
              <span class="avatar" style="width:44px;height:44px;font-size:14px">${esc(f.avatar)}</span>
              <span class="friend-online-dot ${isOnline ? '' : 'offline'}" title="${isOnline ? 'En línea' : 'Desconectado'}"></span>
            </div>
            <div class="friend-info">
              <strong>${esc(f.name)}</strong>
              <small>${esc(f.handle || '@' + f.name.replace(/\s+/g, '').toLowerCase())} · ${f.level}</small>
            </div>
            <span class="pill" style="margin-left:auto">${f.points} pts</span>
          </div>

          <div class="friend-card-meta">
            <span>Encuentros mutuos: <strong>${matchesWithMe.length}</strong></span>
            <span>Estado: <strong style="color:${isOnline ? 'var(--lime)' : '#81929c'}">${isOnline ? 'En cancha' : 'Ausente'}</strong></span>
          </div>

          <div class="friend-card-actions">
            <button class="btn sm primary" data-action="open-chat" data-id="${f.id}">
              ${icon('match')} Chatear
            </button>
            <button class="btn sm" data-action="view-ig-profile" data-id="${f.id}">
              ${icon('eye')} Perfil
            </button>
            <button class="btn sm ghost" data-action="challenge-player" data-id="${f.id}" title="Desafiar a partido">
              ⚔️ Retar
            </button>
          </div>
        </article>`;
      }).join('')}
    </div>
  </div>`;
}

// --- CHAT / MENSAJERÍA VIEW ---
function chatPage() {
  const myId = currentUser.playerId || 'PP-1001';
  let activeThread = data.chats.find(c => c.threadId === activeChatThreadId);
  if (!activeThread) {
    activeThread = data.chats[0];
    if (activeThread) activeChatThreadId = activeThread.threadId;
  }

  const otherPlayerId = activeThread ? (activeThread.playerA === myId ? activeThread.playerB : activeThread.playerA) : 'PP-1002';
  const partner = player(otherPlayerId);

  return `
  ${pageHead('Mensajería Oficial', 'Chat entre Jugadores', 'Coordina entrenamientos, sets amistosos y comenta torneos en tiempo real.', '')}
  
  <div class="chat-layout animate-in">
    <!-- Sidebar: Threads List -->
    <aside class="chat-sidebar">
      <div class="chat-sidebar-head">
        <h2>Conversaciones</h2>
        <input class="field-control" id="chatSearch" placeholder="Buscar amigo o chat..." style="width:100%">
      </div>
      <div class="chat-thread-list" id="chatThreadsContainer">
        ${data.chats.map(thread => {
          const pId = thread.playerA === myId ? thread.playerB : thread.playerA;
          const user = player(pId);
          const lastMsg = thread.messages[thread.messages.length - 1];
          const isActive = thread.threadId === activeChatThreadId;
          return `
          <button class="chat-thread-item ${isActive ? 'active' : ''}" data-thread-id="${esc(thread.threadId)}">
            <span class="avatar">${esc(user.avatar)}</span>
            <div class="chat-thread-meta">
              <div class="chat-thread-name">
                <span>${esc(user.name)}</span>
                <span class="chat-thread-time">${esc(lastMsg?.time || '')}</span>
              </div>
              <div class="chat-thread-msg">${esc(lastMsg?.text || 'Nueva conversación')}</div>
            </div>
          </button>`;
        }).join('')}
      </div>
    </aside>

    <!-- Main Active Chat Area -->
    <main class="chat-main">
      <div class="chat-main-head">
        <div style="display:flex;align-items:center;gap:11px">
          <span class="avatar">${esc(partner.avatar)}</span>
          <div>
            <strong style="font-size:13px;display:block;color:#fff">${esc(partner.name)}</strong>
            <small style="color:var(--lime);font-size:10px">● En línea en el club</small>
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn sm" data-action="view-ig-profile" data-id="${partner.id}">Ver Perfil</button>
          <button class="btn sm primary" data-action="challenge-player" data-id="${partner.id}">Desafiar ⚔️</button>
        </div>
      </div>

      <!-- Messages Stream -->
      <div class="chat-messages" id="chatMessagesStream">
        ${(activeThread?.messages || []).map(m => {
          const isMine = m.from === myId;
          return `
          <div class="chat-msg ${isMine ? 'mine' : 'theirs'}">
            <div class="chat-bubble">${esc(m.text)}</div>
            <div class="chat-msg-time">${esc(m.time)} ${isMine ? '✓✓' : ''}</div>
          </div>`;
        }).join('')}
      </div>

      <!-- Send Bar -->
      <form class="chat-input-bar" id="chatSendForm">
        <input id="chatTextInput" name="message" placeholder="Escribe un mensaje a ${esc(partner.name.split(' ')[0])}..." autocomplete="off" required>
        <button class="btn primary sm" type="submit">${icon('plus')} Enviar</button>
      </form>
    </main>
  </div>`;
}

// Hook chat events and simulated responses
function wireChatEvents() {
  $$('.chat-thread-item').forEach(b => {
    b.onclick = () => {
      activeChatThreadId = b.dataset.threadId;
      sound.hit();
      renderPage();
    };
  });

  const chatStream = $('#chatMessagesStream');
  if (chatStream) {
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  const sendForm = $('#chatSendForm');
  if (sendForm) {
    sendForm.onsubmit = (e) => {
      e.preventDefault();
      const input = $('#chatTextInput');
      const text = input.value.trim();
      if (!text) return;

      const myId = currentUser.playerId || 'PP-1001';
      let thread = data.chats.find(c => c.threadId === activeChatThreadId);
      if (!thread) return;

      const otherPlayerId = thread.playerA === myId ? thread.playerB : thread.playerA;

      const nowTime = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
      thread.messages.push({
        id: `m-${Date.now()}`,
        from: myId,
        text,
        time: nowTime,
        date: iso(today)
      });

      save();
      sound.point();
      input.value = '';
      renderPage();

      // Simulated realistic reply after 1.2s
      setTimeout(() => {
        const smartReplies = [
          '¡Dale, me parece perfecto! Nos encontramos en las mesas.',
          '¡Uff, totalmente de acuerdo! Ese saque estuvo buenísimo.',
          '¡Listo! Llevo las raquetas para calentar 15 minutos antes.',
          '¡Partidazo! A seguir entrenando para el torneo de la próxima semana.',
          'Excelente, cuenta con eso. Nos vemos en el club.'
        ];
        const randomReply = smartReplies[Math.floor(Math.random() * smartReplies.length)];

        thread.messages.push({
          id: `m-${Date.now() + 1}`,
          from: otherPlayerId,
          text: randomReply,
          time: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
          date: iso(today)
        });

        save();
        sound.msg();
        if (page === 'chat') {
          renderPage();
        } else {
          toast(`Nuevo mensaje de ${player(otherPlayerId).name}`);
        }
      }, 1200);
    };
  }
}
