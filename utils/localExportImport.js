// 本地 Excel 导入导出工具（替代 goodsExportImport 云对象）
// 使用 xlsx 库在本地生成/解析 Excel 文件
// App 端使用 uni.getFileSystemManager + uni.saveFile 持久化到本地文件系统

import * as XLSX from 'xlsx'
import { getCurrentUserId } from './localUser.js'
import { goodsInfoObj } from './localdb.js'

const GOODS_STORAGE_KEY = 'local-goods-db'

// 读取当前用户全部商品（不分页）
function readAllMyGoods() {
	const uid = getCurrentUserId()
	if (!uid) return []
	const all = uni.getStorageSync(GOODS_STORAGE_KEY) || []
	return all.filter(item => item.user_id === uid)
}

// 写入当前用户全部商品
function writeAllMyGoods(myList) {
	const uid = getCurrentUserId()
	const all = uni.getStorageSync(GOODS_STORAGE_KEY) || []
	const others = all.filter(item => item.user_id !== uid)
	uni.setStorageSync(GOODS_STORAGE_KEY, [...others, ...myList])
}

function genId() {
	return 'local_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10)
}

// 本地导出导入云对象（接口与 goodsExportImport 一致）
export const goodsExportImport = {
	// 检查登录状态
	async checkLogin() {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		return { code: 200 }
	},

	// 导出商品到 Excel 文件（保存到 App 本地文档目录）
	async exportGoods() {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		try {
			const allData = readAllMyGoods()

			const header = ['商品条形码', '商品名称', '商品价格', '商品数量', '商品备注', '修改时间']
			const rows = allData.map(goods => {
				const date = new Date(goods.last_modify_date || Date.now())
				const year = date.getFullYear()
				const month = String(date.getMonth() + 1).padStart(2, '0')
				const day = String(date.getDate()).padStart(2, '0')
				return [
					goods.goods_sn || '',
					goods.goods_name || '',
					goods.goods_price || 0,
					goods.goods_num !== undefined && goods.goods_num !== '' ? goods.goods_num : '',
					goods.goods_notes || '',
					`${year}-${month}-${day}`
				]
			})
			const aoa = [header, ...rows]
			const worksheet = XLSX.utils.aoa_to_sheet(aoa)
			const workbook = XLSX.utils.book_new()
			XLSX.utils.book_append_sheet(workbook, worksheet, 'Goods')

			// 生成二进制
			const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
			const uint8 = new Uint8Array(wbout)

			// 保存到本地文件系统（App 端 / H5 端兼容处理）
			const fileName = `goods_export_${Date.now()}.xlsx`
			const filePath = await saveLocalFile(fileName, uint8)

			return {
				code: 200,
				downloadUrl: filePath,
				filePath: filePath
			}
		} catch (e) {
			console.error('导出失败:', e)
			return { code: 500, message: '数据导出失败', error: e.message || String(e) }
		}
	},

	// 导入商品（接收二维数组数据，与原云对象入参格式一致）
	async importGoods(data) {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		try {
			if (!Array.isArray(data) || data.length === 0) {
				return { code: 500, message: '导入数据为空' }
			}
			const list = readAllMyGoods()
			const res = []

			for (const item of data) {
				const goods = {
					goods_sn: item[0] ? String(item[0]) : '',
					goods_name: String(item[1] || ''),
					goods_price: Number(item[2]) || 0,
					goods_num: item[3] !== undefined && item[3] !== '' && item[3] !== null ? Number(item[3]) : '',
					goods_notes: item[4] ? String(item[4]) : '',
					last_modify_date: Date.now()
				}

				// 查重：先按条形码，再按名称
				let existingIndex = -1
				if (goods.goods_sn) {
					existingIndex = list.findIndex(g => g.goods_sn === goods.goods_sn)
				}
				if (existingIndex === -1) {
					existingIndex = list.findIndex(g => g.goods_name === goods.goods_name)
				}

				if (existingIndex !== -1) {
					// 更新
					list[existingIndex] = {
						...list[existingIndex],
						...goods,
						_id: list[existingIndex]._id,
						user_id: list[existingIndex].user_id
					}
					res.push({ updated: 1 })
				} else {
					// 新增
					list.push({
						_id: genId(),
						user_id: uid,
						...goods,
						create_date: Date.now()
					})
					res.push({ added: 1 })
				}
			}

			writeAllMyGoods(list)
			return { code: 200, message: '数据导入成功', res }
		} catch (e) {
			console.error('导入失败:', e)
			return { code: 500, message: '数据导入失败', error: e.message || String(e) }
		}
	}
}

// 跨平台保存文件，返回文件路径
function saveLocalFile(fileName, uint8) {
	return new Promise((resolve, reject) => {
		// #ifdef APP-PLUS
		try {
			// App 端：写入到 _doc 目录
			const dirPath = '_doc/exportfile/'
			plus.io.requestFileSystem(plus.io.PRIVATE_DOC, fs => {
				fs.root.getDirectory('exportfile', { create: true }, dir => {
					dir.getFile(fileName, { create: true }, file => {
						file.createWriter(writer => {
							writer.onwriteend = e => {
								resolve(file.fullPath)
							}
							writer.onerror = e => reject(e)
							// 写入二进制
							const blob = new Blob([uint8], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
							writer.write(blob)
						}, e => reject(e))
					}, e => reject(e))
				}, e => reject(e))
			}, e => reject(e))
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifdef H5
		try {
			// H5 端：生成 blob URL
			const blob = new Blob([uint8], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
			const url = URL.createObjectURL(blob)
			resolve(url)
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifdef MP-WEIXIN || MP-ALIPAY || MP-BAIDU || MP-TOUTIAO || MP-QQ
		try {
			const fs = uni.getFileSystemManager ? uni.getFileSystemManager() : (wx && wx.getFileSystemManager ? wx.getFileSystemManager() : null)
			if (!fs) {
				reject(new Error('当前环境不支持文件系统操作'))
				return
			}
			const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
			fs.writeFile({
				filePath,
				data: uint8.buffer,
				encoding: 'binary',
				success: () => resolve(filePath),
				fail: e => reject(e)
			})
		} catch (e) {
			reject(e)
		}
		// #endif
	})
}

export default goodsExportImport
