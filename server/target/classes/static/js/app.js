const STATUS = {
  PENDING: { label: '待受理', cls: 'pending' },
  ASSIGNED: { label: '待接单', cls: 'assigned' },
  PROCESSING: { label: '处理中', cls: 'processing' },
  PENDING_VERIFY: { label: '待验收', cls: 'verify' },
  COMPLETED: { label: '已完成', cls: 'completed' },
  CLOSED: { label: '已关闭', cls: 'closed' }
};
const PRIORITY = { URGENT: '紧急', HIGH: '高', NORMAL: '普通', LOW: '低' };
const ROLE = { ADMIN: '管理员', DISPATCHER: '调度员', WORKER: '维修人员', REPORTER: '报修人' };

const S = {
  token: localStorage.getItem('wo_token') || '',
  user: JSON.parse(localStorage.getItem('wo_user') || 'null'),
  meta: null,
  tickets: [],
  workers: [],
  filter: 'ALL',
  scope: '',
  keyword: '',
  priority: '',
  current: null,
  dashboard: null
};

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function toast(msg, error = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show' + (error ? ' error' : '');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.className = 'toast', 2400);
}
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (S.token) headers.Authorization = 'Bearer ' + S.token;
  const res = await fetch('/api' + path, {
    method: options.method || 'GET',
    headers,
    body: options.body == null ? undefined : JSON.stringify(options.body)
  });
  if (res.status === 401) {
    logout(false);
    throw new Error('登录已失效');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || '请求失败');
  return data;
}

function fmtTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '—';
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function fmtFull(v) {
  if (!v) return '—';
  const d = new Date(v);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function isOverdue(t) {
  return t.dueAt && !['COMPLETED', 'CLOSED', 'CANCELLED'].includes(t.status) && new Date(t.dueAt).getTime() < Date.now();
}
function slaText(t) {
  if (['COMPLETED', 'CLOSED'].includes(t.status)) return '已闭环';
  if (!t.dueAt) return '—';
  if (isOverdue(t)) {
    const h = Math.max(1, Math.round((Date.now() - new Date(t.dueAt).getTime()) / 3600000));
    return `超时 ${h}h`;
  }
  const h = Math.max(1, Math.round((new Date(t.dueAt).getTime() - Date.now()) / 3600000));
  return `剩余 ${h}h`;
}

function statusBadge(st) {
  const x = STATUS[st] || { label: st, cls: 'closed' };
  return `<span class="badge ${x.cls}">${x.label}</span>`;
}
function prioritySpan(p) {
  return `<span class="priority ${p}">${PRIORITY[p] || p}</span>`;
}

/* ---------------- login ---------------- */
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('#loginError').textContent = '';
  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: { username: $('#username').value.trim(), password: $('#password').value }
    });
    S.token = data.token;
    S.user = data.user;
    localStorage.setItem('wo_token', S.token);
    localStorage.setItem('wo_user', JSON.stringify(S.user));
    await enterApp();
  } catch (err) {
    $('#loginError').textContent = err.message;
  }
});
$$('.demo-accounts button').forEach(btn => btn.addEventListener('click', () => {
  $('#username').value = btn.dataset.user;
  $('#password').value = '123456';
}));

function logout(callApi = true) {
  if (callApi && S.token) api('/auth/logout', { method: 'POST' }).catch(() => {});
  S.token = '';
  S.user = null;
  localStorage.removeItem('wo_token');
  localStorage.removeItem('wo_user');
  $('#app').classList.add('hidden');
  $('#login').classList.remove('hidden');
  $('#drawer').classList.remove('open');
  $('#drawerMask').classList.add('hidden');
}
$('#logoutBtn').addEventListener('click', () => logout());

async function enterApp() {
  $('#login').classList.add('hidden');
  $('#app').classList.remove('hidden');
  renderUser();
  try {
    S.meta = await api('/meta');
    S.workers = await api('/workers');
    fillMetaSelects();
    await Promise.all([loadDashboard(), loadTickets()]);
    setView('dashboard');
  } catch (e) {
    toast(e.message, true);
  }
}

