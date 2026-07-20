<template>
	<view class="container">
		<!-- 用户信息卡片 -->
		<view class="user-card">
			<view class="avatar-section" @click="changeAvatar">
				<image class="avatar" :src="userInfo.avatar_file || '/static/default-avatar.png'" mode="aspectFill">
				</image>
			</view>
			<view class="user-info">
				<view class="nickname-wrapper" @click="showNicknameInput">
					<text class="nickname">{{ userInfo.nickname || '用户' }}</text>
					<text class="iconfont icon-edit"></text>
				</view>
			</view>
		</view>

		<!-- 功能列表 -->
		<view class="feature-list">
			<view class="feature-item" @click="handleModel">
				<text class="iconfont icon-import"></text>
				<text class="feature-text">导入模板以及导入说明</text>
				<text class="iconfont icon-right"></text>
			</view>

			<view class="feature-item" @click="handleImport">
				<text class="iconfont icon-import"></text>
				<text class="feature-text">导入Excel</text>
				<text class="iconfont icon-right"></text>
			</view>

			<view class="feature-item" @click="handleExport">
				<text class="iconfont icon-export"></text>
				<text class="feature-text">导出Excel</text>
				<text class="iconfont icon-right"></text>
			</view>

			<view class="feature-item" @click="showFeedback">
				<text class="iconfont icon-feedback"></text>
				<text class="feature-text">意见反馈</text>
				<text class="iconfont icon-right"></text>
			</view>
		</view>

		<!-- 修改昵称弹窗 -->
		<uni-popup ref="nicknamePopup" type="center">
			<view class="popup-content">
				<view class="popup-title">修改昵称</view>
				<input class="nickname-input" v-model="newNickname" placeholder="请输入新昵称" maxlength="12" />
				<view class="popup-buttons">
					<button class="cancel-btn" @click="closeNicknamePopup">取消</button>
					<button class="confirm-btn" @click="updateNickname">确认</button>
				</view>
			</view>
		</uni-popup>

		<!-- 意见反馈弹窗 -->
		<uni-popup ref="feedbackPopup" type="center">
			<view class="popup-content">
				<view class="popup-title">意见反馈</view>
				<textarea class="mobile-input" v-model="mobile" placeholder="请输入您的电话，方便与您联系" />
				<textarea class="feedback-input" v-model="feedbackContent" placeholder="请输入您的意见或建议" maxlength="500" />
				<view class="popup-buttons">
					<button class="cancel-btn" @click="closeFeedbackPopup">取消</button>
					<button class="confirm-btn" @click="submitFeedback">提交</button>
				</view>
			</view>
		</uni-popup>
	</view>
</template>

