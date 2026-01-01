const { baseUrl } = require("../../api/base.js")
const { checkFavorite, addFavorite, deleteFavorite } = require("../../api/index.js")

Page({
    data: {
        shopInfo: {},
        goodsList: [],
        isFollowed: false
    },

    onLoad(options) {
        if (options.id || options.shopId) {
            const id = options.id || options.shopId;
            this.getShopDetails(id);
        }
    },

    getShopDetails(shopId) {
        wx.showLoading({ title: '加载中...' });
        wx.request({
            url: baseUrl + '/api/shop/details',
            data: { shopId },
            success: (res) => {
                wx.hideLoading();
                if (res.data.status === 200) {
                    this.setData({
                        shopInfo: res.data.data.info,
                        goodsList: res.data.data.goods
                    });
                    wx.setNavigationBarTitle({
                        title: res.data.data.info.name
                    });
                    this.checkFollowStatus(shopId);
                } else {
                    wx.showToast({ title: '店铺不存在', icon: 'none' });
                    setTimeout(() => wx.navigateBack(), 1500);
                }
            },
            fail: () => {
                wx.hideLoading();
                wx.showToast({ title: '网络请求失败', icon: 'none' });
            }
        })
    },

    async checkFollowStatus(shopId) {
        try {
            const res = await checkFavorite('shop', shopId);
            if (res.data.status === 200) {
                this.setData({ isFollowed: res.data.isFavorite });
            }
        } catch (e) {
            console.error(e);
        }
    },

    async toggleFollow() {
        const { isFollowed, shopInfo } = this.data;
        if (isFollowed) {
            // Cancel
            const res = await deleteFavorite({ type: 'shop', targetId: shopInfo.id });
            if (res.data.status === 200) {
                this.setData({ isFollowed: false });
                wx.showToast({ title: '已取消关注', icon: 'none' });
            }
        } else {
            // Add
            const res = await addFavorite({
                type: 'shop',
                targetId: shopInfo.id,
                extraInfo: {
                    name: shopInfo.name,
                    logo: shopInfo.logo,
                    desc: shopInfo.desc
                }
            });
            if (res.data.status === 200) {
                this.setData({ isFollowed: true });
                wx.showToast({ title: '关注成功' });
            } else if (res.data.status === 401) {
                wx.showToast({ title: '请先登录', icon: 'none' });
            }
        }
    }
})