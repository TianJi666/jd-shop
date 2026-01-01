const { getFavoriteList, deleteFavorite } = require("../../api/index.js");

Page({
    data: {
        active: 'goods',
        goodsList: [],
        shopList: []
    },

    onLoad(options) {
        if (options.type) {
            this.setData({ active: options.type });
        }
    },

    onShow() {
        this.loadData();
    },

    onTabChange(e) {
        this.setData({ active: e.detail.name });
        this.loadData();
    },

    async loadData() {
        const type = this.data.active;
        wx.showLoading({ title: '加载中...' });
        try {
            const res = await getFavoriteList(type);
            wx.hideLoading();
            if (res.data.status === 200) {
                if (type === 'goods') {
                    this.setData({ goodsList: res.data.data });
                } else {
                    this.setData({ shopList: res.data.data });
                }
            }
        } catch (e) {
            wx.hideLoading();
            wx.showToast({ title: '加载失败', icon: 'none' });
        }
    },

    onGoodsClick(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/details/details?id=${id}`,
        });
    },

    onShopClick(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/shop/shop?shopId=${id}`,
        });
    },

    async onRemove(e) {
        const item = e.currentTarget.dataset.item;
        wx.showModal({
            title: '提示',
            content: `确定要取消${item.type === 'goods' ? '收藏' : '关注'}吗？`,
            success: async (res) => {
                if (res.confirm) {
                    const apiRes = await deleteFavorite({
                        type: item.type,
                        targetId: item.targetId
                    });
                    if (apiRes.data.status === 200) {
                        wx.showToast({ title: '已取消' });
                        this.loadData();
                    } else {
                        wx.showToast({ title: '操作失败', icon: 'none' });
                    }
                }
            }
        });
    }
});