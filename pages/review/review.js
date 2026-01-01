const { addReview, baseUrl } = require("../../api/index.js");

Page({
    data: {
        orderId: '',
        goodsList: []
    },

    onLoad(options) {
        if (options.orderId && options.goods) {
            const goods = JSON.parse(decodeURIComponent(options.goods));
            // Initialize review data for each good
            const goodsList = goods.map(item => ({
                ...item,
                score: 5,
                content: '',
                fileList: []
            }));
            this.setData({
                orderId: options.orderId,
                goodsList
            });
        }
    },

    onScoreChange(e) {
        const index = e.currentTarget.dataset.index;
        const key = `goodsList[${index}].score`;
        this.setData({ [key]: e.detail });
    },

    onContentChange(e) {
        const index = e.currentTarget.dataset.index;
        const key = `goodsList[${index}].content`;
        this.setData({ [key]: e.detail });
    },

    afterRead(e) {
        const index = e.currentTarget.dataset.index;
        const { file } = e.detail;
        
        // Mock upload: usually you upload to server here.
        // For now we just use the local path or simulate a server URL.
        // In real app: uploadFile(file.url).then(url => ...)
        
        // Simulating upload by using local path directly, 
        // normally you'd use wx.uploadFile to /api/upload
        
        const fileList = this.data.goodsList[index].fileList || [];
        fileList.push({ ...file, url: file.url });
        
        const key = `goodsList[${index}].fileList`;
        this.setData({ [key]: fileList });
    },

    deleteImg(e) {
        const index = e.currentTarget.dataset.index;
        const imgIndex = e.detail.index;
        const fileList = this.data.goodsList[index].fileList;
        fileList.splice(imgIndex, 1);
        const key = `goodsList[${index}].fileList`;
        this.setData({ [key]: fileList });
    },

    async onSubmit() {
        const { orderId, goodsList } = this.data;
        const userInfo = wx.getStorageSync('userInfo');
        
        wx.showLoading({ title: '提交中...' });
        
        try {
            // Submit reviews sequentially
            for (const item of goodsList) {
                await addReview({
                    orderId,
                    goodsId: item.goodsId || item.id, // Ensure we have ID
                    score: item.score,
                    content: item.content,
                    images: item.fileList.map(f => f.url),
                    userInfo
                });
            }
            
            wx.hideLoading();
            wx.showToast({ title: '评价成功' });
            
            setTimeout(() => {
                wx.navigateBack();
            }, 1500);
            
        } catch (e) {
            wx.hideLoading();
            wx.showToast({ title: '提交失败', icon: 'none' });
        }
    }
});