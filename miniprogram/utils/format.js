const STATUS = {
  PENDING: '待受理',
  ASSIGNED: '待接单',
  PROCESSING: '处理中',
  PENDING_VERIFY: '待验收',
  COMPLETED: '已完成',
  CLOSED: '已关闭'
};
const PRIORITY = { URGENT: '紧急', HIGH: '高', NORMAL: '普通', LOW: '低' };

function time(v) {
  if (!v) return '—';
  const d = new Date(v);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function fullTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function decorate(t) {
  return Object.assign({}, t, {
    statusText: STATUS[t.status] || t.status,
    priorityText: PRIORITY[t.priority] || t.priority,
    createdText: time(t.createdAt),
    dueText: time(t.dueAt),
    assigneeText: t.assigneeName || '待分配'
  });
}

module.exports = { STATUS, PRIORITY, time, fullTime, decorate };
