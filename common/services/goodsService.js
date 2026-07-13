/**
 * 商品服务层
 * 替代 uniCloud 云函数 goodsInfoObj
 * 提供商品的增删改查功能
 */
import localDB from '@/common/db.js'

const COLLECTION = 'goods-info'

const goodsService = {
  /**
   * 添加商品
   * @param {Object} params - 商品信息 { goods_sn, goods_name, goods_price, goods_num, goods_notes }
   */
  async addGoods(params = {}) {
    try {
      const doc = {
        goods_sn: params.goods_sn || '',
        goods_name: params.goods_name,
        goods_price: Number(params.goods_price),
        goods_num: params.goods_num ? Number(params.goods_num) : 0,
        goods_notes: params.goods_notes || '',
        goods_thumb: params.goods_thumb || '',
        last_modify_date: Date.now()
      }
      const result = localDB.collection(COLLECTION).add(doc)
      return { code: 0, msg: '添加成功', data: result.data }
    } catch (e) {
      return { code: -2, msg: e.message }
    }
  },

  /**
   * 根据条形码查找商品
   * @param {String} goods_sn - 商品条形码
   */
  async findGoods(goods_sn) {
    try {
      const result = localDB.collection(COLLECTION)
        .where({ goods_sn: goods_sn })
        .limit(1)
        .get()

      if (result.data && result.data.length > 0) {
        return { code: 0, msg: '查询成功', data: result.data[0] }
      } else {
        return { code: -2, msg: '未找到相关商品', data: null }
      }
    } catch (e) {
      return { code: -2, msg: e.message }
    }
  },

  /**
   * 删除商品
   * @param {Object} params - { _id }
   */
  async removeGoods(params = {}) {
    try {
      const result = localDB.collection(COLLECTION).doc(params._id).remove()
      return result
    } catch (e) {
      return { code: -2, msg: e.message }
    }
  },

  /**
   * 更新商品信息
   * @param {Object} params - 商品完整信息（含 _id）
   */
  async updateGoods(params = {}) {
    try {
      if (isNaN(params.goods_price)) {
        return { code: -1, msg: '商品价格不合法' }
      }

      const id = params._id
      const updates = {
        goods_sn: params.goods_sn || '',
        goods_name: params.goods_name,
        goods_price: Number(params.goods_price),
        goods_num: params.goods_num ? Number(params.goods_num) : 0,
        goods_notes: params.goods_notes || '',
        goods_thumb: params.goods_thumb || '',
        last_modify_date: Date.now()
      }
      const result = localDB.collection(COLLECTION).doc(id).update(updates)
      return result
    } catch (e) {
      return { code: -2, msg: e.message }
    }
  },

  /**
   * 搜索商品
   * @param {Object} params - { keyword, page, pageSize }
   */
  async searchGoods(params = {}) {
    try {
      const { keyword, page = 1, pageSize = 10 } = params
      const skipAmount = (page - 1) * pageSize

      const allData = localDB.collection(COLLECTION)
        .orderBy('last_modify_date', 'desc')
        .get()

      // 内存中模糊搜索
      const filtered = allData.data.filter(item =>
        item.goods_name && item.goods_name.toLowerCase().includes(keyword.toLowerCase())
      )

      const paged = filtered.slice(skipAmount, skipAmount + pageSize)

      return { code: 0, msg: '搜索成功', data: paged }
    } catch (e) {
      return { code: -2, msg: e.message }
    }
  },

  /**
   * 获取商品列表（分页）
   * @param {Object} params - { page, pageSize }
   */
  async getGoodsList({ page = 1, pageSize = 20 } = {}) {
    try {
      const skipAmount = (page - 1) * pageSize
      const result = localDB.collection(COLLECTION)
        .orderBy('last_modify_date', 'desc')
        .skip(skipAmount)
        .limit(pageSize)
        .get()

      return { code: 0, msg: '获取成功', data: result.data }
    } catch (e) {
      return { code: -2, msg: '获取商品列表失败', error: e.message }
    }
  },

  /**
   * 获取所有商品（用于导出）
   */
  async getAllGoods() {
    try {
      const result = localDB.collection(COLLECTION)
        .orderBy('last_modify_date', 'desc')
        .limit(9999)
        .get()
      return result.data
    } catch (e) {
      return []
    }
  }
}

export default goodsService