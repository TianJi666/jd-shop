const { getHotSearch,getSearch } = require("../../api/index.js")

Page({
    /**
     * 页面的初始数据
     */
    data: {
        search:"",
        hotSearch:[],
        historySearch: [],
        value:"",
        goodsData:[]
    },
    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
        // 加载历史记录
        const history = wx.getStorageSync('searchHistory') || [];
        this.setData({
            historySearch: history
        });

        getHotSearch().then(res =>{
            this.setData({
                hotSearch:res.data.data.result
            })
        })
    },
    // 内容改变
    onChange(e){
        this.setData({
            value:e.detail
        })
    },

    // 实现搜索
    onSearch(){
        this.http(this.data.value)
    },
    onSearchCliclk(){
        this.http(this.data.value)
    },
    
    // 点击关键词（热门或历史）
    clickKeyword(e) {
        this.http(e.currentTarget.dataset.keyword);
    },

    // 清空历史
    clearHistory() {
        wx.showModal({
            title: '提示',
            content: '确认清空搜索历史吗？',
            success: (res) => {
                if (res.confirm) {
                    this.setData({ historySearch: [] });
                    wx.removeStorageSync('searchHistory');
                }
            }
        })
    },

    http(search){
        if(!search) return;
        
        // 保存历史记录
        let history = this.data.historySearch;
        // 删除已存在的相同关键词
        const index = history.indexOf(search);
        if (index !== -1) {
            history.splice(index, 1);
        }
        // 添加到头部
        history.unshift(search);
        // 限制长度
        if (history.length > 10) {
            history.pop();
        }
        
        this.setData({ historySearch: history });
        wx.setStorageSync('searchHistory', history);

        wx.navigateTo({
            url: '/pages/goods/goods?search=' + search,
        })
    }
})