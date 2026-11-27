const api = require('../../utils/api');
const fmt = require('../../utils/format');
const app = getApp();

Page({
  data: {
    user: null,
    stats: { total: 0, pending: 0, processing: 0, overdue: 0, completionRate: 0 },
    tickets: [],
    loading: true
  },
  onShow() {
    this.load();
  },
  load() {
    this.setData({ loading: true });
    api.ensureLogin().then(user => {
      this.setData({ user });
      return Promise.all([api.request('/dashboard'), api.request('/tickets')]);
    }).then(([d, list]) => {
      this.setData({
        stats: d,
        tickets: list.slice(0, 5).map(fmt.decorate),
        loading: false
      });
    }).catch(err => {
      this.setData({ loading: false });
      wx.showToast({ title: err.message, icon: 'none' });
    });
  },
  goCreate() {
    wx.navigateTo({ url: '/pages/create/create' });
  },
  goTickets() {
    wx.switchTab({ url: '/pages/tickets/tickets' });
  },
  openDetail(e) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id });
  }
});
