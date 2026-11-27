App({
  globalData: {
    baseUrl: 'http://127.0.0.1:8080',
    token: '',
    user: null
  },
  onLaunch() {
    this.globalData.token = wx.getStorageSync('wo_token') || '';
    this.globalData.user = wx.getStorageSync('wo_user') || null;
  }
});