function renderUser() {
  const u = S.user;
  const initial = (u.name || '管').slice(0, 1);
  $('#sideAvatar').textContent = initial;
  $('#sideAvatar').style.background = u.color || '';
  $('#topAvatar').textContent = initial;
  $('#topAvatar').style.background = u.color || '';
  $('#sideName').textContent = u.name;
  $('#sideRole').textContent = (ROLE[u.role] || u.role) + ' · ' + (u.department || '');
  $('#topName').textContent = u.name;
  $('#helloName').textContent = u.name;
  $('#todayText').textContent = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' });
}

/* ---------------- navigation ---------------- */
$$('.nav-item').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
$$('[data-jump]').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.jump)));

function setView(name) {
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  const titles = { dashboard: ['工作台', '工作台'], tickets: ['工单中心', '工单中心'], analytics: ['数据中心', '数据中心'] };
  $('#pageTitle').textContent = titles[name][0];
  $('#crumb').textContent = titles[name][1];
  if (name === 'dashboard') loadDashboard();
  if (name === 'tickets') loadTickets();
  if (name === 'analytics') loadAnalytics();
}

/* ---------------- dashboard ---------------- */
async function loadDashboard() {
  try {
    const d = await api('/dashboard');
    S.dashboard = d;
    $('#heroPending').textContent = d.pending + d.assigned;
    $('#heroOverdue').textContent = d.overdue;
    $('#heroRate').textContent = d.completionRate + '%';
    const cards = [
      { label: '工单总量', value: d.total, note: `今日新增 ${d.todayNew}`, icon: '▤', tint: '#eff6ff', accent: '#2563eb' },
      { label: '待处理', value: d.pending + d.assigned, note: `待受理 ${d.pending} · 待接单 ${d.assigned}`, icon: '◷', tint: '#fffbeb', accent: '#d97706' },
      { label: '处理中', value: d.processing, note: `待验收 ${d.pendingVerify}`, icon: '⚙', tint: '#ecfeff', accent: '#0891b2' },
      { label: '超时工单', value: d.overdue, note: 'SLA 已超时', icon: '!', tint: '#fff1f2', accent: '#dc2626' }
    ];
    $('#kpiGrid').innerHTML = cards.map(c => `
      <div class="kpi" style="--tint:${c.tint};--accent:${c.accent}">
        <div class="kpi-label"><span>${c.label}</span><span class="kpi-icon">${c.icon}</span></div>
        <div class="kpi-value">${c.value}</div>
        <div class="kpi-note">${c.note}</div>
      </div>`).join('');
    $('#donutTotal').textContent = d.total;
    $('#statusDonut').style.background = donutGradient(d.statuses);
    $('#statusLegend').innerHTML = d.statuses.map(x => `
      <div class="legend-row"><i style="background:${x.color}"></i>${x.name}<b>${x.value}</b></div>`).join('');
    $('#recentTable').innerHTML = recentTable(d.recent);
    $('#categoryBars').innerHTML = categoryBars(d.categories);
    requestAnimationFrame(() => drawTrend($('#trendChart'), d.trend));
    bindTableRows();
  } catch (e) {
    toast(e.message, true);
  }
}

function donutGradient(items) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  let at = 0;
  const parts = items.map(x => {
    const from = at / total * 100;
    at += x.value;
    const to = at / total * 100;
    return `${x.color} ${from}% ${to}%`;
  });
  return `conic-gradient(${parts.join(',')})`;
}
function recentTable(rows) {
  return `<div class="table-row head"><span>工单</span><span>状态</span><span>优先级</span><span>处理人</span></div>` +
    rows.map(t => `<div class="table-row" data-id="${t.id}">
      <div class="title-cell"><b>${esc(t.title)}</b><span class="mono">${esc(t.ticketNo)} · ${esc(t.location || '')}</span></div>
      <div>${statusBadge(t.status)}</div>
      <div>${prioritySpan(t.priority)}</div>
      <div>${esc(t.assigneeName || '待分配')}</div>
    </div>`).join('');
}
function categoryBars(items) {
  const max = Math.max(...items.map(x => x.value), 1);
  return items.map(x => `<div class="category-row">
    <div class="category-meta"><span>${esc(x.name)}</span><b>${x.value}</b></div>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(6, x.value / max * 100)}%"></div></div>
  </div>`).join('');
}
function bindTableRows() {
  $$('.table-row[data-id]').forEach(row => row.addEventListener('click', () => openTicket(row.dataset.id)));
}

