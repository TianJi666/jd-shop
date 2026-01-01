const { getGoodsReviews } = require("../../api/index.js");

Page({
    data: {
        goodsId: '',
        reviews: [],
        loading: false,
        hasMore: false // Simplified for now since API returns all
    },

    onLoad(options) {
        if (options.goodsId) {
            this.setData({ goodsId: options.goodsId });
            this.loadReviews(options.goodsId);
        }
    },

    async loadReviews(goodsId) {
        this.setData({ loading: true });
        try {
            const res = await getGoodsReviews(goodsId);
            if (res.data.status === 200) {
                this.setData({ 
                    reviews: res.data.data,
                    loading: false
                });
            } else {
                 this.setData({ loading: false });
            }
        } catch (e) {
            console.error(e);
            this.setData({ loading: false });
            wx.showToast({ title: '加载失败', icon: 'none' });
        }
    },

    previewImage(e) {
        const { current, urls } = e.currentTarget.dataset;
        wx.previewImage({
            current,
            urls
        });
    }
});