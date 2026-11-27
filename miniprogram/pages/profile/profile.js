const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    user: null,
    initial: '智',
    stats: { total: 0, pending: 0, completionRate: 0 },
    accounts: [
      { username: 'user', label: '报修人 · 陈晨' },
      { username: 'worker1', label: '维修工 · 张伟' },
      { username: 'admin', label: '管理员 · 系统管理员' }
    ]
  },
  onShow() { this.load(); },
  load() {
    api.ensureLogin().then(user => {
      this.setData({ user, initial: (user.name || '智').slice(0, 1) });
      return api.request('/dashboard');
    }).then(stats => this.setData({ stats }))
      .catch(err => wx.showToast({ title: err.message, icon: 'none' }));
  },
  switchAccount(e) {
    const username = e.currentTarget.dataset.username;
    api.login(username).then(user => {
      this.setData({ user });
      wx.showToast({ title: '已切换为 ' + user.name });
      this.load();
    }).catch(err => wx.showToast({ title: err.message, icon: 'none' }));
  },
  logout() {
    app.globalData.token = '';
    app.globalData.user = null;
    wx.removeStorageSync('wo_token');
    wx.removeStorageSync('wo_user');
    this.setData({ user: null });
    wx.showToast({ title: '已退出' });
    setTimeout(() => wx.reLaunch({ url: '/pages/login/login' }), 300);
  },
  goCreate() { wx.navigateTo({ url: '/pages/create/create' }); }
});
