// Excel 导入导出工具，本地实现替代云端 ExcelJS 处理
// 兼容 App / H5 / 小程序

import * as XLSX from 'xlsx'

// 选择 Excel 文件，返回文件路径
export function chooseExcelFile() {
	return new Promise((resolve, reject) => {
		// #ifdef MP-WEIXIN
		uni.chooseMessageFile({
			count: 1,
			type: 'file',
			extension: ['xlsx', 'xls'],
			success: (res) => {
				if (res.tempFiles && res.tempFiles[0]) {
					resolve(res.tempFiles[0].path)
				} else {
					reject(new Error('未选择文件'))
				}
			},
			fail: (err) => reject(err)
		})
		// #endif

		// #ifdef APP-PLUS
		uni.chooseFile({
			count: 1,
			extension: ['.xlsx', '.xls'],
			success: (res) => {
				if (res.tempFiles && res.tempFiles[0]) {
					resolve(res.tempFiles[0].path)
				} else if (res.tempFilePaths && res.tempFilePaths[0]) {
					resolve(res.tempFilePaths[0])
				} else {
					reject(new Error('未选择文件'))
				}
			},
			fail: (err) => reject(err)
		})
		// #endif

		// #ifdef H5
		const input = document.createElement('input')
		input.type = 'file'
		input.accept = '.xlsx,.xls'
		input.onchange = (e) => {
			const file = e.target.files[0]
			if (file) {
				const reader = new FileReader()
				reader.onload = (evt) => {
					resolve(evt.target.result)
				}
				reader.onerror = (err) => reject(err)
				reader.readAsArrayBuffer(file)
			} else {
				reject(new Error('未选择文件'))
			}
		}
		input.click()
		// #endif
	})
}

// 读取文件并解析为二维数组 (去除表头)
export function readExcelFile(filePath) {
	return new Promise((resolve, reject) => {
		// #ifdef H5
		// H5 模式 filePath 已经是 ArrayBuffer
		try {
			const workbook = XLSX.read(filePath, { type: 'array' })
			const worksheet = workbook.Sheets[workbook.SheetNames[0]]
			const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
			jsonData.shift() // 去除表头
			resolve(jsonData)
		} catch (e) {
			reject(e)
		}
		// #endif

		// #ifndef H5
		const fs = uni.getFileSystemManager()
		fs.readFile({
			filePath: filePath,
			// #ifdef APP-PLUS
			encoding: 'base64',
			// #endif
			// #ifdef MP-WEIXIN
			encoding: 'base64',
			// #endif
			success: (res) => {
				try {
					const workbook = XLSX.read(res.data, { type: 'base64' })
					const worksheet = workbook.Sheets[workbook.SheetNames[0]]
					const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
					jsonData.shift() // 去除表头
					resolve(jsonData)
				} catch (e) {
					reject(e)
				}
			},
			fail: (err) => reject(err)
		})
		// #endif
	})
}

// 验证 Excel 数据格式
export function validateExcelData(jsonData) {
	// 检查 goods_price 列是否包含非数字
	const hasNonNumericPrice = jsonData.some(row => {
		const price = row[2]
		return !(typeof price === 'number' && !isNaN(price) && Number(price) >= 0)
	})

	// 检查名字是否有空
	const hasEmptyName = jsonData.some(row => {
		const name = row[1]
		return !name || String(name).trim() === ''
	})

	const hasNum = jsonData.some(row => {
		const num = row[3]
		return !(num === '' || num === null || num === undefined ||
			(typeof num === 'number' && !isNaN(num) && Number(num) >= 0))
	})

	if (hasNonNumericPrice) {
		return { valid: false, msg: '价格列包含非数字或者负数,请修改后重新上传' }
	}
	if (hasEmptyName) {
		return { valid: false, msg: '商品名称不能为空' }
	}
	if (hasNum) {
		return { valid: false, msg: '数量列包含非数字或者负数,请修改后重新上传' }
	}
	return { valid: true }
}

// 导出商品数据为 Excel 文件并打开/分享
export function exportGoodsToExcel(goodsList) {
	return new Promise((resolve, reject) => {
		try {
			const aoa = [
				['商品条形码', '商品名称', '商品价格', '商品数量', '商品备注', '修改时间']
			]
			goodsList.forEach(goods => {
				let formatTime = ''
				if (goods.last_modify_date) {
					const date = new Date(goods.last_modify_date)
					const year = date.getFullYear()
					const month = String(date.getMonth() + 1).padStart(2, '0')
					const day = String(date.getDate()).padStart(2, '0')
					formatTime = `${year}-${month}-${day}`
				}
				aoa.push([
					goods.goods_sn || '',
					goods.goods_name || '',
					goods.goods_price || 0,
					goods.goods_num !== '' && goods.goods_num != null ? goods.goods_num : '',
					goods.goods_notes || '',
					formatTime
				])
			})

			const worksheet = XLSX.utils.aoa_to_sheet(aoa)
			const workbook = XLSX.utils.book_new()
			XLSX.utils.book_append_sheet(workbook, worksheet, 'Goods')

			// #ifdef H5
			const wboutArr = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
			const blob = new Blob([wboutArr], { type: 'application/octet-stream' })
			const url = URL.createObjectURL(blob)
			const a = document.createElement('a')
			a.href = url
			a.download = `goods_export_${Date.now()}.xlsx`
			a.click()
			URL.revokeObjectURL(url)
			resolve({ code: 200, msg: '导出成功' })
			// #endif

			// #ifndef H5
			const wboutBase64 = XLSX.write(workbook, { bookType: 'xlsx', type: 'base64' })
			const fileName = `goods_export_${Date.now()}.xlsx`
			let tempPath = ''
			// #ifdef APP-PLUS
			tempPath = `${plus.io.convertLocalFileSystemURL('_doc')}/${fileName}`
			// #endif
			// #ifdef MP-WEIXIN
			tempPath = `${wx.env.USER_DATA_PATH}/${fileName}`
			// #endif

			const fs = uni.getFileSystemManager()
			fs.writeFile({
				filePath: tempPath,
				data: wboutBase64,
				encoding: 'base64',
				success: () => {
					uni.openDocument({
						filePath: tempPath,
						showMenu: true,
						success: () => resolve({ code: 200, msg: '导出成功' }),
						fail: (err) => {
							// openDocument 失败也认为导出成功，文件已生成
							resolve({ code: 200, msg: '导出成功' })
						}
					})
				},
				fail: (err) => reject(err)
			})
			// #endif
		} catch (e) {
			reject(e)
		}
	})
}