<script>
	import * as XLSX from 'xlsx'
	import { ensureUser, updateNickname as updateLocalNickname, updateAvatar, addFeedback, exportGoodsArray, importGoodsBatch } from '@/utils/storage.js'

	export default {
		data() {
			return {
				userInfo: {},
				newNickname: '',
				feedbackContent: '',
				mobile: ''
			}
		},
		onLoad() {
			this.getUserInfo()
		},
		methods: {
			handleModel() {
				uni.navigateTo({
					url: '/pages/subpack/explanation/explanation'
				})
			},

			getUserInfo() {
				try {
					this.userInfo = ensureUser()
				} catch (e) {
					this.userInfo = { nickname: '用户', avatar_file: '' }
				}
			},

			showNicknameInput() {
				this.newNickname = this.userInfo.nickname || '用户'
				this.$refs.nicknamePopup.open()
			},

			closeNicknamePopup() {
				this.$refs.nicknamePopup.close()
			},

			changeAvatar() {
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: (res) => {
						const tempFilePath = res.tempFilePaths[0]
						uni.showLoading({ title: '处理中...' })
						try {
							// 本地存储头像路径
							const savedPath = uni.env.USER_DATA_PATH + '/avatar_' + Date.now() + '.jpg'
							// 直接使用临时路径作为头像
							updateAvatar(tempFilePath)
							this.userInfo.avatar_file = tempFilePath
							uni.hideLoading()
							uni.showToast({
								title: '头像更新成功',
								icon: 'success'
							})
						} catch (e) {
							uni.hideLoading()
							uni.showToast({
								title: '上传失败',
								icon: 'error'
							})
						}
					},
					fail: () => {
						uni.showToast({
							title: '选择图片失败',
							icon: 'none'
						})
					}
				})
			},

			updateNickname() {
				if (!this.newNickname.trim()) {
					uni.showToast({
						title: '昵称不能为空',
						icon: 'none'
					})
					return
				}
				try {
					updateLocalNickname(this.newNickname)
					this.userInfo.nickname = this.newNickname
					this.closeNicknamePopup()
					uni.showToast({
						title: '昵称更新成功',
						icon: 'success'
					})
				} catch (e) {
					uni.showToast({
						title: '更新失败',
						icon: 'error'
					})
				}
			},

			async handleImport() {
				try {
					// 选择文件
					const chooseRes = await uni.chooseMessageFile({
						count: 1,
						type: 'file',
						extension: ['xlsx', '.xlsx']
					})

					const filePath = chooseRes.tempFiles[0].path
					const fs = uni.getFileSystemManager()
					let fileData
					try {
						fileData = fs.readFileSync(filePath, 'base64')
					} catch (error) {
						uni.showToast({
							title: '读取文件失败',
							icon: 'none',
							duration: 2000
						})
						return
					}

					// 使用 xlsx 解析 Excel 文件
					const workbook = XLSX.read(fileData, { type: 'base64' })
					const worksheet = workbook.Sheets[workbook.SheetNames[0]]
					const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
					jsonData.shift()

					// 检查商品价格列是否包含非数字
					const hasNonNumericPrice = jsonData.some(row => {
						const price = row[2]
						return !(typeof price === 'number' && !isNaN(price) && Number(price) >= 0)
					})

					// 检查名字是否有空
					const hasEmptyName = jsonData.some(row => {
						const name = row[1]
						return !name || name.trim() === ''
					})

					const hasNum = jsonData.some(row => {
						const num = row[3]
						return !(num === '' || num === null || num === undefined || (typeof num === 'number' && !isNaN(num) && Number(num) >= 0))
					})

					if (hasNonNumericPrice) {
						uni.showToast({
							title: '价格列包含非数字或者负数,请修改后重新上传',
							icon: 'none',
							duration: 2000
						})
						return
					} else if (hasEmptyName) {
						uni.showToast({
							title: '商品名称不能为空',
							icon: 'none',
							duration: 2000
						})
						return
					} else if (hasNum) {
						uni.showToast({
							title: '数量列包含非数字或者负数,请修改后重新上传',
							icon: 'none',
							duration: 2000
						})
						return
					}

					// 本地导入
					const result = importGoodsBatch(jsonData)
					uni.showToast({
						title: `导入成功，新增${result.addedCount}条，更新${result.updatedCount}条`,
						icon: 'none',
						duration: 2000
					})
				} catch (error) {
					console.log(error)
					uni.showToast({
						title: '导入失败',
						icon: 'none'
					})
				}
			},

			handleExport() {
				try {
					const data = exportGoodsArray()
					if (data.length === 0) {
						uni.showToast({
							title: '没有可导出的商品',
							icon: 'none'
						})
						return
					}

					// 创建 Excel 工作簿
					const header = ['商品条形码', '商品名称', '商品价格', '商品数量', '商品备注']
					const exportData = [header, ...data]
					const ws = XLSX.utils.aoa_to_sheet(exportData)
					const wb = XLSX.utils.book_new()
					XLSX.utils.book_append_sheet(wb, ws, '商品列表')

					// 导出为 base64 并保存到临时文件
					const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' })
					const tempPath = uni.env.USER_DATA_PATH + '/goods_export_' + Date.now() + '.xlsx'
					const fs = uni.getFileSystemManager()
					fs.writeFileSync(tempPath, wbout, 'base64')

					// 保存到相册/文件目录
					uni.saveFile({
						tempFilePath: tempPath,
						success: (res) => {
							uni.showToast({
								title: '导出成功',
								icon: 'success'
							})
						},
						fail: () => {
							uni.showToast({
								title: '导出失败',
								icon: 'none'
							})
						}
					})
				} catch (e) {
					console.log(e)
					uni.showToast({
						title: '导出失败',
						icon: 'none'
					})
				}
			},

			showFeedback() {
				this.$refs.feedbackPopup.open()
			},

			closeFeedbackPopup() {
				this.$refs.feedbackPopup.close()
				this.feedbackContent = ''
				this.mobile = ''
			},

			submitFeedback() {
				const regex = /^1[3-9]\d{9}$/
				if (!this.feedbackContent.trim()) {
					uni.showToast({
						title: '请输入反馈内容',
						icon: 'none'
					})
					return
				} else if (this.mobile === '') {
					uni.showToast({
						title: '手机号不能为空',
						icon: 'none'
					})
					return
				} else if (!regex.test(this.mobile)) {
					uni.showToast({
						title: '请输入有效的手机号',
						icon: 'none'
					})
					return
				}

				try {
					addFeedback(this.feedbackContent, this.mobile, this.userInfo._id)
					this.closeFeedbackPopup()
					uni.showToast({
						title: '反馈提交成功',
						icon: 'success'
					})
				} catch (e) {
					uni.showToast({
						title: '提交失败',
						icon: 'error'
					})
				}
			}
		}
	}
