// 本地 API 请求工具 - 替代 uniCloud.importObject

const BASE_URL = 'http://localhost:3000/api'

function getUserId() {
  const info = uni.getStorageSync('uni-id-pages-userInfo')
  if (info) {
    try {
      const parsed = typeof info === 'string' ? JSON.parse(info) : info
      return parsed._id || 1
    } catch (e) {
      return 1
    }
  }
  return 1
}

function request(url, data = {}, method = 'POST') {
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + url,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'x-user-id': getUserId()
      },
      success: (res) => {
        resolve(res.data)
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

// 商品相关 API（替代 goodsInfoObj）
export const goodsApi = {
  findGoods(code) {
    return request('/goods/findGoods', { code })
  },
  addGoods(goods) {
    return request('/goods/addGoods', goods)
  },
  updateGoods(goods) {
    return request('/goods/updateGoods', goods)
  },
  removeGoods(data) {
    return request('/goods/removeGoods', data)
  },
  getGoodsList(params) {
    return request('/goods/getGoodsList', params)
  },
  searchGoods(params) {
    return request('/goods/searchGoods', params)
  }
}

// 导入导出相关 API（替代 goodsExportImport）
export const exportImportApi = {
  importGoods(jsonData) {
    return request('/goods/importGoods', { jsonData })
  },
  exportGoods() {
    return request('/goods/exportGoods')
  },
  checkLogin() {
    return request('/goods/checkLogin')
  }
}

// 用户相关 API（替代 uniCloud.database 用户操作）
export const userApi = {
  getInfo(userId) {
    return request(`/user/info?userId=${userId || getUserId()}`, {}, 'GET')
  },
  updateNickname(nickname, userId) {
    return request('/user/updateNickname', { nickname, userId })
  },
  uploadAvatar(filePath, userId) {
    return new Promise((resolve, reject) => {
      uni.uploadFile({
        url: BASE_URL + '/user/uploadAvatar',
        filePath,
        name: 'avatar',
        formData: {
          userId: userId || getUserId()
        },
        success: (res) => {
          resolve(JSON.parse(res.data))
        },
        fail: (err) => {
          reject(err)
        }
      })
    })
  }
}

// 反馈 API
export const feedbackApi = {
  add(data) {
    return request('/feedback/add', data)
  }
}

export default {
  goodsApi,
  exportImportApi,
  userApi,
  feedbackApi
}
