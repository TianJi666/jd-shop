
let requestCount = 0;

/**
 * 
 * 分包使用：https://developers.weixin.qq.com/miniprogram/dev/framework/subpackages/basic.html
 * 
 * @param {string} url 
 * @param {GET|POST} method 
 * @param {string/object/ArrayBuffer} data 
 */
function request(url,method,data) {
    if (requestCount === 0) {
        wx.showLoading({
          title: '加载数据...',
          mask:true
        })
    }
    requestCount++;

    const promise = new Promise((resolve, reject) => {
        wx.request({
            url: url,
            method:method,
            data:data,
            header: {
                'Content-Type': 'application/json'
            },
            success(res){
                resolve(res)
            },
            fail(err){
                reject(err)
            },
            complete(){
                requestCount--;
                if (requestCount === 0) {
                    wx.hideLoading()
                }
            }
        })
    })

    return promise;
}

module.exports = {
    request
}
