const api = require('../../utils/api');

Page({
  data: {
    categories: ['办公设备', '网络运维', '机电维修', '保洁绿化', '安全保卫', '其他'],
    categoryIndex: 0,
    priorities: [
      { value: 'NORMAL', label: '普通' },
      { value: 'HIGH', label: '高' },
      { value: 'URGENT', label: '紧急' },
      { value: 'LOW', label: '低' }
    ],
    priorityIndex: 0,
    form: { title: '', location: '', description: '', attachments: '' },
    submitting: false
  },
  onLoad() {
    api.ensureLogin().catch(() => {});
  },
  onCategory(e) { this.setData({ categoryIndex: Number(e.detail.value) }); },
  onPriority(e) { this.setData({ priorityIndex: Number(e.detail.value) }); },
  onInput(e) {
    this.setData({ ['form.' + e.currentTarget.dataset.field]: e.detail.value });
  },
  submit() {
    const f = this.data.form;
    if (!f.title.trim() || !f.location.trim() || !f.description.trim()) {
      return wx.showToast({ title: '请填写完整信息', icon: 'none' });
    }
    this.setData({ submitting: true });
    api.request('/tickets', {
      method: 'POST',
      data: {
        title: f.title.trim(),
        location: f.location.trim(),
        description: f.description.trim(),
        attachments: f.attachments.trim(),
        category: this.data.categories[this.data.categoryIndex],
        priority: this.data.priorities[this.data.priorityIndex].value
      }
    }).then(t => {
      wx.showToast({ title: '提交成功', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/detail/detail?id=' + t.id });
      }, 500);
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: err.message, icon: 'none' });
    });
  }
});
