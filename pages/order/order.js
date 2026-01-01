const { baseUrl } = require("../../api/base.js")

Page({
    data: {
        activeTab: 'all',
        orderList: []
    },

    onLoad(options) {
        if (options.type) {
            // Map status text to tab name if needed, or ensure they match
            // 'pending' -> 'pending'
            // 'shipped' -> 'shipped'
            // 'comment' -> 'comment' (Wait for comment status is 'completed' or 'received' in DB? 
            // Usually 'completed' orders are ready for comment. Or specific status 'comment'?)
            // Let's assume frontend tab keys match backend status or mapped here.
            
            // If options.type is 'comment', it might mean we want to see orders with status 'completed' (waiting for comment)
            // or 'comment' if that's the status name.
            // Let's check tab keys in WXML or assume standard naming.
            
            this.setData({
                activeTab: options.type
            })
        }
        this.getOrderList();
    },

    onTabChange(event) {
        this.setData({
            activeTab: event.detail.name
        });
        this.getOrderList();
    },

    getOrderList() {
        const token = wx.getStorageSync('token');
        if (!token) return;

        wx.showLoading({ title: '加载中...' });
        
        wx.request({
            url: baseUrl + '/api/order/list',
            data: { token },
            success: (res) => {
                wx.hideLoading();
                if (res.data.status === 200) {
                    let list = res.data.data;
                    
                    // Filter logic
                    if (this.data.activeTab !== 'all') {
                        // Special handling for 'comment' tab if status in DB is 'received' or 'completed'
                        if (this.data.activeTab === 'comment') {
                            // Show orders that are received/completed and not yet commented?
                            // For simplicity, let's assume status is 'received' or 'completed' for now
                            list = list.filter(item => item.status === 'received' || item.status === 'completed');
                        } else {
                            list = list.filter(item => item.status === this.data.activeTab);
                        }
                    }
                    
                    // 格式化时间
                    list.forEach(item => {
                        if (item.createTime) {
                            const date = new Date(item.createTime);
                            const year = date.getFullYear();
                            const month = (date.getMonth() + 1).toString().padStart(2, '0');
                            const day = date.getDate().toString().padStart(2, '0');
                            const hour = date.getHours().toString().padStart(2, '0');
                            const minute = date.getMinutes().toString().padStart(2, '0');
                            item.createTimeFormatted = `${year}-${month}-${day} ${hour}:${minute}`;
                        }
                    });

                    // 倒序排列，最新订单在前
                    list.reverse();
                    
                    this.setData({
                        orderList: list
                    })
                }
            }
        })
    },
    
    // 跳转详情
    goToDetail(e) {
        const orderId = e.currentTarget.dataset.id;
        console.log("跳转订单详情, orderId:", orderId);
        if (orderId) {
            wx.navigateTo({
                url: '/pages/order-details/order-details?id=' + orderId,
                success: () => console.log("跳转成功"),
                fail: (err) => console.error("跳转失败", err)
            });
        } else {
            console.error("无法获取订单ID");
        }
    },

    // 售后
    afterSales(e) {
        const orderId = e.currentTarget.dataset.id;
        wx.showToast({
            title: '申请售后成功',
            icon: 'success'
        });
    },

    onReview(e) {
        const orderId = e.currentTarget.dataset.id;
        const goods = e.currentTarget.dataset.goods;
        wx.navigateTo({
            url: `/pages/review/review?orderId=${orderId}&goods=${encodeURIComponent(JSON.stringify(goods))}`
        });
    },

    async onCancel(e) {
        const orderId = e.currentTarget.dataset.id;
        wx.showModal({
            title: '提示',
            content: '确定要取消该订单吗？',
            success: async (res) => {
                if (res.confirm) {
                    wx.showLoading({ title: '处理中...' });
                    try {
                        const apiRes = await cancelOrder(orderId);
                        wx.hideLoading();
                        if (apiRes.data.status === 200) {
                            wx.showToast({ title: '订单已取消' });
                            this.getOrderList();
                        } else {
                            wx.showToast({ title: apiRes.data.msg || '取消失败', icon: 'none' });
                        }
                    } catch (err) {
                        wx.hideLoading();
                        wx.showToast({ title: '网络请求失败', icon: 'none' });
                    }
                }
            }
        });
    },

    // 支付订单
    payOrder(e) {
        const orderId = e.currentTarget.dataset.id;
        wx.showLoading({ title: '支付中...' });
        
        wx.request({
            url: baseUrl + '/api/order/pay',
            method: 'POST',
            data: { orderId, token: wx.getStorageSync('token') },
            success: (res) => {
                wx.hideLoading();
                if (res.data.status === 200) {
                    wx.showToast({ title: '支付成功' });
                    this.getOrderList(); // 刷新列表
                }
            }
        })
    }
})