/* ---------------- chart ---------------- */
function drawTrend(canvas, trend) {
  if (!canvas || !trend) return;
  const dpr = window.devicePixelRatio || 1;
  const box = canvas.getBoundingClientRect();
  if (!box.width) return;
  const W = box.width, H = box.height || 240;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);
  const pad = { l: 32, r: 12, t: 18, b: 30 };
  const max = Math.max(...trend.map(x => Math.max(x.created, x.completed)), 5);
  const cw = (W - pad.l - pad.r) / trend.length;
  ctx.strokeStyle = '#edf2f8';
  ctx.lineWidth = 1;
  ctx.font = '10px Microsoft YaHei';
  ctx.fillStyle = '#94a3b8';
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (H - pad.t - pad.b) * i / 4;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    ctx.fillText(String(Math.round(max - max * i / 4)), 4, y + 3);
  }
  trend.forEach((d, i) => {
    const x = pad.l + i * cw + cw * .23;
    const bh = (H - pad.t - pad.b) * d.created / max;
    const bh2 = (H - pad.t - pad.b) * d.completed / max;
    ctx.fillStyle = '#dbeafe';
    roundRect(ctx, x, H - pad.b - bh, cw * .22, bh, 3);
    ctx.fillStyle = '#2563eb';
    roundRect(ctx, x + cw * .27, H - pad.b - bh2, cw * .22, bh2, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(d.label, x - 4, H - 9);
  });
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.beginPath();
  trend.forEach((d, i) => {
    const x = pad.l + i * cw + cw * .62;
    const y = H - pad.b - (H - pad.t - pad.b) * d.completed / max;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.stroke();
  trend.forEach((d, i) => {
    const x = pad.l + i * cw + cw * .62;
    const y = H - pad.b - (H - pad.t - pad.b) * d.completed / max;
    ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#10b981'; ctx.lineWidth = 2; ctx.stroke();
  });
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, 0);
  ctx.arcTo(x, y + h, x, y, 0);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.fill();
}

/* ---------------- tickets ---------------- */
function statusTabs() {
  const items = [['ALL', '全部'], ['PENDING', '待受理'], ['ASSIGNED', '待接单'], ['PROCESSING', '处理中'], ['PENDING_VERIFY', '待验收'], ['COMPLETED', '已完成']];
  $('#statusTabs').innerHTML = items.map(([v, l]) => `<button class="tab ${S.filter === v ? 'active' : ''}" data-status="${v}">${l}</button>`).join('');
  $$('#statusTabs .tab').forEach(b => b.addEventListener('click', () => { S.filter = b.dataset.status; loadTickets(); }));
}
async function loadTickets() {
  statusTabs();
  try {
    if (!S.meta) S.meta = await api('/meta');
    const qs = new URLSearchParams();
    if (S.filter !== 'ALL') qs.set('status', S.filter);
    if (S.keyword) qs.set('keyword', S.keyword);
    if (S.scope) qs.set('scope', S.scope);
    let list = await api('/tickets?' + qs.toString());
    if (S.priority) list = list.filter(t => t.priority === S.priority);
    S.tickets = list;
    $('#ticketCount').textContent = `共 ${list.length} 条`;
    $('#ticketTable').innerHTML = list.length ? `
      <div class="table-row head"><span>工单</span><span>分类</span><span>优先级</span><span>状态</span><span>处理人</span><span>SLA</span></div>
      ${list.map(t => `<div class="table-row" data-id="${t.id}">
        <div class="title-cell"><b>${esc(t.title)}</b><span class="mono">${esc(t.ticketNo)} · ${esc(t.location || '')}</span></div>
        <div>${esc(t.category)}</div>
        <div>${prioritySpan(t.priority)}</div>
        <div>${statusBadge(t.status)}</div>
        <div>${esc(t.assigneeName || '待分配')}</div>
        <div class="sla ${isOverdue(t) ? 'overdue' : ''}">${slaText(t)}</div>
      </div>`).join('')}` : `<div class="empty">没有符合条件的工单</div>`;
    bindTableRows();
  } catch (e) {
    toast(e.message, true);
  }
}
$$('.tabs').forEach(() => {});
$('#priorityFilter').addEventListener('change', e => { S.priority = e.target.value; loadTickets(); });
$('#myScopeBtn').addEventListener('click', () => {
  S.scope = S.scope ? '' : 'mine';
  $('#myScopeBtn').textContent = S.scope ? '查看全部' : '只看我的';
  loadTickets();
});
let searchTimer;
$('#ticketSearch').addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { S.keyword = e.target.value.trim(); loadTickets(); }, 260);
});
$('#globalSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    S.keyword = e.target.value.trim();
    setView('tickets');
    $('#ticketSearch').value = S.keyword;
  }
});

