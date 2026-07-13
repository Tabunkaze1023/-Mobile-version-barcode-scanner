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
					<text class="nickname">{{ userInfo.nickname || '本地用户' }}</text>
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

		<uni-popup ref="exportPopup" type="center">
			<view class="popup-content">
				<view class="popup-title">导出成功</view>
				<view class="export-content">Excel文件已生成，点击下方按钮下载</view>
				<input class="tmpurl-input" v-model="tmpurl" />
				<view class="popup-buttons">
					<button class="confirm-btn" @click="coypContent">复制链接</button>
					<button class="confirm-btn" @click="closeexportPopup">好的</button>
				</view>
			</view>
		</uni-popup>
	</view>
</template>

<script>
	import { userApi, exportImportApi, feedbackApi } from '@/api/request.js'

	export default {
		data() {
			return {
				userInfo: {},
				newNickname: '',
				feedbackContent: '',
				mobile: '',
				tmpurl: ''
			}
		},
		onLoad() {
			this.getUserInfo()
		},
		methods: {
			handleModel() {
				uni.navigateTo({
					url: "/pages/subpack/explanation/Explanation"
				})
			},

			isJSON(str) {
				try {
					JSON.parse(str);
					return true;
				} catch (e) {
					return false;
				}
			},

			gotoLogin() {
				uni.showToast({
					title: '请先登录',
					icon: 'none'
				})
			},

			async getUserInfo() {
				try {
					const res = await userApi.getInfo()
					if (res.code === 0) {
						this.userInfo = res.data
						uni.setStorageSync('uni-id-pages-userInfo', JSON.stringify(res.data))
					}
				} catch (error) {
					console.error('获取用户信息时发生错误:', error);
					// 使用本地默认
					let localInfo = uni.getStorageSync('uni-id-pages-userInfo')
					if (localInfo) {
						this.userInfo = typeof localInfo === 'string' ? JSON.parse(localInfo) : localInfo
					} else {
						this.userInfo = { _id: 1, nickname: '本地用户', avatar_file: '' }
						uni.setStorageSync('uni-id-pages-userInfo', JSON.stringify(this.userInfo))
					}
				}
			},

			showNicknameInput() {
				this.newNickname = this.userInfo.nickname || '本地用户'
				this.$refs.nicknamePopup.open()
			},

			closeNicknamePopup() {
				this.$refs.nicknamePopup.close()
			},

			async changeAvatar() {
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: async (res) => {
						const tempFilePath = res.tempFilePaths[0]
						uni.showLoading({ title: '上传中...' })
						try {
							const uploadRes = await userApi.uploadAvatar(tempFilePath)
							if (uploadRes.code === 0) {
								this.userInfo.avatar_file = uploadRes.data.url
								uni.setStorageSync('uni-id-pages-userInfo', JSON.stringify(this.userInfo))
								uni.hideLoading()
								uni.showToast({ title: '头像更新成功', icon: 'success' })
							} else {
								uni.hideLoading()
								uni.showToast({ title: '上传失败', icon: 'error' })
							}
						} catch (e) {
							uni.hideLoading()
							uni.showToast({ title: '上传失败', icon: 'error' })
						}
					},
					fail: () => {
						uni.showToast({ title: '选择图片失败', icon: 'none' })
					}
				})
			},

			async updateNickname() {
				if (!this.newNickname.trim()) {
					uni.showToast({ title: '昵称不能为空', icon: 'none' })
					return
				}

				try {
					await userApi.updateNickname(this.newNickname)
					this.userInfo.nickname = this.newNickname
					uni.setStorageSync('uni-id-pages-userInfo', JSON.stringify(this.userInfo))
					this.closeNicknamePopup()
					uni.showToast({ title: '昵称更新成功', icon: 'success' })
				} catch (e) {
					uni.showToast({ title: '更新失败', icon: 'error' })
				}
			},

			async handleImport() {
				try {
					// H5 环境使用文件选择
					// #ifdef H5
					const input = document.createElement('input')
					input.type = 'file'
					input.accept = '.xlsx'
					input.onchange = async (e) => {
						const file = e.target.files[0]
						if (!file) return

						uni.showLoading({ title: '导入中...' })
						const formData = new FormData()
						formData.append('file', file)
						formData.append('userId', this.userInfo._id || 1)

						try {
							const response = await fetch('http://localhost:3000/api/upload/excel', {
								method: 'POST',
								body: formData
							})
							const result = await response.json()
							uni.hideLoading()

							if (result.code === 200 && result.data) {
								const importRes = await exportImportApi.importGoods(result.data)
								if (importRes.code === -1) {
									this.gotoLogin()
									return
								}
								uni.showToast({ title: importRes.message, icon: 'none', duration: 2000 })
							} else {
								uni.showToast({ title: result.message || '导入失败', icon: 'none', duration: 2000 })
							}
						} catch (err) {
							uni.hideLoading()
							uni.showToast({ title: '导入失败', icon: 'none' })
						}
					}
					input.click()
					// #endif

					// #ifndef H5
					// 非H5环境使用 uni.chooseFile
					uni.chooseFile({
						count: 1,
						extension: ['.xlsx'],
						success: async (res) => {
							const filePath = res.tempFiles[0].path
							uni.showLoading({ title: '导入中...' })
							uni.uploadFile({
								url: 'http://localhost:3000/api/upload/excel',
								filePath,
								name: 'file',
								formData: { userId: this.userInfo._id || 1 },
								success: async (uploadRes) => {
									const result = JSON.parse(uploadRes.data)
									uni.hideLoading()
									if (result.code === 200 && result.data) {
										const importRes = await exportImportApi.importGoods(result.data)
										if (importRes.code === -1) {
											this.gotoLogin()
											return
										}
										uni.showToast({ title: importRes.message, icon: 'none', duration: 2000 })
									} else {
										uni.showToast({ title: result.message || '导入失败', icon: 'none', duration: 2000 })
									}
								},
								fail: () => {
									uni.hideLoading()
									uni.showToast({ title: '上传失败', icon: 'none' })
								}
							})
						}
					})
					// #endif
				} catch (error) {
					console.log(error)
				}
			},

			async handleExport() {
				try {
					const res = await exportImportApi.exportGoods()
					if (res.code === 200) {
						this.tmpurl = res.downloadUrl
						this.$refs.exportPopup.open()
					} else if (res.code === -1) {
						this.gotoLogin()
						return
					} else {
						uni.showToast({ title: '导出失败', icon: 'none' })
					}
				} catch (e) {
					uni.showToast({ title: '导出失败', icon: 'none' })
				}
			},

			coypContent() {
				uni.setClipboardData({
					data: this.tmpurl,
					success: () => {
						uni.showToast({ title: '复制成功', icon: 'success' })
					},
					fail: () => {
						uni.showToast({ title: '复制失败', icon: 'none' })
					}
				})
			},

			closeexportPopup() {
				this.$refs.exportPopup.close()
			},

			async showFeedback() {
				this.$refs.feedbackPopup.open()
			},
			closeFeedbackPopup() {
				this.$refs.feedbackPopup.close()
				this.feedbackContent = ''
			},
			async submitFeedback() {
				const regex = /^1[3-9]\d{9}$/;
				if (!this.feedbackContent.trim()) {
					uni.showToast({ title: '请输入反馈内容', icon: 'none' })
					return
				} else if (this.mobile === '') {
					uni.showToast({ title: '手机号不能为空', icon: 'none' })
					return
				} else if (!regex.test(this.mobile)) {
					uni.showToast({ title: '请输入有效的手机号', icon: 'none' })
					return
				}

				try {
					const res = await feedbackApi.add({
						user_id: this.userInfo._id,
						content: this.feedbackContent,
						mobile: this.mobile
					})

					this.closeFeedbackPopup()
					uni.showToast({ title: '反馈提交成功', icon: 'success' })
				} catch (e) {
					uni.showToast({ title: '提交失败', icon: 'error' })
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
		animation: slideDown 0.5s ease-out;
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
		animation: slideUp 0.5s ease-out;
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

	.export-content {
		margin-bottom: 25rpx;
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

	.tmpurl-input {
		width: 100%;
		height: 80rpx;
		background: #f5f5f5;
		border-radius: 8rpx;
		padding: 0 20rpx;
		margin-bottom: 30rpx;
		box-sizing: border-box;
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

	@keyframes slideDown {
		from {
			opacity: 0;
			transform: translateY(-20rpx);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes slideUp {
		from {
			opacity: 0;
			transform: translateY(20rpx);
		}

		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>
