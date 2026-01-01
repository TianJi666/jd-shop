const { request } = require("../utils/request.js")
const { login,baseUrl,banner,goods,hotSearch,search,goodsDetails,cart,addCart,delCart,category,buy,address } = require("./base")
/**
 * 网络请求方法
 */

/**
 * get banner data
 */
function getBanner(data){
    return request(baseUrl + banner,"GET",data)
}

/**
 * get goods list data
 */

function getGoods(data){
    return request(baseUrl + goods,"GET",data)
}

/**
 * hot search keywords
 */
function getHotSearch(data){
    return request(baseUrl + hotSearch,"GET",data)
}

/**
 * search 
 */
function getSearch(data){
    return request(baseUrl + search,"GET",data)
}

/**
 * goods details
 */
function getGoodsDetails(data){
    return request(baseUrl + goodsDetails,"GET",data) 
}

function getCart(){
    const token = wx.getStorageSync('token');
    return request(baseUrl + cart,"GET", { token })
}

function addGoodsCart(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + addCart,"GET", { ...data, token })
}

function delGoodsCart(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + delCart,"GET", { ...data, token })
}

function updateGoodsCart(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/cart/update","GET", { ...data, token })
}

function createOrder(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/order/create","POST", { ...data, token })
}

function payOrder(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/order/pay","POST", { ...data, token })
}

function shipOrder(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/order/ship","POST", { ...data, token })
}

/**
 * category
 */
function getCategory(data){
    return request(baseUrl + category,"GET",data) 
}

/**
 * buy
 */
function getBuy(data){
    return request(baseUrl + buy,"GET",data) 
}

function getLogin(data){
    return request(baseUrl + login,"POST",data) 
}

function getAddressList(){
    const token = wx.getStorageSync('token');
    return request(baseUrl + address, "GET", { token })
}

function addAddress(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + address, "POST", { ...data, token })
}

function updateAddress(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + address, "PUT", { ...data, token })
}

function deleteAddress(data){
    const token = wx.getStorageSync('token');
    return request(baseUrl + address, "DELETE", { ...data, token })
}

module.exports = {
    getBanner,
    getGoods,
    getHotSearch,
    getSearch,
    getGoodsDetails,
    getCart,
    addGoodsCart,
    delGoodsCart,
    updateGoodsCart,
    createOrder,
    payOrder,
    shipOrder,
    getCategory,
    getBuy,
    getLogin,
    getAddressList,
    addAddress,
    updateAddress,
    deleteAddress,
    
    // Favorites
    getFavoriteList,
    checkFavorite,
    addFavorite,
    deleteFavorite,
    
    // Reviews
    addReview,
    getGoodsReviews,
    
    // Order Process
    cancelOrder,
    getLogistics,
    
    // Refund
    applyRefund,
    auditRefund,
    getRefundList
}

// Reviews
function addReview(data) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/review/add", "POST", { ...data, token });
}

function getGoodsReviews(goodsId) {
    return request(baseUrl + "/api/review/goods", "GET", { goodsId });
}

// Refund
function applyRefund(data) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/order/refund/apply", "POST", { ...data, token });
}

function auditRefund(data) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/order/refund/audit", "POST", { ...data, token });
}

function getRefundList() {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/refund/list", "GET", { token });
}

// Order Process
function cancelOrder(orderId) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/order/cancel", "POST", { orderId, token });
}

function getLogistics(orderId) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/order/logistics", "GET", { orderId, token });
}
function getFavoriteList(type) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/favorite/list", "GET", { token, type });
}

function checkFavorite(type, targetId) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/favorite/check", "GET", { token, type, targetId });
}

function addFavorite(data) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/favorite/add", "POST", { ...data, token });
}

function deleteFavorite(data) {
    const token = wx.getStorageSync('token');
    return request(baseUrl + "/api/favorite/delete", "POST", { ...data, token });
}