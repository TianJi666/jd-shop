const { baseUrl } = require("../../api/base.js");

Page({
    data: {
        inputValue: '',
        messages: [],
        userInfo: {},
        scrollIntoView: '',
        timer: null
    },

    onLoad() {
        const userInfo = wx.getStorageSync('userInfo');
        this.setData({ userInfo });
        this.loadMessages();
        
        // Start polling
        this.data.timer = setInterval(() => {
            this.loadMessages(true);
        }, 3000);
    },

    onUnload() {
        if (this.data.timer) {
            clearInterval(this.data.timer);
        }
    },

    onInputChange(e) {
        // Handle both van-field (e.detail) and standard input (e.detail.value)
        const value = e.detail.value !== undefined ? e.detail.value : e.detail;
        this.setData({ inputValue: value });
    },

    loadMessages(silent = false) {
        const token = wx.getStorageSync('token');
        if (!token) return;

        if (!silent) wx.showLoading({ title: '加载中...' });

        wx.request({
            url: baseUrl + '/api/message/history',
            data: { token },
            success: (res) => {
                if (!silent) wx.hideLoading();
                if (res.data.status === 200) {
                    const msgs = res.data.data.map(msg => {
                        // Simple time formatting
                        const date = new Date(msg.createTime);
                        msg.timeFormatted = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
                        msg.showTime = true; // Optimize later to show time only periodically
                        return msg;
                    });
                    
                    // Only update if new messages
                    if (msgs.length > this.data.messages.length) {
                        this.setData({ 
                            messages: msgs,
                            scrollIntoView: 'scroll-bottom' // Scroll to bottom
                        });
                    }
                }
            },
            fail: () => {
                if (!silent) wx.hideLoading();
            }
        });
    },

    onSend() {
        const content = this.data.inputValue;
        if (!content.trim()) return;

        const token = wx.getStorageSync('token');
        
        this.setData({ inputValue: '' }); // Clear input immediately

        wx.request({
            url: baseUrl + '/api/message/send',
            method: 'POST',
            data: {
                token,
                content,
                type: 'text'
            },
            success: (res) => {
                if (res.data.status === 200) {
                    this.loadMessages(true); // Refresh immediately
                } else {
                    wx.showToast({ title: '发送失败', icon: 'none' });
                }
            }
        });
    },

    onChooseImage() {
        wx.chooseMedia({
            count: 1,
            mediaType: ['image'],
            sourceType: ['album', 'camera'],
            success: (res) => {
                const tempFilePath = res.tempFiles[0].tempFilePath;
                this.uploadImage(tempFilePath);
            }
        });
    },

    uploadImage(filePath) {
        wx.showLoading({ title: '发送图片中...' });
        const token = wx.getStorageSync('token');
        
        wx.uploadFile({
            url: baseUrl + '/api/upload',
            filePath: filePath,
            name: 'file',
            success: (res) => {
                const data = JSON.parse(res.data);
                if (data.status === 200) {
                    const imageUrl = data.data.url;
                    // Send image message
                    wx.request({
                        url: baseUrl + '/api/message/send',
                        method: 'POST',
                        data: {
                            token,
                            content: imageUrl,
                            type: 'image'
                        },
                        success: (sendRes) => {
                            wx.hideLoading();
                            if (sendRes.data.status === 200) {
                                this.loadMessages(true);
                            }
                        }
                    });
                } else {
                    wx.hideLoading();
                    wx.showToast({ title: '图片上传失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.hideLoading();
                wx.showToast({ title: '上传失败', icon: 'none' });
            }
        });
    },

    previewImage(e) {
        const src = e.currentTarget.dataset.src;
        wx.previewImage({
            urls: [src]
        });
    }
});