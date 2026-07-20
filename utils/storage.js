/**
 * 本地数据存储服务 - 替代 uniCloud 云端操作
 * 使用 uni.setStorageSync / uni.getStorageSync 实现本地持久化
 */

// 存储键名常量
const KEYS = {
  GOODS: 'local_goods_list',
  USER: 'local_user_info',
  FEEDBACK: 'local_feedback_list'
}

// 生成唯一 ID
function generateId() {
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10)
}

// 获取所有商品
function getGoodsList() {
  try {
    const data = uni.getStorageSync(KEYS.GOODS)
    return data ? JSON.parse(data) : []
  } catch (e) {
    console.error('读取商品列表失败:', e)
    return []
  }
}

// 保存商品列表
function saveGoodsList(list) {
  try {
    uni.setStorageSync(KEYS.GOODS, JSON.stringify(list))
  } catch (e) {
    console.error('保存商品列表失败:', e)
    throw e
  }
}

// 获取用户信息
function getUserInfo() {
  try {
    const data = uni.getStorageSync(KEYS.USER)
    return data ? JSON.parse(data) : null
  } catch (e) {
    console.error('读取用户信息失败:', e)
    return null
  }
}

// 保存用户信息
function saveUserInfo(info) {
  try {
    uni.setStorageSync(KEYS.USER, JSON.stringify(info))
  } catch (e) {
    console.error('保存用户信息失败:', e)
    throw e
  }
}

// 获取反馈列表
function getFeedbackList() {
  try {
    const data = uni.getStorageSync(KEYS.FEEDBACK)
    return data ? JSON.parse(data) : []
  } catch (e) {
    console.error('读取反馈列表失败:', e)
    return []
  }
}

// 保存反馈列表
function saveFeedbackList(list) {
  try {
    uni.setStorageSync(KEYS.FEEDBACK, JSON.stringify(list))
  } catch (e) {
    console.error('保存反馈列表失败:', e)
    throw e
  }
}

// ========== 商品 CRUD 操作 ==========

/**
 * 根据条形码查找商品
 */
function findGoodsBySn(sn) {
  const list = getGoodsList()
  const goods = list.find(item => item.goods_sn === sn)
  return goods || null
}

/**
 * 添加商品
 */
function addGoods(goodsData) {
  const list = getGoodsList()
  const newGoods = {
    _id: generateId(),
    goods_sn: goodsData.goods_sn || '',
    goods_name: goodsData.goods_name || '',
    goods_price: parseFloat(goodsData.goods_price) || 0,
    goods_num: goodsData.goods_num ? parseFloat(goodsData.goods_num) : '',
    goods_notes: goodsData.goods_notes || '',
    last_modify_date: Date.now(),
    create_date: Date.now()
  }
  list.unshift(newGoods)
  saveGoodsList(list)
  return newGoods
}

/**
 * 更新商品
 */
function updateGoods(goodsData) {
  const list = getGoodsList()
  const index = list.findIndex(item => item._id === goodsData._id)
  if (index === -1) {
    throw new Error('商品不存在')
  }
  list[index] = {
    ...list[index],
    goods_sn: goodsData.goods_sn || list[index].goods_sn,
    goods_name: goodsData.goods_name || list[index].goods_name,
    goods_price: parseFloat(goodsData.goods_price) || list[index].goods_price,
    goods_num: goodsData.goods_num !== undefined && goodsData.goods_num !== '' ? parseFloat(goodsData.goods_num) : list[index].goods_num,
    goods_notes: goodsData.goods_notes !== undefined ? goodsData.goods_notes : list[index].goods_notes,
    last_modify_date: Date.now()
  }
  saveGoodsList(list)
  return list[index]
}

/**
 * 删除商品
 */
function removeGoods(id) {
  const list = getGoodsList()
  const newList = list.filter(item => item._id !== id)
  saveGoodsList(newList)
  return true
}

/**
 * 分页获取商品列表
 */
function getGoodsPage(page, pageSize) {
  const list = getGoodsList()
  const start = (page - 1) * pageSize
  const end = start + pageSize
  return list.slice(start, end)
}

/**
 * 搜索商品
 */
function searchGoods(keyword, page, pageSize) {
  const list = getGoodsList()
  const filtered = list.filter(item => {
    return item.goods_name && item.goods_name.toLowerCase().includes(keyword.toLowerCase())
  })
  const start = (page - 1) * pageSize
  const end = start + pageSize
  return filtered.slice(start, end)
}

/**
 * 批量导入商品
 */
function importGoodsBatch(goodsArray) {
  const list = getGoodsList()
  let addedCount = 0
  let updatedCount = 0

  goodsArray.forEach(row => {
    const sn = row[0] || ''
    const name = row[1] || ''
    const price = parseFloat(row[2]) || 0
    const num = row[3] !== undefined && row[3] !== '' ? parseFloat(row[3]) : ''
    const notes = row[4] || ''

    if (!name) return

    // 先按条形码查重
    let existing = null
    if (sn) {
      existing = list.find(item => item.goods_sn === sn)
    }
    // 再按名称查重
    if (!existing) {
      existing = list.find(item => item.goods_name === name)
    }

    if (existing) {
      // 覆盖更新
      existing.goods_sn = sn || existing.goods_sn
      existing.goods_name = name
      existing.goods_price = price
      existing.goods_num = num !== '' ? num : existing.goods_num
      existing.goods_notes = notes
      existing.last_modify_date = Date.now()
      updatedCount++
    } else {
      // 新增
      list.unshift({
        _id: generateId(),
        goods_sn: sn,
        goods_name: name,
        goods_price: price,
        goods_num: num,
        goods_notes: notes,
        last_modify_date: Date.now(),
        create_date: Date.now()
      })
      addedCount++
    }
  })

  saveGoodsList(list)
  return { addedCount, updatedCount }
}

/**
 * 导出所有商品为数组
 */
function exportGoodsArray() {
  const list = getGoodsList()
  return list.map(item => [
    item.goods_sn || '',
    item.goods_name || '',
    item.goods_price || 0,
    item.goods_num || '',
    item.goods_notes || ''
  ])
}

// ========== 用户操作 ==========

/**
 * 确保用户已初始化
 */
function ensureUser() {
  let user = getUserInfo()
  if (!user) {
    user = {
      _id: generateId(),
      nickname: '用户',
      avatar_file: '',
      create_date: Date.now()
    }
    saveUserInfo(user)
  }
  return user
}

/**
 * 更新用户昵称
 */
function updateNickname(nickname) {
  let user = ensureUser()
  user.nickname = nickname
  saveUserInfo(user)
  return user
}

/**
 * 更新用户头像
 */
function updateAvatar(avatarPath) {
  let user = ensureUser()
  user.avatar_file = avatarPath
  saveUserInfo(user)
  return user
}

// ========== 反馈操作 ==========

/**
 * 添加反馈
 */
function addFeedback(content, mobile, userId) {
  const list = getFeedbackList()
  list.push({
    _id: generateId(),
    user_id: userId,
    content: content,
    mobile: mobile,
    create_date: Date.now()
  })
  saveFeedbackList(list)
  return true
}

export {
  KEYS,
  getGoodsList,
  saveGoodsList,
  getUserInfo,
  saveUserInfo,
  getFeedbackList,
  saveFeedbackList,
  findGoodsBySn,
  addGoods,
  updateGoods,
  removeGoods,
  getGoodsPage,
  searchGoods,
  importGoodsBatch,
  exportGoodsArray,
  ensureUser,
  updateNickname,
  updateAvatar,
  addFeedback
}