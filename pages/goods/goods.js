const { getSearch } = require("../../api/index.js")

Page({

    /**
     * 页面的初始数据
     */
    data: {
        goodsData:[],
        search: "",
        active: "default",
        page: 1,
        hasMore: true,
        isLoading: false
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
        if (options.search) {
            this.setData({
                search: options.search
            })
            this.getGoodsList(true);
        }
    },

    // 下拉刷新
    onPullDownRefresh() {
        this.setData({ page: 1, hasMore: true });
        this.getGoodsList(true);
    },

    // 上拉加载更多
    onReachBottom() {
        if (this.data.hasMore && !this.data.isLoading) {
            this.setData({ page: this.data.page + 1 });
            this.getGoodsList(false);
        }
    },

    getGoodsList(reset = false) {
        if (this.data.isLoading) return;
        
        this.setData({ isLoading: true });
        if (reset) {
            wx.showLoading({ title: '加载中...' });
        } else {
            wx.showLoading({ title: '加载更多...' });
        }

        // 注意：getSearch 接口需要后端支持分页，目前 mock 数据不支持
        // 我们模拟分页：如果 page > 1，就返回同样的数据（或者为空）
        // 理想情况下应该是: getSearch({ search: ..., page: this.data.page })
        
        getSearch({ search: this.data.search, page: this.data.page }).then(res => {
            wx.hideLoading();
            wx.stopPullDownRefresh();
            this.setData({ isLoading: false });

            if (res.data.status === 200) {
                let list = res.data.data;
                
                // 模拟：如果是第 3 页以后，就没有数据了
                if (this.data.page > 3) {
                    list = [];
                }

                if (reset) {
                    this.setData({ goodsData: list, hasMore: list.length > 0 });
                } else {
                    this.setData({ 
                        goodsData: [...this.data.goodsData, ...list],
                        hasMore: list.length > 0
                    });
                }
                
                // 如果是 reset，重新排序（如果是追加，排序逻辑会比较复杂，这里简化处理，只对新数据排序或重置排序）
                if (this.data.active !== 'default') {
                    this.sortList(); 
                }
            } else {
                if (reset) {
                    this.setData({ goodsData: [], hasMore: false });
                    wx.showToast({ title: res.data.msg || '暂无数据', icon: 'none' });
                }
            }
        }).catch(() => {
            wx.hideLoading();
            wx.stopPullDownRefresh();
            this.setData({ isLoading: false });
        })
    },

    onTabChange(event) {
        this.setData({
            active: event.detail.name
        })
        this.sortList();
    },

    sortList(list) {
        let _list = list || this.data.goodsData;
        // 浅拷贝防止修改原数组顺序导致无法恢复（虽然这里每次都重新排序，但如果是default可能需要原始顺序，目前后端没有返回原始顺序索引，暂且认为default就是不处理或者按照id排序，这里简单处理，default不做额外排序，但因为已经排过了，所以可能回不去。更严谨的做法是保存一份 rawData）
        // 为了简单，如果是 default，我们重新请求一次或者保存一份 rawData。
        // 这里我选择保存一份 rawGoodsData
        
        if (list) {
             this.data.rawGoodsData = JSON.parse(JSON.stringify(list));
        }
        
        // 每次排序都基于 rawGoodsData 的副本
        let sortTarget = JSON.parse(JSON.stringify(this.data.rawGoodsData || _list));

        if (this.data.active === 'price-asc') {
            sortTarget.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        } else if (this.data.active === 'price-desc') {
            sortTarget.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
        }
        
        this.setData({
            goodsData: sortTarget
        })
    }
})