/**
 * 存储接口地址
 */
module.exports = {
    baseUrl:"http://10.245.206.42:3001",   // 本地后台地址
    banner:"/api/banner",                 // 轮播图
    goods:"/api/goods",                   // 商品列表
    hotSearch:"/api/keywords",            // 热门搜索
    search:"/api/goods/search",           // 搜索
    goodsDetails:"/api/goods/details",    // 商品详情
    cart:"/api/cart",                     // 购物车查询
    addCart:"/api/cart/add",              // 添加购物车
    delCart:"/api/cart/del",              // 删除购物车
    category:"/api/category",             // 分类
    buy:"/api/buy",                       // 购买
    login:"/api/login",                   // 登录
    address: "/api/address",              // 地址管理
    favorite: "/api/favorite",            // 收藏夹
    review: "/api/review",                // 评价
    orderCancel: "/api/order/cancel",     // 取消订单
    orderLogistics: "/api/order/logistics",// 物流
}