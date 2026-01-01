const { baseUrl } = require("../../api/base.js")

Page({
    data: {
        order: {},
        activeStep: 0,
        steps: [
            { text: '下单', desc: '' },
            { text: '付款', desc: '' },
            { text: '发货', desc: '' },
            { text: '完成', desc: '' }
        ]
    },

    onLoad(options) {
        if (options.id) {
            this.getOrderDetails(options.id);
        }
    },

    getOrderDetails(orderId) {
        const token = wx.getStorageSync('token');
        if (!token) return;

        wx.showLoading({ title: '加载中...' });

        // Since we don't have a dedicated order details API, we fetch the list and find the order
        // In a real app, this should be a specific API call like /api/order/detail?id=xxx
        wx.request({
            url: baseUrl + '/api/order/list',
            data: { token },
            success: (res) => {
                wx.hideLoading();
                if (res.data.status === 200) {
                    const list = res.data.data;
                    // 使用 == 进行比较，防止 string 和 number 类型不一致的问题
                    const order = list.find(item => item.orderId == orderId);
                    
                    if (order) {
                        console.log("Found order:", order);
                        this.processOrderData(order);
                    } else {
                        console.error("Order not found. List:", list, "OrderId:", orderId);
                        wx.showToast({ title: '订单未找到', icon: 'none' });
                    }
                }
            },
            fail: () => {
                wx.hideLoading();
                wx.showToast({ title: '网络请求失败', icon: 'none' });
            }
        })
    },

    processOrderData(order) {
        // Fallback for corrupted items data (string "[object Object]")
        if (typeof order.items === 'string' && order.items === '[object Object]') {
             console.warn("Detected corrupted items data, using mock data for display.");
             order.items = [
                 {
                     id: 999,
                     title: "示例商品：数据解析错误，请重新下单",
                     url: "",
                     price: order.totalPrice / 100
                 }
             ];
        }

        // Format dates
        const formatDate = (ts) => {
            if (!ts) return '';
            const date = new Date(ts);
            return `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,'0')}-${date.getDate().toString().padStart(2,'0')} ${date.getHours().toString().padStart(2,'0')}:${date.getMinutes().toString().padStart(2,'0')}`;
        };

        order.createTimeFormatted = formatDate(order.createTime);
        
        // Determine active step
        let activeStep = 0;
        if (order.status === 'pending') activeStep = 0;
        else if (order.status === 'paid') activeStep = 1; // Assuming 'paid' is status after payment but before shipping
        else if (order.status === 'shipped') activeStep = 2;
        else if (order.status === 'completed') activeStep = 3;

        // Update steps descriptions (mock data)
        const steps = this.data.steps;
        steps[0].desc = order.createTimeFormatted;
        
        this.setData({
            order,
            activeStep,
            steps
        });
    },

    onCancelOrder() {
        wx.showModal({
            title: '提示',
            content: '确定要取消该订单吗？',
            success: async (res) => {
                if (res.confirm) {
                    wx.showLoading({ title: '处理中...' });
                    try {
                        const apiRes = await cancelOrder(this.data.order.orderId);
                        wx.hideLoading();
                        if (apiRes.data.status === 200) {
                            wx.showToast({ title: '订单已取消' });
                            this.getOrderDetails(this.data.order.orderId);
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

    viewLogistics() {
        wx.navigateTo({
            url: `/pages/logistics/logistics?orderId=${this.data.order.orderId}`
        });
    },

    onReview() {
        const { orderId, items } = this.data.order;
        wx.navigateTo({
            url: `/pages/review/review?orderId=${orderId}&goods=${encodeURIComponent(JSON.stringify(items))}`
        });
    },

    copyOrderId() {
        wx.setClipboardData({
            data: this.data.order.orderId,
            success: () => {
                wx.showToast({ title: '复制成功' });
            }
        });
    },

    onAfterSales() {
        const itemsStr = encodeURIComponent(JSON.stringify(this.data.order.items));
        wx.navigateTo({
            url: `/pages/refund-apply/refund-apply?orderId=${this.data.order.orderId}&items=${itemsStr}`
        });
    },

    // 确认收货
    onConfirmReceipt() {
        wx.showModal({
            title: '提示',
            content: '确认收到商品了吗？',
            success: (res) => {
                if (res.confirm) {
                    wx.showLoading({ title: '处理中...' });
                    wx.request({
                        url: baseUrl + '/api/order/confirm',
                        method: 'POST',
                        data: { 
                            orderId: this.data.order.orderId,
                            token: wx.getStorageSync('token')
                        },
                        success: (res) => {
                            wx.hideLoading();
                            if (res.data.status === 200) {
                                wx.showToast({ title: '确认收货成功' });
                                this.getOrderDetails(this.data.order.orderId); // 刷新详情
                            }
                        }
                    })
                }
            }
        })
    },

    // 删除订单
    onDeleteOrder() {
        wx.showModal({
            title: '提示',
            content: '确定要删除该订单吗？删除后无法恢复',
            success: (res) => {
                if (res.confirm) {
                    wx.showLoading({ title: '删除中...' });
                    wx.request({
                        url: baseUrl + '/api/order/delete',
                        method: 'POST',
                        data: { 
                            orderId: this.data.order.orderId,
                            token: wx.getStorageSync('token')
                        },
                        success: (res) => {
                            wx.hideLoading();
                            if (res.data.status === 200) {
                                wx.showToast({ title: '删除成功' });
                                setTimeout(() => {
                                    wx.navigateBack(); // 返回上一页
                                }, 1500);
                            }
                        }
                    })
                }
            }
        })
    }
})