const { baseUrl } = require("../../api/base.js")
const { createOrder, payOrder, shipOrder, getBuy } = require("../../api/index.js")

Page({
    data: {
        goodsList: [],
        totalPrice: 0,
        showPay: false,
        currentOrderId: '',
        trackingNumber: '',
        currentAddress: null
    },
    
    onLoad(options) {
        // 尝试从本地或全局获取默认地址，或者在 onShow 中获取
        
        // 1. 从商品详情页直接购买 (传递 id)
        if (options.id && options.id !== 'undefined') {
            getBuy({ id: options.id }).then(res => {
                if (res.data.status === 200 && res.data.data && res.data.data.length > 0) {
                    const goods = res.data.data[0];
                    goods.num = 1; // 默认一件
                    this.setData({
                        goodsList: [goods],
                        totalPrice: goods.price * 100
                    })
                } else {
                    wx.showToast({ title: '商品信息获取失败', icon: 'none' });
                }
            })
        } else if (options.from === 'cart') {
            // 2. 从购物车跳转过来
            const items = wx.getStorageSync('checkoutItems');
            if (items) {
                let total = 0;
                items.forEach(item => {
                    total += item.price * item.num;
                });
                this.setData({
                    goodsList: items,
                    totalPrice: total * 100
                })
            }
        }
    },

    onShow() {
        // 检查是否有选中的地址（从地址页返回）
        const selectedAddress = wx.getStorageSync('selectedAddress');
        if (selectedAddress) {
            this.setData({ currentAddress: selectedAddress });
            wx.removeStorageSync('selectedAddress'); // 使用后清除
        } else if (!this.data.currentAddress) {
            // 如果没有当前地址，尝试获取默认地址
             this.getDefaultAddress();
        }
    },

    getDefaultAddress() {
        // 调用地址列表接口获取默认地址
        const { getAddressList } = require("../../api/index.js");
        getAddressList().then(res => {
            if (res.data.status === 200 && res.data.data.length > 0) {
                // 找默认地址，如果没有则取第一个
                const defaultAddr = res.data.data.find(item => item.isDefault) || res.data.data[0];
                this.setData({ currentAddress: defaultAddr });
            }
        });
    },

    onSelectAddress() {
        wx.navigateTo({
            url: '/pages/address/address?from=buy',
        });
    },

    // 提交订单
    onSubmit() {
        if (!this.data.currentAddress) {
            wx.showToast({ title: '请选择收货地址', icon: 'none' });
            return;
        }

        if (this.data.goodsList.length === 0) return;
        
        wx.showLoading({ title: '创建订单中...' });
        
        createOrder({
            items: this.data.goodsList,
            totalPrice: this.data.totalPrice,
            address: this.data.currentAddress
        }).then(res => {
            wx.hideLoading();
            if (res.data.status === 200) {
                this.setData({
                    currentOrderId: res.data.data.orderId,
                    showPay: true // 弹出支付窗口
                })
            } else if (res.data.status === 401) {
                wx.showToast({ title: '请先登录', icon: 'none' });
                setTimeout(() => {
                    wx.switchTab({ url: '/pages/user/user' })
                }, 1500);
            }
        })
    },

    // 模拟微信支付
    onPay() {
        wx.showLoading({ title: '支付中...' });
        
        payOrder({ orderId: this.data.currentOrderId }).then(res => {
            wx.hideLoading();
            if (res.data.status === 200) {
                this.setData({ showPay: false });
                wx.showToast({ title: '支付成功' });
                
                // 支付成功后，模拟自动发货
                this.shipOrder();
            }
        })
    },

    // 模拟发货
    shipOrder() {
        setTimeout(() => {
             wx.showLoading({ title: '正在通知快递...' });
             shipOrder({ orderId: this.data.currentOrderId }).then(res => {
                wx.hideLoading();
                if (res.data.status === 200) {
                    this.setData({
                        trackingNumber: res.data.data.trackingNumber
                    });
                    
                    wx.showModal({
                        title: '发货成功',
                        content: `您的快递单号：${res.data.data.trackingNumber}\n快递公司：顺丰速运`,
                        showCancel: false,
                        success: () => {
                            wx.navigateBack();
                        }
                    })
                }
            })
        }, 1000);
    },

    onClosePay() {
        this.setData({ showPay: false });
    }
})