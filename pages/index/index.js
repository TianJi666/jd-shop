const { getBanner,getGoods } = require("../../api/index.js")

Page({
    data: {
        value: "",
        swiperOptions:{
            indicatorDots:true,
            autoplay:true,
            interval:3000,
            duration:1000,
            swiperData:[]
        },
        navData:[
            {
                text:"手机",
                icon:"phone-o",
                color:"#ff0000"
            },
            {
                text:"耳机",
                icon:"music-o",
                color:"#ff0000"
            },
            {
                text:"手表",
                icon:"clock-o",
                color:"#ff0000"
            },
            {
                text:"电脑",
                icon:"desktop-o",
                color:"#ff0000"
            },
            {
                text:"平板",
                icon:"tv-o",
                color:"#ff0000"
            },
            {
                text:"相机",
                icon:"photo-o",
                color:"#ff0000"
            },
            {
                text:"配件",
                icon:"bag-o",
                color:"#ff0000"
            },
            {
                text:"全部",
                icon:"apps-o",
                color:"#ff0000"
            }
        ],
        page:1,
        goodsData:[]
    },
    onLoad() {
        getBanner().then(res =>{
            this.setData({
                indicatorDots:true,
                autoplay:true,
                interval:3000,
                duration:1000,
                swiperData:res.data.data.result
            })
        })
        this.http(this.data.page)
    },
    http(page){
        getGoods({page}).then(res =>{
            if(!res.data.msg){
                // 如果是第一页，直接覆盖；如果是翻页，则追加
                if (page === 1) {
                    this.setData({
                        goodsData: res.data.data.result
                    })
                } else {
                    this.setData({
                        goodsData:this.data.goodsData.concat(res.data.data.result)
                    })
                }
            }else{
                // 给出用户提示
                wx.showToast({
                  title: res.data.msg,
                  icon:"success",
                  duration:2000
                })
            }
        })
    },
    onReachBottom(){
        // 更改页码
        this.setData({
            page:this.data.page += 1
        })
        this.http(this.data.page)
    },
    /**
     * 点击搜索框获取焦点
     */
    clickSearch(){
        wx.navigateTo({
          url: '/pages/search/search',
        })
    },
    onNavClick(e) {
        const search = e.currentTarget.dataset.search;
        wx.navigateTo({
            url: '/pages/goods/goods?search=' + search,
        })
    }
})