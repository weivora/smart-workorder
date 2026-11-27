const api = require('../../utils/api');
const fmt = require('../../utils/format');

Page({
  data: {
    tabs: [
      { value: '', label: '全部' },
      { value: 'PENDING', label: '待受理' },
      { value: 'PROCESSING', label: '处理中' },
      { value: 'PENDING_VERIFY', label: '待验收' },
      { value: 'COMPLETED', label: '已完成' }
    ],
    active: '',
    tickets: [],
    loading: true
  },
  onShow() { this.load(); },
  load() {
    this.setData({ loading: true });
    api.ensureLogin().then(() => {
      const q = this.data.active ? '?status=' + this.data.active : '';
      return api.request('/tickets' + q);
    }).then(list => {
      this.setData({ tickets: list.map(fmt.decorate), loading: false });
    }).catch(err => {
      this.setData({ loading: false });
      wx.showToast({ title: err.message, icon: 'none' });
    });
  },
  changeTab(e) {
    this.setData({ active: e.currentTarget.dataset.value });
    this.load();
  },
  openDetail(e) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id });
  },
  onPullDownRefresh() {
    this.load();
    wx.stopPullDownRefresh();
  }
});
