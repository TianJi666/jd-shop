const { getCart, delGoodsCart, updateGoodsCart } = require("../../api/index.js")
const { baseUrl } = require("../../api/base.js")

Page({

    /**
     * 页面的初始数据
     */
    data: {
        cartData: [],
        totalPrice: 0,
        allChecked: true
    },
    /**
     * 每次打开页面，都会执行
     */
    onShow() {
        this.checkLogin(() => {
            this.http()
        })
    },
    
    // 检查登录状态
    checkLogin(callback) {
        const token = wx.getStorageSync('token');
        if (!token) {
            wx.showModal({
                title: '提示',
                content: '请先登录后再进行操作',
                success: (res) => {
                    if (res.confirm) {
                        wx.switchTab({
                            url: '/pages/user/user',
                        })
                    } else {
                        wx.switchTab({
                            url: '/pages/index/index',
                        })
                    }
                }
            })
        } else {
            callback && callback();
        }
    },
    
    // 获取购物车数据
    http() {
        getCart().then(res => {
            if (res.data.status === 200) {
                this.setData({
                    cartData: res.data.data
                })
                this.calculateTotal();
            } else if (res.data.status === 401) {
                // Token 过期或无效
                wx.removeStorageSync('token');
                this.checkLogin();
            }
        })
    },

    // 删除商品
    delCartHandle(e) {
        const id = e.currentTarget.dataset.id;
        delGoodsCart({ currentID: id }).then(res => {
            if (res.data.status === 200) {
                wx.showToast({ title: '删除成功' })
                this.http()
            } else {
                wx.showToast({ title: '删除失败', icon: 'none' })
            }
        })
    },

    // 选中/取消选中某个商品
    onChange(e) {
        const id = e.currentTarget.dataset.id;
        const cartData = this.data.cartData.map(item => {
            if (item.id == id) {
                item.selected = !item.selected;
            }
            return item;
        });
        this.setData({ cartData });
        this.calculateTotal();
        this.checkAllStatus();
    },

    // 数量变化
    onNumChange(e) {
        const id = e.currentTarget.dataset.id;
        const num = e.detail;
        
        updateGoodsCart({ id, num }).then(res => {
            if (res.data.status === 200) {
                 const cartData = this.data.cartData.map(item => {
                    if (item.id == id) {
                        item.num = num;
                    }
                    return item;
                });
                this.setData({ cartData });
                this.calculateTotal();
            }
        })
    },

    // 全选/反选
    onAllCheck(e) {
        const allChecked = !this.data.allChecked;
        const cartData = this.data.cartData.map(item => {
            item.selected = allChecked;
            return item;
        });
        this.setData({
            cartData,
            allChecked
        });
        this.calculateTotal();
    },

    // 计算总价
    calculateTotal() {
        let total = 0;
        let hasUnchecked = false;
        
        if (!this.data.cartData) return;

        this.data.cartData.forEach(item => {
            if (item.selected) {
                total += parseFloat(item.price) * item.num;
            } else {
                hasUnchecked = true;
            }
        });

        this.setData({
            totalPrice: total * 100, // vant submit-bar 单位是分
            allChecked: this.data.cartData.length > 0 && !hasUnchecked
        });
    },
    
    // 检查全选状态
    checkAllStatus() {
        const hasUnchecked = this.data.cartData.some(item => !item.selected);
        this.setData({
            allChecked: this.data.cartData.length > 0 && !hasUnchecked
        })
    },

    // 提交订单
    onSubmit() {
        const selectedItems = this.data.cartData.filter(item => item.selected);
        if (selectedItems.length === 0) {
            wx.showToast({
                title: '请选择商品',
                icon: 'none'
            })
            return;
        }
        
        // 传递选中商品到下单页
        // 由于 URL 长度限制，这里建议将选中商品存入本地缓存，下单页直接读取
        wx.setStorageSync('checkoutItems', selectedItems);
        
        wx.navigateTo({
            url: '/pages/buy/buy?from=cart',
        })
    }
})