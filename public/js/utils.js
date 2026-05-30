const API = '/api';

// ===== AUTH =====
const getToken = () => localStorage.getItem('token');
const getUser  = () => JSON.parse(localStorage.getItem('user') || 'null');

function saveAuth(data) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify({
    _id: data._id, name: data.name, username: data.username,
    email: data.email, avatar: data.avatar, bio: data.bio,
  }));
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/auth.html';
}

// ===== API FETCH =====
async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API + endpoint, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ===== AVATAR =====
function avatarImg(user, size = 40, cls = '') {
  if (user?.avatar) {
    return `<img src="${user.avatar}" class="${cls}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover" onerror="this.replaceWith(avatarFallback('${user.name}',${size},'${cls}'))"/>`;
  }
  return avatarFallbackHTML(user?.name || '?', size, cls);
}

function avatarFallbackHTML(name, size, cls = '') {
  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  return `<div class="avatar-placeholder ${cls}" style="width:${size}px;height:${size}px;font-size:${size * 0.35}px">${initials}</div>`;
}

// ===== TIME =====
function timeAgo(date) {
  const diff = (Date.now() - new Date(date)) / 1000;
  if (diff < 60)   return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return new Date(date).toLocaleDateString('en-IN', { day:'numeric', month:'short' });
}

// ===== TOAST =====
function showToast(msg, type = '') {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = `toast ${type}`;
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ===== HASHTAGS =====
function linkHashtags(text) {
  return text.replace(/#(\w+)/g, '<span class="hashtag" onclick="filterTag(\'$1\')">#$1</span>');
}

// ===== POST HTML =====
function renderPostCard(post, currentUserId) {
  const liked = post.likes?.includes(currentUserId);
  const isOwn = post.author?._id === currentUserId || post.author === currentUserId;

  return `
  <div class="post-card" id="post-${post._id}">
    <div class="post-header">
      ${avatarImg(post.author, 42, 'post-avatar')}
      <div class="post-author-info">
        <div class="post-author-name" onclick="goProfile('${post.author?.username}')">${post.author?.name || 'User'}</div>
        <div class="post-meta">@${post.author?.username || ''} · ${timeAgo(post.createdAt)}</div>
      </div>
      ${isOwn ? `<button class="post-menu" onclick="deletePost('${post._id}')">🗑</button>` : ''}
    </div>

    <div class="post-content">${linkHashtags(escapeHtml(post.content))}</div>
    ${post.image ? `<img class="post-image" src="${post.image}" alt="post image" loading="lazy"/>` : ''}

    ${post.tags?.length ? `<div style="padding:0 1rem 0.6rem;display:flex;gap:0.4rem;flex-wrap:wrap">
      ${post.tags.map(t => `<span style="font-size:0.78rem;color:var(--primary);cursor:pointer" onclick="filterTag('${t}')">#${t}</span>`).join('')}
    </div>` : ''}

    <div class="post-actions">
      <button class="action-btn ${liked ? 'liked' : ''}" onclick="toggleLike('${post._id}', this)">
        <span class="action-icon">${liked ? '❤️' : '🤍'}</span>
        <span class="like-count">${post.likes?.length || 0}</span>
      </button>
      <button class="action-btn" onclick="toggleComments('${post._id}', this)">
        <span class="action-icon">💬</span>
        <span>${post.commentCount || 0}</span>
      </button>
    </div>

    <div class="comments-section" id="comments-${post._id}" style="display:none">
      <div class="comment-input-row">
        ${avatarImg(getUser(), 30, 'comment-avatar')}
        <input type="text" placeholder="Add a comment…" id="comment-input-${post._id}"
               onkeydown="if(event.key==='Enter') submitComment('${post._id}')"/>
      </div>
      <div id="comment-list-${post._id}"></div>
    </div>
  </div>`;
}

function escapeHtml(text) {
  return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ===== LIKE POST =====
async function toggleLike(postId, btn) {
  try {
    const { liked, likeCount } = await apiFetch(`/posts/${postId}/like`, { method: 'POST' });
    btn.className = `action-btn ${liked ? 'liked' : ''}`;
    btn.innerHTML = `<span class="action-icon">${liked ? '❤️' : '🤍'}</span><span class="like-count">${likeCount}</span>`;
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== COMMENTS =====
async function toggleComments(postId, btn) {
  const section = document.getElementById(`comments-${postId}`);
  const isHidden = section.style.display === 'none';
  section.style.display = isHidden ? 'block' : 'none';
  if (isHidden) await loadComments(postId);
}

async function loadComments(postId) {
  const list = document.getElementById(`comment-list-${postId}`);
  try {
    const comments = await apiFetch(`/comments/${postId}`);
    list.innerHTML = comments.length
      ? comments.map(c => commentHTML(c)).join('')
      : `<p style="font-size:0.82rem;color:var(--text-muted);padding:0.3rem 0">No comments yet. Be first!</p>`;
  } catch { list.innerHTML = '<p style="color:red;font-size:0.82rem">Failed to load comments</p>'; }
}

function commentHTML(c) {
  const me = getUser();
  return `
  <div class="comment-item" id="comment-${c._id}">
    ${avatarImg(c.author, 30, 'comment-avatar')}
    <div class="comment-bubble">
      <div class="comment-name">${c.author?.name}</div>
      <div class="comment-text">${escapeHtml(c.content)}</div>
      <div class="comment-actions">
        <span style="font-size:0.73rem;color:var(--text-muted)">${timeAgo(c.createdAt)}</span>
        ${c.author?._id === me?._id ? `<button class="comment-action" onclick="deleteComment('${c._id}','${c.post || ''}')">Delete</button>` : ''}
      </div>
    </div>
  </div>`;
}

async function submitComment(postId) {
  const input = document.getElementById(`comment-input-${postId}`);
  const content = input.value.trim();
  if (!content) return;
  try {
    const comment = await apiFetch(`/comments/${postId}`, { method: 'POST', body: JSON.stringify({ content }) });
    input.value = '';
    const list = document.getElementById(`comment-list-${postId}`);
    list.insertAdjacentHTML('afterbegin', commentHTML(comment));
    // Update comment count badge
    const btn = document.querySelector(`#post-${postId} .action-btn:nth-child(2) span:last-child`);
    if (btn) btn.textContent = parseInt(btn.textContent || 0) + 1;
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteComment(commentId, postId) {
  try {
    await apiFetch(`/comments/${commentId}`, { method: 'DELETE' });
    document.getElementById(`comment-${commentId}`)?.remove();
  } catch (err) { showToast(err.message, 'error'); }
}

// ===== DELETE POST =====
async function deletePost(postId) {
  if (!confirm('Delete this post?')) return;
  try {
    await apiFetch(`/posts/${postId}`, { method: 'DELETE' });
    document.getElementById(`post-${postId}`)?.remove();
    showToast('Post deleted', '');
  } catch (err) { showToast(err.message, 'error'); }
}

function goProfile(username) {
  window.location.href = `/profile.html?u=${username}`;
}