/* ---------------- drawer ---------------- */
async function openTicket(id) {
  try {
    const data = await api('/tickets/' + id);
    S.current = data.ticket;
    renderDrawer(data);
    $('#drawerMask').classList.remove('hidden');
    $('#drawer').classList.add('open');
  } catch (e) { toast(e.message, true); }
}
function renderDrawer(data) {
  const t = data.ticket;
  $('#drawerNo').textContent = t.ticketNo + ' · ' + (t.source || '小程序');
  $('#drawerTitle').textContent = t.title;
  const actions = actionPanel(t);
  $('#drawerBody').innerHTML = `
    <div class="detail-grid">
      <div class="detail-item"><label>当前状态</label><div>${statusBadge(t.status)}</div></div>
      <div class="detail-item"><label>优先级</label><div>${prioritySpan(t.priority)}</div></div>
      <div class="detail-item"><label>业务分类</label><div>${esc(t.category)}</div></div>
      <div class="detail-item"><label>发生位置</label><div>${esc(t.location || '—')}</div></div>
      <div class="detail-item"><label>报修人</label><div>${esc(t.reporterName || '—')}</div></div>
      <div class="detail-item"><label>处理人</label><div>${esc(t.assigneeName || '待分配')}</div></div>
      <div class="detail-item"><label>提交时间</label><div>${fmtFull(t.createdAt)}</div></div>
      <div class="detail-item"><label>SLA 时限</label><div class="${isOverdue(t) ? 'sla overdue' : ''}">${fmtFull(t.dueAt)} ${isOverdue(t) ? '· 已超时' : ''}</div></div>
    </div>
    <div class="detail-section"><h4>问题描述</h4><div class="detail-desc">${esc(t.description)}${t.attachments ? `<br><span style="color:#94a3b8;font-size:10px">附件：${esc(t.attachments)}</span>` : ''}</div></div>
    ${actions}
    <div class="detail-section"><h4>处理时间线</h4><div class="timeline">${data.logs.map(logItem).join('')}</div></div>
    <div class="detail-section"><h4>补充备注</h4>
      <div class="action-row"><input id="commentInput" placeholder="输入沟通记录或备注"><button id="commentBtn" class="btn primary">发送</button></div>
    </div>`;
  bindDrawerActions(t);
}
function logItem(l) {
  const label = { CREATE: '提交工单', ASSIGN: '派单', ACCEPT: '接单', RESOLVE: '完成处理', VERIFY_PASS: '验收通过', VERIFY_REJECT: '验收驳回', CLOSE: '关闭工单', COMMENT: '备注' }[l.action] || l.action;
  return `<div class="tl-item"><div class="tl-dot"></div><div class="tl-content"><b>${label} · ${esc(l.operatorName || '系统')}</b><p>${esc(l.detail || '')}</p><span>${fmtFull(l.createdAt)}</span></div></div>`;
}
function actionPanel(t) {
  const role = S.user.role;
  const isAdmin = role === 'ADMIN' || role === 'DISPATCHER';
  const mine = t.assigneeId && t.assigneeId === S.user.id;
  if (['COMPLETED', 'CLOSED'].includes(t.status)) {
    return isAdmin && t.status === 'COMPLETED' ? `<div class="action-box"><h4>后续操作</h4><div class="action-row"><button class="btn ghost" data-act="close">关闭工单</button></div></div>` : '';
  }
  if (t.status === 'PENDING') {
    if (!isAdmin) return '';
    return `<div class="action-box"><h4>派单处理</h4><div class="action-row"><select id="assigneeSelect">${S.workers.map(w => `<option value="${w.id}">${esc(w.name)} · ${esc(w.department || '')}</option>`).join('')}</select><button class="btn primary" data-act="assign">确认派单</button></div></div>`;
  }
  if (t.status === 'ASSIGNED') {
    return `<div class="action-box"><h4>接单处理</h4><div class="action-row">${isAdmin || mine ? `<button class="btn primary" data-act="accept">接单并开始</button>` : '<span class="sla">等待处理人接单</span>'}<button class="btn ghost" data-act="assign">转派</button></div></div>`;
  }
  if (t.status === 'PROCESSING') {
    return `<div class="action-box"><h4>提交处理结果</h4><textarea id="resolveRemark" rows="2" style="width:100%;border:1px solid #dce5f1;border-radius:8px;padding:9px;font-size:11px" placeholder="填写处理过程、更换配件或结果"></textarea><div class="action-row" style="margin-top:8px"><button class="btn primary" data-act="resolve">提交完成</button></div></div>`;
  }
  if (t.status === 'PENDING_VERIFY') {
    return `<div class="action-box"><h4>验收确认</h4><div class="action-row"><select id="ratingSelect"><option value="5">5 星</option><option value="4">4 星</option><option value="3">3 星</option></select><button class="btn primary" data-act="verifyPass">验收通过</button><button class="btn danger" data-act="verifyReject">驳回</button></div></div>`;
  }
  return '';
}
function bindDrawerActions(t) {
  $$('[data-act]', $('#drawerBody')).forEach(btn => btn.addEventListener('click', async () => {
    const act = btn.dataset.act;
    try {
      if (act === 'assign') return renderAssignBox(t);
      if (act === 'accept') await doAction(`/tickets/${t.id}/accept`, {}, '已接单');
      if (act === 'resolve') {
        const remark = $('#resolveRemark').value.trim();
        if (!remark) return toast('请填写处理结果', true);
        await doAction(`/tickets/${t.id}/resolve`, { remark }, '已提交完成');
      }
      if (act === 'verifyPass') await doAction(`/tickets/${t.id}/verify`, { passed: true, rating: Number($('#ratingSelect').value) }, '验收通过');
      if (act === 'verifyReject') await doAction(`/tickets/${t.id}/verify`, { passed: false, remark: '现场问题未完全解决' }, '已驳回');
      if (act === 'close') await doAction(`/tickets/${t.id}/close`, {}, '工单已关闭');
    } catch (e) { toast(e.message, true); }
  }));
  const commentBtn = $('#commentBtn');
  if (commentBtn) commentBtn.addEventListener('click', async () => {
    const content = $('#commentInput').value.trim();
    if (!content) return toast('请输入备注', true);
    try {
      await api(`/tickets/${t.id}/comments`, { method: 'POST', body: { content } });
      toast('备注已添加');
      openTicket(t.id);
    } catch (e) { toast(e.message, true); }
  });
}
function renderAssignBox(t) {
  const box = $('[data-act="assign"]', $('#drawerBody'))?.closest('.action-box');
  if (!box) return;
  box.innerHTML = `<h4>选择处理人</h4><div class="action-row"><select id="assigneeSelect">${S.workers.map(w => `<option value="${w.id}">${esc(w.name)} · ${esc(w.department || '')}</option>`).join('')}</select><button class="btn primary" id="confirmAssign">确认派单</button></div>`;
  $('#confirmAssign').addEventListener('click', async () => {
    try {
      await api(`/tickets/${t.id}/assign`, { method: 'POST', body: { assigneeId: Number($('#assigneeSelect').value) } });
      toast('派单成功');
      openTicket(t.id);
      loadDashboard();
      loadTickets();
    } catch (e) { toast(e.message, true); }
  });
}
async function doAction(path, body, msg) {
  await api(path, { method: 'POST', body });
  toast(msg);
  await openTicket(S.current.id);
  await Promise.all([loadDashboard(), loadTickets()]);
}
$('#drawerClose').addEventListener('click', closeDrawer);
$('#drawerMask').addEventListener('click', closeDrawer);
function closeDrawer() {
  $('#drawer').classList.remove('open');
  $('#drawerMask').classList.add('hidden');
}

