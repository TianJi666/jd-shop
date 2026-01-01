const { getLogistics } = require("../../api/index.js");

Page({
    data: {
        logistics: []
    },

    onLoad(options) {
        if (options.orderId) {
            this.loadLogistics(options.orderId);
        }
    },

    async loadLogistics(orderId) {
        wx.showLoading({ title: '加载中...' });
        try {
            const res = await getLogistics(orderId);
            wx.hideLoading();
            if (res.data.status === 200) {
                // Adapt to van-steps format: text (title), desc (description)
                const steps = res.data.data.map(item => ({
                    text: item.status,
                    desc: `${item.time} \n ${item.desc}`
                }));
                this.setData({ logistics: steps });
            } else {
                wx.showToast({ title: '获取物流失败', icon: 'none' });
            }
        } catch (e) {
            wx.hideLoading();
            wx.showToast({ title: '网络请求失败', icon: 'none' });
        }
    }
});