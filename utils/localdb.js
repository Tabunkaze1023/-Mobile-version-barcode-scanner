// 本地商品数据库工具（替代 goodsInfoObj 云对象）
// 使用 uni.setStorageSync / uni.getStorageSync 持久化到本地
// 数据结构与原云数据库 goods-info 表保持一致

import { getCurrentUserId } from './localUser.js'

const STORAGE_KEY = 'local-goods-db'

// 读取全部商品（当前用户）
function readAll() {
	const list = uni.getStorageSync(STORAGE_KEY) || []
	const uid = getCurrentUserId()
	return list.filter(item => item.user_id === uid)
}

// 写入全部商品（仅当前用户，保留其他用户数据）
function writeAll(myList) {
	const all = uni.getStorageSync(STORAGE_KEY) || []
	const uid = getCurrentUserId()
	const others = all.filter(item => item.user_id !== uid)
	uni.setStorageSync(STORAGE_KEY, [...others, ...myList])
}

// 生成唯一 id
function genId() {
	return 'local_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10)
}

// 本地商品云对象（接口与 goodsInfoObj 一致）
export const goodsInfoObj = {
	// 增加商品信息
	async addGoods(params = {}) {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		const list = readAll()
		const now = Date.now()
		const record = {
			_id: genId(),
			user_id: uid,
			goods_sn: params.goods_sn || '',
			goods_name: params.goods_name || '',
			goods_price: Number(params.goods_price) || 0,
			goods_num: params.goods_num !== undefined && params.goods_num !== '' ? Number(params.goods_num) : '',
			goods_notes: params.goods_notes || '',
			goods_thumb: params.goods_thumb || '',
			last_modify_date: now,
			create_date: now
		}
		list.push(record)
		writeAll(list)
		return { code: 0, msg: '添加成功', data: record }
	},

	// 查找用户是否有这个商品（按条形码）
	async findGoods(goods_sn) {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		const list = readAll()
		const found = list.find(item => item.goods_sn === goods_sn)
		if (found) {
			return { code: 0, msg: '查询成功', data: found }
		} else {
			return { code: -2, msg: '未找到相关商品', data: null }
		}
	},

	// 删除商品信息
	async removeGoods(params = {}) {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		let list = readAll()
		const before = list.length
		list = list.filter(item => item._id !== params._id)
		writeAll(list)
		return { code: 0, msg: '删除成功', deleted: before - list.length }
	},

	// 修改商品信息
	async updateGoods(params = {}) {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		if (params.goods_price !== undefined && isNaN(Number(params.goods_price))) {
			return { code: -1, msg: '商品价格不合法' }
		}
		const list = readAll()
		const idx = list.findIndex(item => item._id === params._id)
		if (idx === -1) {
			return { code: -2, msg: '未找到商品' }
		}
		const id = params._id
		delete params._id
		list[idx] = {
			...list[idx],
			...params,
			goods_price: params.goods_price !== undefined ? Number(params.goods_price) : list[idx].goods_price,
			last_modify_date: Date.now()
		}
		writeAll(list)
		return { code: 0, msg: '更新成功', updated: 1 }
	},

	// 搜索商品
	async searchGoods(params = {}) {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		const { keyword, page = 1, pageSize = 10 } = params
		const list = readAll()
		const lowerKey = String(keyword || '').toLowerCase()
		const filtered = list
			.filter(item => (item.goods_name || '').toLowerCase().includes(lowerKey))
			.sort((a, b) => (b.last_modify_date || 0) - (a.last_modify_date || 0))
		const skip = (page - 1) * pageSize
		const data = filtered.slice(skip, skip + pageSize)
		return { code: 0, msg: '搜索成功', data }
	},

	// 获取商品列表（分页）
	async getGoodsList({ page = 1, pageSize = 20 } = {}) {
		const uid = getCurrentUserId()
		if (!uid) {
			return { code: -1, msg: '用户未登录' }
		}
		try {
			const list = readAll()
				.sort((a, b) => (b.last_modify_date || 0) - (a.last_modify_date || 0))
			const skip = (page - 1) * pageSize
			const data = list.slice(skip, skip + pageSize)
			return { code: 0, msg: '获取成功', data }
		} catch (error) {
			console.error('获取商品列表失败:', error)
			return { code: -2, msg: '获取商品列表失败', error: error.message }
		}
	}
}

export default goodsInfoObj
