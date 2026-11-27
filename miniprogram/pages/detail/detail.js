const api = require('../../utils/api');
const fmt = require('../../utils/format');
const app = getApp();

Page({
  data: {
    id: null,
    ticket: null,
    logs: [],
    user: null,
    canVerify: false,
    canHandle: false,
    comment: '',
    resolveRemark: '',
    loading: true
  },
  onLoad(options) {
    this.setData({ id: options.id });
  },
  onShow() { this.load(); },
  load() {
    api.ensureLogin().then(user => {
      this.setData({ user });
      return api.request('/tickets/' + this.data.id);
    }).then(data => {
      const user = this.data.user;
      const t = fmt.decorate(data.ticket);
      this.setData({
        ticket: t,
        logs: data.logs.map(l => Object.assign({}, l, {
          timeText: fmt.fullTime(l.createdAt),
          actionText: ({
            CREATE: '提交工单', ASSIGN: '派单', ACCEPT: '接单',
            RESOLVE: '完成处理', VERIFY_PASS: '验收通过',
            VERIFY_REJECT: '验收驳回', CLOSE: '关闭工单', COMMENT: '备注'
          })[l.action] || l.action
        })),
        canVerify: t.status === 'PENDING_VERIFY' && user.id === t.reporterId,
        canHandle: t.status === 'ASSIGNED' && user.id === t.assigneeId,
        loading: false
      });
    }).catch(err => {
      this.setData({ loading: false });
      wx.showToast({ title: err.message, icon: 'none' });
    });
  },
  accept() {
    api.request('/tickets/' + this.data.id + '/accept', { method: 'POST', data: {} })
      .then(() => { wx.showToast({ title: '已接单' }); this.load(); })
      .catch(err => wx.showToast({ title: err.message, icon: 'none' }));
  },
  onResolveInput(e) { this.setData({ resolveRemark: e.detail.value }); },
  resolve() {
    if (!this.data.resolveRemark.trim()) {
      return wx.showToast({ title: '请填写处理结果', icon: 'none' });
    }
    api.request('/tickets/' + this.data.id + '/resolve', {
      method: 'POST', data: { remark: this.data.resolveRemark.trim() }
    }).then(() => { wx.showToast({ title: '已提交' }); this.load(); })
      .catch(err => wx.showToast({ title: err.message, icon: 'none' }));
  },
  verify() {
    wx.showModal({
      title: '确认验收',
      content: '确认问题已解决，并提交 5 星评价？',
      success: res => {
        if (!res.confirm) return;
        api.request('/tickets/' + this.data.id + '/verify', {
          method: 'POST', data: { passed: true, rating: 5 }
        }).then(() => { wx.showToast({ title: '验收通过' }); this.load(); })
          .catch(err => wx.showToast({ title: err.message, icon: 'none' }));
      }
    });
  },
  reject() {
    api.request('/tickets/' + this.data.id + '/verify', {
      method: 'POST', data: { passed: false, remark: '问题仍未解决' }
    }).then(() => { wx.showToast({ title: '已驳回' }); this.load(); })
      .catch(err => wx.showToast({ title: err.message, icon: 'none' }));
  },
  onComment(e) { this.setData({ comment: e.detail.value }); },
  sendComment() {
    if (!this.data.comment.trim()) return;
    api.request('/tickets/' + this.data.id + '/comments', {
      method: 'POST', data: { content: this.data.comment.trim() }
    }).then(() => { this.setData({ comment: '' }); this.load(); })
      .catch(err => wx.showToast({ title: err.message, icon: 'none' }));
  }
});
