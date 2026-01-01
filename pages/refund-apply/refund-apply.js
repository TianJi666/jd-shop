const { applyRefund } = require("../../api/index.js");
const { baseUrl } = require("../../api/base.js");

Page({
    data: {
        orderId: '',
        orderItems: [],
        type: 'refund_only',
        reason: '',
        description: '',
        fileList: [],
        showReason: false,
        reasons: [
            { name: '多拍/错拍/不想要' },
            { name: '货物损坏' },
            { name: '少件/漏发' },
            { name: '质量问题' },
            { name: '其他' }
        ]
    },

    onLoad(options) {
        if (options.orderId) {
            this.setData({ orderId: options.orderId });
        }
        if (options.items) {
            try {
                const items = JSON.parse(decodeURIComponent(options.items));
                this.setData({ orderItems: items });
            } catch (e) {
                console.error("Parse items failed", e);
            }
        }
    },

    onTypeChange(event) {
        this.setData({
            type: event.detail,
        });
    },

    showReasonSheet() {
        this.setData({ showReason: true });
    },

    onCloseReason() {
        this.setData({ showReason: false });
    },

    onReasonItemClick(event) {
        const name = event.currentTarget.dataset.name;
        this.setData({
            reason: name,
            showReason: false
        });
    },

    onDescChange(event) {
        this.setData({ description: event.detail });
    },

    afterRead(event) {
        const { file } = event.detail;
        const { fileList } = this.data;
        
        wx.showLoading({ title: '上传中...' });
        
        wx.uploadFile({
            url: baseUrl + '/api/upload', 
            filePath: file.url,
            name: 'file',
            success: (res) => {
                wx.hideLoading();
                const data = JSON.parse(res.data);
                if (data.status === 200) {
                    fileList.push({ ...file, url: data.data.url });
                    this.setData({ fileList });
                } else {
                    wx.showToast({ title: '上传失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.hideLoading();
                wx.showToast({ title: '上传失败', icon: 'none' });
            }
        });
    },

    deleteImg(event) {
        const { index } = event.detail;
        const { fileList } = this.data;
        fileList.splice(index, 1);
        this.setData({ fileList });
    },

    async onSubmit() {
        const { orderId, type, reason, description, fileList } = this.data;
        
        if (!reason) {
            wx.showToast({ title: '请选择退款原因', icon: 'none' });
            return;
        }

        wx.showLoading({ title: '提交中...' });

        try {
            const res = await applyRefund({
                orderId,
                type,
                reason,
                description,
                images: fileList.map(f => f.url)
            });

            wx.hideLoading();

            if (res.data.status === 200) {
                wx.showToast({ title: '提交成功' });
                setTimeout(() => {
                    wx.navigateBack();
                }, 1500);
            } else {
                wx.showToast({ title: res.data.msg || '提交失败', icon: 'none' });
            }
        } catch (e) {
            wx.hideLoading();
            wx.showToast({ title: '网络请求失败', icon: 'none' });
        }
    }
});