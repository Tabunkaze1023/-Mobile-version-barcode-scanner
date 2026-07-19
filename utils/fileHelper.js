// 跨平台文件工具 - 替代 wx.getFileSystemManager / uniCloud.uploadFile 等云端 API
// 支持 App (5+App)、H5、微信小程序 三端运行，避免 App 端白屏崩溃

import * as XLSX from 'xlsx'

// ============ 图片转 base64（用于本地保存头像）============
export function imageToBase64(filePath) {
	return new Promise((resolve, reject) => {
		// #ifdef MP-WEIXIN || MP-ALIPAY || MP-BAIDU || MP-TOUTIAO || MP-QQ
		try {
			const fs = uni.getFileSystemManager()
			const base64 = fs.readFileSync(filePath, 'base64')
			resolve('data:image/jpeg;base64,' + base64)
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifdef APP-PLUS
		try {
			plus.io.resolveLocalFileSystemURL(filePath, (entry) => {
				entry.file((file) => {
					const reader = new plus.io.FileReader()
					reader.onloadend = (e) => {
						if (e.target.result) {
							resolve(e.target.result)
						} else {
							reject(new Error('读取文件失败'))
						}
					}
					reader.onerror = (e) => reject(e)
					reader.readAsDataURL(file)
				}, (e) => reject(e))
			}, (e) => reject(e))
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifdef H5
		try {
			// H5 端 uni.chooseImage 返回 blob URL，用 fetch + FileReader 转换
			fetch(filePath)
				.then(r => r.blob())
				.then(blob => {
					const reader = new FileReader()
					reader.onloadend = () => {
						if (reader.result) {
							resolve(reader.result)
						} else {
							reject(new Error('读取文件失败'))
						}
					}
					reader.onerror = (e) => reject(e)
					reader.readAsDataURL(blob)
				})
				.catch(e => reject(e))
		} catch (e) {
			reject(e)
		}
		// #endif
	})
}

// ============ 选择并读取 Excel 文件，返回 xlsx workbook 可用的 base64 数据 ============
// 返回 { base64 } 供 XLSX.read(base64, { type:'base64' }) 使用
export function chooseAndReadExcelFile() {
	return new Promise((resolve, reject) => {
		// #ifdef MP-WEIXIN || MP-ALIPAY || MP-BAIDU || MP-TOUTIAO || MP-QQ
		uni.chooseMessageFile({
			count: 1,
			type: 'file',
			extension: ['xlsx'],
			success: (chooseRes) => {
				if (!chooseRes.tempFiles || !chooseRes.tempFiles.length) {
					reject(new Error('未选择文件'))
					return
				}
				const filePath = chooseRes.tempFiles[0].path
				try {
					const fs = uni.getFileSystemManager()
					const fileData = fs.readFileSync(filePath, 'base64')
					resolve({ base64: fileData })
				} catch (e) {
					reject(new Error('读取文件失败'))
				}
			},
			fail: (e) => reject(e)
		})
		// #endif

		// #ifdef APP-PLUS || H5
		// App / H5 端均使用 webview 内置的 input[type=file] 选择文件
		// App webview 是完整浏览器环境，DOM API 可用，比 Android Intent 方式更稳定
		const input = document.createElement('input')
		input.type = 'file'
		input.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		input.onchange = (e) => {
			const file = e.target.files && e.target.files[0]
			if (!file) {
				reject(new Error('未选择文件'))
				return
			}
			const reader = new FileReader()
			reader.onload = (ev) => {
				const arrayBuffer = ev.target.result
				const bytes = new Uint8Array(arrayBuffer)
				let binary = ''
				for (let i = 0; i < bytes.length; i++) {
					binary += String.fromCharCode(bytes[i])
				}
				const base64 = btoa(binary)
				resolve({ base64 })
			}
			reader.onerror = (ev) => reject(new Error('读取文件失败'))
			reader.readAsArrayBuffer(file)
		}
		input.click()
		// #endif
	})
}

// ============ 保存 Excel 文件到本地并打开 ============
// data: 二维数组（含表头），fileName: 文件名（不含扩展名）
// 返回 { filePath } 供后续 openDocument / 分享使用
export function saveExcelFile(data, fileName) {
	const worksheet = XLSX.utils.aoa_to_sheet(data)
	const workbook = XLSX.utils.book_new()
	XLSX.utils.book_append_sheet(workbook, worksheet, 'Goods')
	const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })

	return new Promise((resolve, reject) => {
		// #ifdef APP-PLUS
		try {
			const name = (fileName || 'goods_export') + '_' + Date.now() + '.xlsx'
			const blob = new Blob([wbout], {
				type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
			})
			const reader = new FileReader()
			reader.onload = () => {
				const dataUrl = reader.result
				const base64 = dataUrl.split(',')[1]
				plus.io.requestFileSystem(plus.io.PRIVATE_DOC, (fs) => {
					fs.root.getFile(name, { create: true }, (entry) => {
						entry.createWriter((writer) => {
							writer.onwriteend = () => {
								const filePath = entry.toLocalURL()
								// 尝试用系统应用打开
								uni.openDocument({
									filePath,
									success: () => resolve({ filePath }),
									fail: () => resolve({ filePath }) // 打开失败也返回路径，提示用户
								})
							}
							writer.onerror = (e) => reject(e)
							const byteChars = atob(base64)
							const byteArray = new Uint8Array(byteChars.length)
							for (let i = 0; i < byteChars.length; i++) {
								byteArray[i] = byteChars.charCodeAt(i)
							}
							writer.write(new Blob([byteArray], {
								type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
							}))
						}, (e) => reject(e))
					}, (e) => reject(e))
				}, (e) => reject(e))
			}
			reader.onerror = (e) => reject(e)
			reader.readAsDataURL(blob)
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifdef H5
		try {
			const blob = new Blob([wbout], {
				type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
			})
			const url = URL.createObjectURL(blob)
			const a = document.createElement('a')
			a.href = url
			a.download = (fileName || 'goods_export') + '_' + Date.now() + '.xlsx'
			a.click()
			setTimeout(() => URL.revokeObjectURL(url), 1000)
			resolve({ filePath: url })
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifdef MP-WEIXIN || MP-ALIPAY || MP-BAIDU || MP-TOUTIAO || MP-QQ
		// 小程序端：写入临时文件并打开
		try {
			const fs = uni.getFileSystemManager()
			const name = (fileName || 'goods_export') + '_' + Date.now() + '.xlsx'
			const filePath = wx.env.USER_DATA_PATH + '/' + name
			const base64 = arrayBufferToBase64(wbout)
			fs.writeFile({
				filePath,
				data: base64,
				encoding: 'base64',
				success: () => {
					uni.openDocument({
						filePath,
						success: () => resolve({ filePath }),
						fail: () => resolve({ filePath })
					})
				},
				fail: (e) => reject(e)
			})
		} catch (e) {
			reject(e)
		}
		// #endif
	})
}

function arrayBufferToBase64(buffer) {
	const bytes = new Uint8Array(buffer)
	let binary = ''
	for (let i = 0; i < bytes.length; i++) {
		binary += String.fromCharCode(bytes[i])
	}
	// 小程序环境没有 btoa，需要手动实现
	if (typeof btoa === 'function') return btoa(binary)
	const lookup = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
	let result = ''
	for (let i = 0; i < binary.length; i += 3) {
		const a = binary.charCodeAt(i) & 0xff
		const b = i + 1 < binary.length ? binary.charCodeAt(i + 1) & 0xff : NaN
		const c = i + 2 < binary.length ? binary.charCodeAt(i + 2) & 0xff : NaN
		const triplet = (a << 16) | ((b || 0) << 8) | (c || 0)
		result += lookup.charAt((triplet >> 18) & 0x3F)
		result += lookup.charAt((triplet >> 12) & 0x3F)
		result += isNaN(b) ? '=' : lookup.charAt((triplet >> 6) & 0x3F)
		result += isNaN(c) ? '=' : lookup.charAt(triplet & 0x3F)
	}
	return result
}

export default {
	imageToBase64,
	chooseAndReadExcelFile,
	saveExcelFile
}
