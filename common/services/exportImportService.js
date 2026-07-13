/**
 * 导入导出服务层
 * 替代 uniCloud 云函数 goodsExportImport
 * 使用本地文件系统进行 Excel 导入导出
 */
import goodsService from './goodsService.js'
import * as XLSX from 'xlsx'

const exportImportService = {
  /**
   * 检查登录状态（本地模式始终返回已登录）
   */
  async checkLogin() {
    return { code: 200, msg: '已登录' }
  },

  /**
   * 导出商品数据为 Excel，保存到本地并返回文件路径
   */
  async exportGoods() {
    try {
      const allGoods = await goodsService.getAllGoods()

      if (allGoods.length === 0) {
        return { code: 500, message: '没有可导出的数据' }
      }

      const exportData = allGoods.map(goods => ({
        '商品条形码': goods.goods_sn || '',
        '商品名称': goods.goods_name,
        '商品价格': goods.goods_price,
        '商品数量': goods.goods_num || 0,
        '商品备注': goods.goods_notes || '',
        '修改时间': goods.last_modify_date
          ? new Date(goods.last_modify_date).toLocaleDateString('zh-CN')
          : ''
      }))

      // 创建工作簿
      const worksheet = XLSX.utils.json_to_sheet(exportData)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Goods')

      // 生成 Excel 文件的二进制数据
      const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })

      // 保存到本地文件系统
      const fileName = `goods_export_${Date.now()}.xlsx`
      const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`

      const fs = wx.getFileSystemManager()
      fs.writeFileSync(filePath, wbout, 'binary')

      return {
        code: 200,
        message: '导出成功',
        filePath: filePath,
        fileName: fileName
      }
    } catch (e) {
      console.error('导出失败:', e)
      return { code: 500, message: '数据导出失败', error: e }
    }
  },

  /**
   * 导入 Excel 数据到商品库
   * @param {Array} data - 二维数组格式的 Excel 数据
   */
  async importGoods(data) {
    try {
      for (const item of data) {
        const goods = {
          goods_sn: item[0] ? String(item[0]) : '',
          goods_name: String(item[1]),
          goods_price: Number(item[2]),
          goods_num: item[3] ? Number(item[3]) : 0,
          goods_notes: item[4] ? String(item[4]) : ''
        }

        // 查找是否已存在（先按条形码，再按名称）
        const allGoods = await goodsService.getAllGoods()
        let existing = null

        if (goods.goods_sn) {
          existing = allGoods.find(g => g.goods_sn === goods.goods_sn)
        }
        if (!existing) {
          existing = allGoods.find(g => g.goods_name === goods.goods_name)
        }

        if (existing) {
          // 更新
          await goodsService.updateGoods({ ...goods, _id: existing._id })
        } else {
          // 新增
          await goodsService.addGoods(goods)
        }
      }

      return { code: 200, message: '数据导入成功' }
    } catch (e) {
      console.error('导入失败:', e)
      return { code: 500, message: '数据导入失败', error: e }
    }
  }
}

export default exportImportService