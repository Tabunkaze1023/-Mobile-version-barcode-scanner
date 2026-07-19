// 本地数据库工具，替代 uniCloud 数据库与云对象
// 所有数据保存在本地存储 (uni.setStorageSync)

const STORAGE_KEY = 'local-goods-list'
const USER_KEY = 'local-user-info'
const FEEDBACK_KEY = 'local-feedback-list'

// 生成唯一 ID
function genId() {
	return 'gid_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10)
}

// 获取当前用户 ID
function getUserId() {
	const user = uni.getStorageSync(USER_KEY) || {}
	return user._id || 'local_user'
}

// 读取所有商品
function readAllGoods() {
	const list = uni.getStorageSync(STORAGE_KEY)
	return Array.isArray(list) ? list : []
}

// 写入所有商品
function writeAllGoods(list) {
	uni.setStorageSync(STORAGE_KEY, list)
}

// 标准化商品数据
function normalizeGoods(goods) {
	const now = Date.now()
	const data = {
		goods_sn: goods.goods_sn != null ? String(goods.goods_sn) : '',
		goods_name: goods.goods_name != null ? String(goods.goods_name) : '',
		goods_price: goods.goods_price !== '' && goods.goods_price != null ?
			Number(goods.goods_price) : 0,
		goods_num: goods.goods_num !== '' && goods.goods_num != null ?
			Number(goods.goods_num) : '',
		goods_notes: goods.goods_notes != null ? String(goods.goods_notes) : '',
		last_modify_date: goods.last_modify_date || now
	}
	if (goods._id) data._id = goods._id
	if (goods.user_id) data.user_id = goods.user_id
	else data.user_id = getUserId()
	return data
}

// ============ 商品 CRUD ============

// 增加商品
export function addGoods(params = {}) {
	try {
		const list = readAllGoods()
		const newItem = normalizeGoods(params)
		newItem._id = genId()
		list.unshift(newItem)
		writeAllGoods(list)
		return { code: 0, msg: '添加成功', data: newItem }
	} catch (e) {
		return { code: 500, msg: '添加失败', error: String(e) }
	}
}

// 查找商品 (根据条形码)
export function findGoods(goods_sn) {
	try {
		const list = readAllGoods()
		const item = list.find(g => g.goods_sn && g.goods_sn === String(goods_sn))
		if (item) {
			return { code: 0, msg: '查询成功', data: item }
		}
		return { code: -2, msg: '未找到相关商品', data: null }
	} catch (e) {
		return { code: 500, msg: '查询失败', error: String(e) }
	}
}

// 删除商品
export function removeGoods(params = {}) {
	try {
		const id = params._id
		let list = readAllGoods()
		list = list.filter(g => g._id !== id)
		writeAllGoods(list)
		return { code: 0, msg: '删除成功' }
	} catch (e) {
		return { code: 500, msg: '删除失败', error: String(e) }
	}
}

// 修改商品
export function updateGoods(params = {}) {
	try {
		if (isNaN(Number(params.goods_price))) {
			return { code: -1, msg: '商品价格不合法' }
		}
		const list = readAllGoods()
		const index = list.findIndex(g => g._id === params._id)
		if (index === -1) {
			return { code: -2, msg: '商品不存在' }
		}
		const id = params._id
		const updated = normalizeGoods({
			...list[index],
			...params,
			_id: id,
			last_modify_date: Date.now()
		})
		list[index] = updated
		writeAllGoods(list)
		return { code: 0, msg: '更新成功', data: updated }
	} catch (e) {
		return { code: 500, msg: '更新失败', error: String(e) }
	}
}

// 搜索商品
export function searchGoods(params = {}) {
	try {
		const { keyword, page = 1, pageSize = 10 } = params
		let list = readAllGoods()
		list.sort((a, b) => (b.last_modify_date || 0) - (a.last_modify_date || 0))
		const kw = String(keyword || '').toLowerCase()
		const filtered = list.filter(g =>
			g.goods_name && String(g.goods_name).toLowerCase().includes(kw)
		)
		const start = (page - 1) * pageSize
		const data = filtered.slice(start, start + pageSize)
		return { code: 0, msg: '搜索成功', data }
	} catch (e) {
		return { code: -2, msg: String(e) }
	}
}

// 获取商品列表 (分页)
export function getGoodsList({ page = 1, pageSize = 20 } = {}) {
	try {
		let list = readAllGoods()
		list.sort((a, b) => (b.last_modify_date || 0) - (a.last_modify_date || 0))
		const start = (page - 1) * pageSize
		const data = list.slice(start, start + pageSize)
		return { code: 0, msg: '获取成功', data }
	} catch (e) {
		console.error('获取商品列表失败:', e)
		return { code: -2, msg: '获取商品列表失败', error: String(e) }
	}
}

// 导入商品 (来自 Excel 解析后的二维数组)
export function importGoods(data) {
	try {
		if (!Array.isArray(data)) {
			return { code: 500, message: '数据格式错误' }
		}
		const list = readAllGoods()
		const now = Date.now()
		data.forEach(item => {
			const goods = normalizeGoods({
				goods_sn: item[0] != null ? String(item[0]) : '',
				goods_name: String(item[1]),
				goods_price: Number(item[2]),
				goods_num: item[3] != null && item[3] !== '' ? Number(item[3]) : '',
				goods_notes: item[4] != null ? String(item[4]) : '',
				last_modify_date: now
			})
			// 查重: 先按条形码，再按名称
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
					_id: list[existingIndex]._id
				}
			} else {
				// 新增
				goods._id = genId()
				list.unshift(goods)
			}
		})
		writeAllGoods(list)
		return { code: 200, message: '数据导入成功' }
	} catch (e) {
		return { code: 500, message: '数据导入失败', error: String(e) }
	}
}

// 导出商品 (返回所有数据用于生成 Excel)
export function exportGoods() {
	try {
		const list = readAllGoods()
		return { code: 200, data: list }
	} catch (e) {
		return { code: 500, message: '数据导出失败', error: String(e) }
	}
}

// ============ 用户信息 ============

export function getUserInfo() {
	let user = uni.getStorageSync(USER_KEY)
	if (!user || typeof user !== 'object' || !user._id) {
		user = {
			_id: 'local_user',
			nickname: '本地用户',
			avatar_file: ''
		}
		uni.setStorageSync(USER_KEY, user)
	}
	return user
}

export function setUserInfo(data) {
	const user = { ...getUserInfo(), ...data }
	uni.setStorageSync(USER_KEY, user)
	// 同步兼容旧 key
	uni.setStorageSync('uni-id-pages-userInfo', user)
	return { code: 0, data: user }
}

// 兼容旧 key 读取
export function getLegacyUserInfo() {
	let userInfo = uni.getStorageSync('uni-id-pages-userInfo')
	if (typeof userInfo === 'string') {
		try {
			userInfo = JSON.parse(userInfo)
		} catch (e) {
			userInfo = null
		}
	}
	if (!userInfo || !userInfo._id) {
		userInfo = getUserInfo()
	}
	return userInfo
}

// ============ 反馈 ============

export function addFeedback({ content, mobile }) {
	try {
		let list = uni.getStorageSync(FEEDBACK_KEY) || []
		list.push({
			_id: genId(),
			user_id: getUserId(),
			content,
			mobile,
			create_date: Date.now()
		})
		uni.setStorageSync(FEEDBACK_KEY, list)
		return { code: 0, msg: '反馈提交成功' }
	} catch (e) {
		return { code: 500, msg: '提交失败', error: String(e) }
	}
}

// 登录校验 (本地模式永远返回已登录)
export function checkLogin() {
	return { code: 200 }
}