</script>

<style>
	.container {
		min-height: 100vh;
		background: #f5f5f5;
		padding: 30rpx;
	}

	.user-card {
		background: #fff;
		border-radius: 20rpx;
		padding: 40rpx;
		display: flex;
		align-items: center;
		margin-bottom: 30rpx;
		box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.05);
	}

	.avatar-section {
		position: relative;
		margin-right: 30rpx;
	}

	.avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 60rpx;
		background: #eee;
	}

	.user-info {
		flex: 1;
	}

	.nickname-wrapper {
		display: flex;
		align-items: center;
	}

	.nickname {
		font-size: 36rpx;
		color: #333;
		font-weight: 500;
		margin-right: 16rpx;
	}

	.icon-edit {
		font-size: 32rpx;
		color: #999;
	}

	.feature-list {
		background: #fff;
		border-radius: 20rpx;
		padding: 0 20rpx;
		box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.05);
	}

	.feature-item {
		display: flex;
		align-items: center;
		padding: 30rpx 20rpx;
		border-bottom: 1rpx solid #eee;
	}

	.feature-item:last-child {
		border-bottom: none;
	}

	.feature-item .iconfont {
		font-size: 40rpx;
		color: #007AFF;
		margin-right: 20rpx;
	}

	.feature-item .icon-right {
		margin-left: auto;
		color: #999;
		font-size: 32rpx;
	}

	.feature-text {
		font-size: 28rpx;
		color: #333;
	}

	.popup-content {
		background: #fff;
		border-radius: 20rpx;
		width: 600rpx;
		padding: 30rpx;
	}

	.popup-title {
		font-size: 32rpx;
		color: #333;
		font-weight: 500;
		text-align: center;
		margin-bottom: 30rpx;
	}

	.nickname-input {
		height: 80rpx;
		background: #f5f5f5;
		border-radius: 8rpx;
		padding: 0 20rpx;
		font-size: 28rpx;
		margin-bottom: 30rpx;
	}

	.mobile-input {
		width: 100%;
		height: 80rpx;
		background: #f5f5f5;
		border-radius: 8rpx;
		padding: 20rpx;
		font-size: 28rpx;
		margin-bottom: 30rpx;
		box-sizing: border-box;
	}

	.feedback-input {
		height: 300rpx;
		width: 100%;
		background: #f5f5f5;
		border-radius: 8rpx;
		padding: 20rpx;
		font-size: 28rpx;
		margin-bottom: 30rpx;
		box-sizing: border-box;
	}

	.popup-buttons {
		display: flex;
		justify-content: space-between;
	}

	.popup-buttons button {
		width: 260rpx;
		height: 80rpx;
		border-radius: 8rpx;
		font-size: 28rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.cancel-btn {
		background: #f5f5f5;
		color: #666;
	}

	.confirm-btn {
		background: #007AFF;
		color: #fff;
	}

	.user-card {
		animation: slideDown 0.5s ease-out;
	}

	.feature-list {
		animation: slideUp 0.5s ease-out;
	}

	@keyframes slideDown {
		from { opacity: 0; transform: translateY(-20rpx); }
		to { opacity: 1; transform: translateY(0); }
	}

	@keyframes slideUp {
		from { opacity: 0; transform: translateY(20rpx); }
		to { opacity: 1; transform: translateY(0); }
	}
</style>