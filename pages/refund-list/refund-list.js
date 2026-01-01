const { getRefundList, auditRefund } = require("../../api/index.js");

Page({
    data: {
        refundList: []
    },

    onShow() {
        this.loadList();
    },

    async loadList() {
        wx.showLoading({ title: '加载中...' });
        try {
            const res = await getRefundList();
            wx.hideLoading();
            if (res.data.status === 200) {
                const list = res.data.data.map(item => {
                    // Format Date
                    if (item.createTime) {
                        const date = new Date(item.createTime);
                        item.createTimeFormatted = `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,'0')}-${date.getDate().toString().padStart(2,'0')} ${date.getHours().toString().padStart(2,'0')}:${date.getMinutes().toString().padStart(2,'0')}`;
                    }
                    // Status Text
                    const statusMap = {
                        'pending': '审核中',
                        'approved': '已同意',
                        'rejected': '已拒绝'
                    };
                    item.statusText = statusMap[item.status] || item.status;
                    return item;
                });
                this.setData({ refundList: list });
            }
        } catch (e) {
            wx.hideLoading();
            wx.showToast({ title: '加载失败', icon: 'none' });
        }
    },

    goToDetail(e) {
        const orderId = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: '/pages/order-details/order-details?id=' + orderId
        });
    },

    onAudit(e) {
        // Mock buttons removed, method no longer used but kept for reference if needed
    }
})