const { getAddressList, addAddress, updateAddress, deleteAddress } = require("../../api/index.js")

Page({
    data: {
        addressList: []
    },

    onShow() {
        this.loadAddressList();
    },

    async loadAddressList() {
        try {
            const res = await getAddressList();
            console.log('Address List Response:', res);
            if (res.data.status === 200) {
                this.setData({
                    addressList: res.data.data
                })
            }
        } catch (error) {
            console.error('Failed to load address list:', error);
            wx.showToast({ title: '加载失败', icon: 'none' });
        }
    },

    onAdd() {
        wx.navigateTo({
            url: '/pages/address-edit/address-edit',
        });
    },
    
    onEdit(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/address-edit/address-edit?id=${id}`,
        });
    },

    onSelect(e) {
        // 如果是从下单页跳转过来的，点击选择地址后返回
        const pages = getCurrentPages();
        const prevPage = pages[pages.length - 2];
        // 简单判断上一页是否是 buy 页面，或者通过 url 参数判断
        // 这里我们配合 buy.js 中的逻辑，将选中的地址存入 storage
        
        const id = e.currentTarget.dataset.id;
        const selected = this.data.addressList.find(item => item.id === id);
        
        if (selected) {
            wx.setStorageSync('selectedAddress', selected);
            wx.navigateBack();
        }
    },

    // 预留编辑/删除接口
    async onDelete(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '提示',
            content: '确定要删除该地址吗？',
            success: async (res) => {
                if (res.confirm) {
                    const apiRes = await deleteAddress({ id });
                    if (apiRes.data.status === 200) {
                        wx.showToast({ title: '删除成功' });
                        this.loadAddressList();
                    }
                }
            }
        })
    }
})