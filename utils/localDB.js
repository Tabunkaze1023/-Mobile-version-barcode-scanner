// 本地数据层 - 替代 uniCloud 云对象
// 使用 uni.storage 实现商品数据的本地持久化，无需云端服务
// 接口与原 goodsInfoObj / goodsExportImport 云对象保持一致，便于页面无感切换

const STORAGE_KEY_GOODS = 'local_goods_list'
const STORAGE_KEY_USER = 'local_user_info'
const STORAGE_KEY_FEEDBACK = 'local_feedback_list'

// ============ 工具方法 ============
function getGoodsList() {
	try {
		return uni.getStorageSync(STORAGE_KEY_GOODS) || []
	} catch (e) {
		return []
	}
}

function saveGoodsList(list) {
	try {
		uni.setStorageSync(STORAGE_KEY_GOODS, list)
	} catch (e) {
		console.error('保存商品数据失败', e)
	}
}

function genId() {
	return 'g_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)
}

// ============ 本地用户管理 ============
export function getLocalUser() {
	try {
		const user = uni.getStorageSync(STORAGE_KEY_USER)
		if (user && user._id) return user
	} catch (e) {}
	return null
}

export function setLocalUser(user) {
	uni.setStorageSync(STORAGE_KEY_USER, user)
	// 同步到 uni-id-pages-userInfo，兼容 my.vue 等读取逻辑
	try {
		uni.setStorageSync('uni-id-pages-userInfo', user)
	} catch (e) {}
}

export function updateLocalUser(patch) {
	const user = getLocalUser() || {}
	const next = Object.assign({}, user, patch)
	setLocalUser(next)
	return next
}

// 首次启动时自动创建本地用户，避免登录态相关检查报错
export function ensureLocalUser() {
	let user = getLocalUser()
	if (!user) {
		user = {
			_id: 'local_' + Date.now(),
			nickname: '本地用户',
			avatar_file: '',
			username: 'local',
			register_date: Date.now()
		}
		setLocalUser(user)
	}
	return user
}

// ============ goodsInfoObj 本地实现 ============
export const goodsInfoObj = {
	// 增加商品
	async addGoods(params = {}) {
		const user = ensureLocalUser()
		const list = getGoodsList()
		const newGoods = Object.assign({}, params, {
			_id: genId(),
			user_id: user._id,
			last_modify_date: Date.now()
		})
		// 新商品插入到头部，便于列表按时间倒序展示
		list.unshift(newGoods)
		saveGoodsList(list)
		return {
			code: 0,
			msg: '添加成功',
			id: newGoods._id
		}
	},

	// 按条形码查找当前用户的商品
	async findGoods(goods_sn) {
		const user = ensureLocalUser()
		const list = getGoodsList()
		const found = list.find(g => g.goods_sn === goods_sn && g.user_id === user._id)
		if (found) {
			return { code: 0, msg: '查询成功', data: found }
		}
		return { code: -2, msg: '未找到相关商品', data: null }
	},

	// 删除商品
	async removeGoods(params = {}) {
		const list = getGoodsList()
		const idx = list.findIndex(g => g._id === params._id)
		if (idx >= 0) {
			list.splice(idx, 1)
			saveGoodsList(list)
			return { code: 0, msg: '删除成功' }
		}
		return { code: -2, msg: '未找到商品' }
	},

	// 修改商品
	async updateGoods(params = {}) {
		const list = getGoodsList()
		const idx = list.findIndex(g => g._id === params._id)
		if (idx >= 0) {
			const id = params._id
			delete params._id
			list[idx] = Object.assign({}, list[idx], params, {
				goods_price: Number(params.goods_price),
				last_modify_date: Date.now()
			})
			saveGoodsList(list)
			return { code: 0, msg: '更新成功' }
		}
		return { code: -2, msg: '未找到商品' }
	},

	// 按名称搜索商品
	async searchGoods(params = {}) {
		const user = ensureLocalUser()
		const { keyword, page = 1, pageSize = 10 } = params
		const list = getGoodsList()
		const kw = (keyword || '').toLowerCase()
		const filtered = list.filter(g =>
			g.user_id === user._id &&
			g.goods_name &&
			g.goods_name.toLowerCase().indexOf(kw) !== -1
		)
		filtered.sort((a, b) => (b.last_modify_date || 0) - (a.last_modify_date || 0))
		const start = (page - 1) * pageSize
		const data = filtered.slice(start, start + pageSize)
		return { code: 0, msg: '搜索成功', data }
	},

	// 获取商品分页列表
	async getGoodsList({ page = 1, pageSize = 20 } = {}) {
		const user = ensureLocalUser()
		const list = getGoodsList()
		const filtered = list.filter(g => g.user_id === user._id)
		filtered.sort((a, b) => (b.last_modify_date || 0) - (a.last_modify_date || 0))
		const start = (page - 1) * pageSize
		const data = filtered.slice(start, start + pageSize)
		return { code: 0, msg: '获取成功', data }
	}
}

// ============ goodsExportImport 本地实现 ============
export const goodsExportImport = {
	// 检查登录态（本地模式始终为已登录）
	async checkLogin() {
		ensureLocalUser()
		return { code: 200 }
	},

	// 导入商品数据（已解析的二维数组）
	async importGoods(data) {
		const user = ensureLocalUser()
		if (!Array.isArray(data)) {
			return { code: 500, message: '数据格式错误' }
		}
		const list = getGoodsList()
		let successCount = 0
		data.forEach(item => {
			if (!Array.isArray(item)) return
			const goods = {
				goods_sn: item[0] ? String(item[0]) : '',
				goods_name: String(item[1] || ''),
				goods_price: Number(item[2]) || 0,
				goods_num: item[3] ? Number(item[3]) : '',
				goods_notes: item[4] ? String(item[4]) : ''
			}
			// 查重覆盖：先按条形码，再按名称
			let idx = -1
			if (goods.goods_sn) {
				idx = list.findIndex(g => g.goods_sn === goods.goods_sn && g.user_id === user._id)
			}
			if (idx < 0 && goods.goods_name) {
				idx = list.findIndex(g => g.goods_name === goods.goods_name && g.user_id === user._id)
			}
			if (idx >= 0) {
				list[idx] = Object.assign({}, list[idx], goods, {
					last_modify_date: Date.now()
				})
			} else {
				list.unshift(Object.assign({}, goods, {
					_id: genId(),
					user_id: user._id,
					last_modify_date: Date.now()
				}))
			}
			successCount++
		})
		saveGoodsList(list)
		return { code: 200, message: '数据导入成功，共 ' + successCount + ' 条' }
	},

	// 导出商品（返回原始数据，由前端生成 Excel 文件并保存到本地）
	async exportGoods() {
		const user = ensureLocalUser()
		const list = getGoodsList()
		const filtered = list.filter(g => g.user_id === user._id)
		filtered.sort((a, b) => (b.last_modify_date || 0) - (a.last_modify_date || 0))
		return { code: 200, data: filtered }
	},

	// 提交意见反馈（本地保存）
	async addFeedback(content, mobile) {
		const user = ensureLocalUser()
		const list = uni.getStorageSync(STORAGE_KEY_FEEDBACK) || []
		list.push({
			_id: genId(),
			user_id: user._id,
			content: content,
			mobile: mobile,
			create_date: Date.now()
		})
		uni.setStorageSync(STORAGE_KEY_FEEDBACK, list)
		return { code: 200, msg: '反馈提交成功' }
	}
}

export default {
	goodsInfoObj,
	goodsExportImport,
	ensureLocalUser,
	getLocalUser,
	setLocalUser,
	updateLocalUser
}
