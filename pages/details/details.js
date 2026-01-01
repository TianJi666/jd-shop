const { getGoodsDetails, addGoodsCart, checkFavorite, addFavorite, deleteFavorite, getGoodsReviews } = require("../../api/index.js")

Page({

    /**
     * 页面的初始数据
     */
    data: {
        goodsDetails: {},
        isFavorite: false,
        reviews: []
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
        console.log("Details Page onLoad options:", options);
        // 提示用户在获取数据
        wx.showLoading({
            title: '等待数据加载...',
        })
        getGoodsDetails({ id: options.id }).then(res => {
            console.log("Details API Response:", res);
            wx.hideLoading()
            if (res.data.status === 200) {
                if (res.data.data && res.data.data.length > 0) {
                    this.setData({
                        goodsDetails: res.data.data[0]
                    })
                    this.checkFavoriteStatus(options.id);
                    this.loadReviews(options.id);
                } else {
                    console.error("Data array is empty");
                    wx.showToast({ title: '商品数据为空', icon: 'none' });
                }
            } else {
                wx.showToast({
                    title: '数据获取失败',
                    icon: "none" // success icon is confusing for error
                })
            }
        }).catch(err => {
            console.error("API Error:", err);
            wx.hideLoading();
            wx.showToast({ title: '网络请求失败', icon: 'none' });
        })
    },

    async loadReviews(goodsId) {
        try {
            const res = await getGoodsReviews(goodsId);
            if (res.data.status === 200) {
                this.setData({ reviews: res.data.data });
            }
        } catch (e) {
            console.error(e);
        }
    },

    previewImage(e) {
        const current = e.currentTarget.dataset.current;
        const urls = e.currentTarget.dataset.urls;
        wx.previewImage({
            current,
            urls
        });
    },

    viewAllReviews() {
        const goodsId = this.data.goodsDetails.id;
        wx.navigateTo({
            url: '/pages/review-list/review-list?goodsId=' + goodsId
        });
    },

    async checkFavoriteStatus(id) {
        try {
            const res = await checkFavorite('goods', id);
            if (res.data.status === 200) {
                this.setData({ isFavorite: res.data.isFavorite });
            }
        } catch (e) {
            console.error(e);
        }
    },

    // Check Login Helper
    checkLogin() {
        const token = wx.getStorageSync('token');
        if (!token) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            setTimeout(() => {
                wx.switchTab({ url: '/pages/user/user' });
            }, 1000);
            return false;
        }
        return true;
    },

    async onClickFavorite() {
        if (!this.checkLogin()) return;

        const { isFavorite, goodsDetails } = this.data;
        if (isFavorite) {
            // Cancel
            const res = await deleteFavorite({ type: 'goods', targetId: goodsDetails.id });
            if (res.data.status === 200) {
                this.setData({ isFavorite: false });
                wx.showToast({ title: '已取消收藏', icon: 'none' });
            }
        } else {
            // Add
            const res = await addFavorite({
                type: 'goods',
                targetId: goodsDetails.id,
                extraInfo: {
                    title: goodsDetails.title,
                    price: goodsDetails.price,
                    image: goodsDetails.topimage
                }
            });
            if (res.data.status === 200) {
                this.setData({ isFavorite: true });
                wx.showToast({ title: '收藏成功' });
            } else if (res.data.status === 401) {
                wx.showToast({ title: '请先登录', icon: 'none' });
            }
        }
    },
    /**
     * 客服
     */
    onClickKF(){
        if (!this.checkLogin()) return;
        wx.navigateTo({
            url: '/pages/chat/chat'
        });
    },
    /**
     * 购物车
     */
    onClickCart(){
        wx.switchTab({
          url: '/pages/cart/cart',
        })
    },
    /**
     * 加入购物车
     */
    onClickAddCart(){
        if (!this.checkLogin()) return;

        addGoodsCart({
            title:this.data.goodsDetails.title,
            price:this.data.goodsDetails.price,
            image:this.data.goodsDetails.topimage,
            currentID:this.data.goodsDetails.id
        }).then(res =>{
            if(res.data.status === 200){
                wx.showToast({
                  title: res.data.msg,
                })
            }else{
                wx.showToast({
                  title: res.data.msg,
                  icon: 'none'
                })
            }
        })
    },
    /**
     * 立即购买
     */
    onClickBuy(e){
        if (!this.checkLogin()) return;

        wx.navigateTo({
          url: '/pages/buy/buy?id='+this.data.goodsDetails.id,
        })
    },

    goToShop(e) {
        const shopId = e.currentTarget.dataset.id;
        if (shopId) {
            wx.navigateTo({
                url: '/pages/shop/shop?id=' + shopId
            });
        }
    }
})