/* ---------------- create modal ---------------- */
function fillMetaSelects() {
  if (!S.meta) return;
  $('#fCategory').innerHTML = S.meta.categories.map(x => `<option>${esc(x)}</option>`).join('');
  $('#fPriority').innerHTML = S.meta.priorities.map(x => `<option value="${x.value}" ${x.value === 'NORMAL' ? 'selected' : ''}>${x.label}</option>`).join('');
  $('#priorityFilter').innerHTML = '<option value="">全部优先级</option>' + S.meta.priorities.map(x => `<option value="${x.value}">${x.label}</option>`).join('');
}
$('#newTicketBtn').addEventListener('click', () => openModal());
$('#modalClose').addEventListener('click', closeModal);
$('#modalCancel').addEventListener('click', closeModal);
$('#modalMask').addEventListener('click', closeModal);
function openModal() {
  $('#modalTitle').textContent = '新建工单';
  $('#ticketForm').reset();
  if (S.meta) fillMetaSelects();
  $('#modal').classList.remove('hidden');
  $('#modalMask').classList.remove('hidden');
}
function closeModal() {
  $('#modal').classList.add('hidden');
  $('#modalMask').classList.add('hidden');
}
$('#ticketForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const t = await api('/tickets', {
      method: 'POST',
      body: {
        title: $('#fTitle').value.trim(),
        category: $('#fCategory').value,
        priority: $('#fPriority').value,
        location: $('#fLocation').value.trim(),
        description: $('#fDescription').value.trim(),
        attachments: $('#fAttachments').value.trim()
      }
    });
    closeModal();
    toast('工单创建成功 · ' + t.ticketNo);
    await Promise.all([loadDashboard(), loadTickets()]);
    openTicket(t.id);
  } catch (err) { toast(err.message, true); }
});

