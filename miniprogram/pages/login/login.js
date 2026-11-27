const api = require('../../utils/api');
const app = getApp();

Page({
  data: {
    username: 'user',
    password: '123456',
    loading: false,
    error: ''
  },
  onLoad() {
    if (app.globalData.token) {
      wx.switchTab({ url: '/pages/index/index' });
    }
  },
  onUsername(e) { this.setData({ username: e.detail.value }); },
  onPassword(e) { this.setData({ password: e.detail.value }); },
  fill(e) {
    this.setData({
      username: e.currentTarget.dataset.username,
      password: '123456'
    });
  },
  submit() {
    const username = this.data.username.trim();
    const password = this.data.password;
    if (!username || !password) {
      return this.setData({ error: '请输入账号和密码' });
    }
    this.setData({ loading: true, error: '' });
    api.login(username, password).then(() => {
      wx.switchTab({ url: '/pages/index/index' });
    }).catch(err => {
      this.setData({ loading: false, error: err.message || '登录失败' });
    });
  }
});
