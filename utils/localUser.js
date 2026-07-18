// 本地用户管理工具（替代 uni-id 登录与用户信息云操作）
// 使用本地存储，首次启动自动创建本地用户，无需服务器登录
// 同时提供与原 uni-id-pages/common/store.js 兼容的接口

const USER_STORAGE_KEY = 'uni-id-pages-userInfo'
const FEEDBACK_STORAGE_KEY = 'local-feedback-db'

// 兼容旧版字段名（保持与原 store.js 一致）
function genId() {
	return 'localuser_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10)
}

// 获取当前用户信息
export function getUserInfo() {
	let info = uni.getStorageSync(USER_STORAGE_KEY)
	if (typeof info === 'string') {
		try {
			info = JSON.parse(info)
		} catch (e) {
			info = {}
		}
	}
	if (!info || typeof info !== 'object') info = {}
	return info
}

// 获取当前用户 ID（不存在则自动创建）
export function getCurrentUserId() {
	let info = getUserInfo()
	if (!info._id) {
		info = {
			_id: genId(),
			nickname: '本地用户',
			avatar_file: '',
			create_date: Date.now()
		}
		uni.setStorageSync(USER_STORAGE_KEY, JSON.stringify(info))
	}
	return info._id
}

// 设置用户信息（合并）
export function setUserInfo(data, cover = false) {
	let info = cover ? {} : getUserInfo()
	info = Object.assign({}, info, data)
	uni.setStorageSync(USER_STORAGE_KEY, JSON.stringify(info))
	return info
}

// 兼容原 db.collection('uni-id-users').doc(id).update(data) 接口
export function updateUser(data) {
	const info = setUserInfo(data)
	return Promise.resolve({ result: { updated: 1 }, data: info })
}

// 头像相关：保存图片到本地，返回本地路径
export function saveAvatar(tempFilePath) {
	return new Promise((resolve, reject) => {
		// #ifdef APP-PLUS
		try {
			plus.io.requestFileSystem(plus.io.PRIVATE_DOC, fs => {
				fs.root.getDirectory('avatar', { create: true }, dir => {
					const fileName = `avatar_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.jpg`
					dir.getFile(fileName, { create: true }, file => {
						file.createWriter(writer => {
							writer.onwriteend = () => {
								// 返回本地路径，添加 file:// 前缀以便 <image> 标签能加载
								resolve(file.fullPath)
							}
							writer.onerror = e => reject(e)
							plus.io.resolveLocalFileSystemURL(tempFilePath, entry => {
								entry.file(f => {
									writer.write(f)
								}, e => reject(e))
							}, e => reject(e))
						}, e => reject(e))
					}, e => reject(e))
				}, e => reject(e))
			}, e => reject(e))
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifdef H5
		// H5 端直接使用临时 blob URL
		resolve(tempFilePath)
		// #endif

		// #ifdef MP-WEIXIN || MP-ALIPAY || MP-BAIDU || MP-TOUTIAO || MP-QQ
		try {
			uni.saveFile({
				tempFilePath,
				success: res => resolve(res.savedFilePath),
				fail: e => reject(e)
			})
		} catch (e) {
			reject(e)
		}
		// #endif
	})
}

// 反馈存储（替代 opendb-feedback 表）
export function addFeedback(data) {
	const list = uni.getStorageSync(FEEDBACK_STORAGE_KEY) || []
	const record = {
		_id: 'fb_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8),
		...data,
		create_date: data.create_date || Date.now()
	}
	list.push(record)
	uni.setStorageSync(FEEDBACK_STORAGE_KEY, list)
	return Promise.resolve({ result: { id: record._id } })
}

// 兼容 uni-id-pages store 的最小实现，用于 my.vue 等
export const localUserStore = {
	get userInfo() {
		return getUserInfo()
	},
	get hasLogin() {
		return Object.keys(getUserInfo()).length > 0
	},
	async updateUserInfo(data = false) {
		if (data) {
			setUserInfo(data)
			uni.showToast({ title: '更新成功', icon: 'none', duration: 1500 })
		}
	},
	setUserInfo(data, options = {}) {
		const cover = options.cover || false
		setUserInfo(data, cover)
	},
	async logout() {
		uni.removeStorageSync(USER_STORAGE_KEY)
		uni.$emit('uni-id-pages-logout')
	}
}

export default {
	getUserInfo,
	getCurrentUserId,
	setUserInfo,
	updateUser,
	saveAvatar,
	addFeedback,
	localUserStore
}