/* ---------------- analytics ---------------- */
async function loadAnalytics() {
  try {
    const d = S.dashboard || await api('/dashboard');
    S.dashboard = d;
    const cards = [
      { label: '平均解决时长', value: d.avgResolveHours + 'h', note: '从提交到处理完成', tint: '#eff6ff', accent: '#2563eb', icon: '◷' },
      { label: '满意度', value: d.satisfaction + ' / 5', note: '已完成工单评分', tint: '#fffbeb', accent: '#d97706', icon: '★' },
      { label: '闭环率', value: d.completionRate + '%', note: '已完成 + 已关闭', tint: '#ecfdf5', accent: '#059669', icon: '✓' },
      { label: '超时率', value: d.total ? (d.overdue * 100 / d.total).toFixed(1) + '%' : '0%', note: `${d.overdue} 个超时工单`, tint: '#fff1f2', accent: '#dc2626', icon: '!' }
    ];
    $('#analyticsKpi').innerHTML = cards.map(c => `<div class="kpi" style="--tint:${c.tint};--accent:${c.accent}"><div class="kpi-label"><span>${c.label}</span><span class="kpi-icon">${c.icon}</span></div><div class="kpi-value">${c.value}</div><div class="kpi-note">${c.note}</div></div>`).join('');
    $('#analyticsCategories').innerHTML = categoryBars(d.categories);
    requestAnimationFrame(() => drawTrend($('#analyticsChart'), d.trend));
    const top = d.categories.slice().sort((a, b) => b.value - a.value)[0];
    $('#insights').innerHTML = `
      <div class="insight"><b>工单结构</b>当前共 ${d.total} 个工单，${top ? `${top.name}占比最高（${top.value} 个）` : '暂无数据'}，建议关注高频故障点。</div>
      <div class="insight"><b>效率表现</b>平均解决时长 ${d.avgResolveHours} 小时，闭环率 ${d.completionRate}%，满意度 ${d.satisfaction} 分。</div>
      <div class="insight"><b>风险提醒</b>${d.overdue} 个工单已超时，建议优先处理紧急与高优先级工单，避免 SLA 继续恶化。</div>`;
  } catch (e) { toast(e.message, true); }
}

/* ---------------- boot ---------------- */
function boot() {
  if (S.token && S.user) enterApp();
  else {
    $('#login').classList.remove('hidden');
    $('#app').classList.add('hidden');
  }
}
boot();
window.addEventListener('resize', () => {
  if (S.dashboard && $('#view-dashboard').classList.contains('active')) drawTrend($('#trendChart'), S.dashboard.trend);
  if (S.dashboard && $('#view-analytics').classList.contains('active')) drawTrend($('#analyticsChart'), S.dashboard.trend);
});
