const { getLogin } = require("../../api/index.js")

Page({
    data: {
        userInfo: {},
        token: '', // 新增 token 状态
        list:[
            {
                text:"前端",
                icon:"like",
                color:"#ff0000"
            },
            {
                text:"Python",
                icon:"star",
                color:"#2a83fe"
            },
            {
                text:"Java",
                icon:"fire",
                color:"#fd6012"
            },
            {
                text:"大数据",
                icon:"gem",
                color:"#fd4d72"
            },
            {
                text:"人工智能",
                icon:"gift",
                color:"#00b478"
            },
            {
                text:"算法u",
                icon:"shop",
                color:"#fe391f"
            }
        ]
    },
    onShow() {
        // 每次显示页面时刷新 token 状态
        const token = wx.getStorageSync('token');
        const userInfo = wx.getStorageSync('userInfo');
        this.setData({
            token: token,
            userInfo: userInfo || {}
        });
    },
    onLoad(options) {
        // onLoad 可以保留用于初始化非动态数据
    },
    
    // 检查登录逻辑
    checkLogin(e) {
        if (!this.data.token) {
            wx.showToast({
                title: '请先登录',
                icon: 'none'
            });
            // 阻止跳转（如果是在 van-cell 上点击，组件内部可能已经处理跳转逻辑，这里只能提示）
            // 更好的方式是去掉 url 属性，改为 bind:click 处理跳转
        }
    },
    
    // 统一导航处理
    onNavigate(e) {
        if (!this.data.token) {
            wx.showToast({
                title: '请先登录',
                icon: 'none'
            });
            return;
        }
        const url = e.currentTarget.dataset.url;
        if (url) {
            wx.navigateTo({ url });
        }
    },
    
    getUserProfile() {
        this.setData({
            showLoginModal: true
        });
    },
    
    closeLoginModal() {
        this.setData({
            showLoginModal: false
        });
    },

    onChooseAvatar(e) {
        const { avatarUrl } = e.detail;
        this.setData({
            'tempUserInfo.avatarUrl': avatarUrl
        });
    },

    onNicknameChange(e) {
        const nickName = e.detail.value;
        this.setData({
            'tempUserInfo.nickName': nickName
        });
    },

    submitUserInfo() {
        const { avatarUrl, nickName } = this.data.tempUserInfo;
        
        if (!avatarUrl && !this.data.userInfo.avatarUrl) {
            wx.showToast({
                title: '请选择头像',
                icon: 'none'
            });
            return;
        }

        if (!nickName && !this.data.userInfo.nickName) {
            wx.showToast({
                title: '请填写昵称',
                icon: 'none'
            });
            return;
        }

        const userInfo = {
            avatarUrl: avatarUrl || this.data.userInfo.avatarUrl,
            nickName: nickName || this.data.userInfo.nickName
        };

        this.setData({
            userInfo: userInfo,
            showLoginModal: false
        });

        wx.setStorageSync('userInfo', userInfo);
        this.loginHandle();
    },

    loginHandle(){
        const { userInfo } = this.data; // Get current userInfo
        wx.login({
            success: (response) => {
                getLogin({ code: response.code, userInfo: userInfo }).then(res => {
                    if (res.data.status === 200) {
                        const token = res.data.data.token;
                        wx.setStorageSync('token', token);
                        wx.setStorageSync('openid', res.data.data.openid);
                        this.setData({
                            token: token
                        });
                        wx.showToast({ title: '登录成功' });
                    } else {
                        wx.showToast({ title: '登录失败', icon: 'none' });
                    }
                }).catch(err => {
                    console.error(err);
                    wx.showToast({ title: '网络错误', icon: 'none' });
                })
            },
            fail(err){
                console.log(err);
            }
        })
    }
})