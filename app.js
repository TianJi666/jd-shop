// app.js
App({
  onLaunch() {
    // 调试代码：清除缓存以重置登录状态
    // 请在真机上运行一次后，再次注释掉这行代码
    wx.clearStorageSync();

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 登录
    wx.login({
      success: res => {
        // 发送 res.code 到后台换取 openId, sessionKey, unionId
      }
    })
  },
  globalData: {
    userInfo: null
  }
})
