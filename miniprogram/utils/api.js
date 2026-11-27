const app = () => getApp();

function request(path, options = {}) {
  const a = app();
  return new Promise((resolve, reject) => {
    wx.request({
      url: a.globalData.baseUrl + '/api' + path,
      method: options.method || 'GET',
      data: options.data,
      header: Object.assign({
        'Content-Type': 'application/json'
      }, a.globalData.token ? { Authorization: 'Bearer ' + a.globalData.token } : {}),
      success(res) {
        if (res.statusCode === 401) {
          a.globalData.token = '';
          a.globalData.user = null;
          wx.removeStorageSync('wo_token');
          wx.removeStorageSync('wo_user');
          if (path !== '/auth/login') {
            wx.reLaunch({ url: '/pages/login/login' });
          }
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(new Error((res.data && res.data.message) || '请求失败'));
        }
      },
      fail() {
        reject(new Error('网络连接失败，请确认后端已启动'));
      }
    });
  });
}

function login(username, password = '123456') {
  return request('/auth/login', {
    method: 'POST',
    data: { username, password }
  }).then(data => {
    const a = app();
    a.globalData.token = data.token;
    a.globalData.user = data.user;
    wx.setStorageSync('wo_token', data.token);
    wx.setStorageSync('wo_user', data.user);
    return data.user;
  });
}

function ensureLogin() {
  const a = app();
  if (a.globalData.token && a.globalData.user) {
    return Promise.resolve(a.globalData.user);
  }
  wx.reLaunch({ url: '/pages/login/login' });
  return Promise.reject(new Error('请先登录'));
}

module.exports = { request, login, ensureLogin };
