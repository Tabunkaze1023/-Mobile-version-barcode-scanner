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
				<textarea class="feedback-input" v-model="feedbackContent" placeholder="请输入您的意见或建议"
					maxlength="500" />
				<view class="popup-buttons">
					<button class="cancel-btn" @click="closeFeedbackPopup">取消</button>
					<button class="confirm-btn" @click="submitFeedback">提交</button>
				</view>
			</view>
		</uni-popup>

		<uni-popup ref="exportPopup" type="center">
			<view class="popup-content">
				<view class="popup-title">导出结果</view>
				<view class="export-content">Excel 文件已生成并打开，您可以通过分享菜单保存或发送</view>
				<view class="popup-buttons">
					<button class="confirm-btn" @click="closeexportPopup">好的</button>
				</view>
			</view>
		</uni-popup>
	</view>
</template>

<script>
	import {
		getUserInfo,
		setUserInfo,
		addFeedback,
		checkLogin,
		importGoods,
		exportGoods
	} from '@/utils/localdb.js'
	import {
		chooseExcelFile,
		readExcelFile,
		validateExcelData,
		exportGoodsToExcel
	} from '@/utils/excel.js'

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
		onShow() {
			this.getUserInfo()
		},
		methods: {
			handleModel() {
				uni.navigateTo({
					url: "/pages/subpack/explanation/explanation"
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

			getUserInfo() {
				try {
					let userInfo = uni.getStorageSync('uni-id-pages-userInfo')
					if (typeof userInfo === 'string') {
						if (this.isJSON(userInfo)) {
							userInfo = JSON.parse(userInfo)
						} else {
							userInfo = null
						}
					}
					if (!userInfo || !userInfo._id) {
						userInfo = getUserInfo()
					}
					this.userInfo = userInfo || {}
				} catch (error) {
					console.error('获取用户信息时发生错误:', error);
					this.userInfo = getUserInfo()
				}
			},

			showNicknameInput() {
				this.newNickname = this.userInfo.nickname || '本地用户'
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
						uni.showLoading({ title: '保存中...' })

						// 保存为永久文件，避免临时文件被清理
						// #ifdef APP-PLUS
						uni.saveFile({
							tempFilePath: tempFilePath,
							success: (saveRes) => {
								const savedPath = saveRes.savedFilePath
								const result = setUserInfo({ avatar_file: savedPath })
								this.userInfo = result.data
								uni.hideLoading()
								uni.showToast({
									title: '头像更新成功',
									icon: 'success'
								})
							},
							fail: () => {
								// 保存失败时退回使用临时路径
								const result = setUserInfo({ avatar_file: tempFilePath })
								this.userInfo = result.data
								uni.hideLoading()
								uni.showToast({
									title: '头像更新成功',
									icon: 'success'
								})
							}
						})
						// #endif

						// #ifndef APP-PLUS
						const result = setUserInfo({ avatar_file: tempFilePath })
						this.userInfo = result.data
						uni.hideLoading()
						uni.showToast({
							title: '头像更新成功',
							icon: 'success'
						})
						// #endif
					},
					fail: (err) => {
						console.error('选择图片失败:', err)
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
					const result = setUserInfo({ nickname: this.newNickname })
					this.userInfo = result.data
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
					const filePath = await chooseExcelFile()
					uni.showLoading({ title: '解析中...' })

					const jsonData = await readExcelFile(filePath)
					uni.hideLoading()

					console.log('解析数据:', jsonData)

					const validation = validateExcelData(jsonData)
					if (!validation.valid) {
						uni.showToast({
							title: validation.msg,
							icon: 'none',
							duration: 2000
						})
						return
					}

					const res = importGoods(jsonData)
					uni.showToast({
						title: res.message || (res.code === 200 ? '导入成功' : '导入失败'),
						icon: 'none',
						duration: 2000
					})
				} catch (error) {
					uni.hideLoading()
					console.log('导入失败:', error)
					uni.showToast({
						title: '导入失败',
						icon: 'none',
						duration: 2000
					})
				}
			},

			async handleExport() {
				uni.showLoading({ title: '导出中...' })
				try {
					const res = exportGoods()
					if (res.code === 200) {
						await exportGoodsToExcel(res.data)
						uni.hideLoading()
						this.$refs.exportPopup.open()
					} else {
						uni.hideLoading()
						uni.showToast({
							title: '导出失败',
							icon: 'none'
						})
					}
				} catch (e) {
					uni.hideLoading()
					console.error('导出失败:', e)
					uni.showToast({
						title: '导出失败',
						icon: 'none'
					})
				}
			},

			closeexportPopup() {
				this.$refs.exportPopup.close()
			},

			showFeedback() {
				this.$refs.feedbackPopup.open()
			},
			closeFeedbackPopup() {
				this.$refs.feedbackPopup.close()
				this.feedbackContent = ''
			},
			submitFeedback() {
				const regex = /^1[3-9]\d{9}$/;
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
					const res = addFeedback({
						content: this.feedbackContent,
						mobile: this.mobile
					})
					if (res.code === 0) {
						this.closeFeedbackPopup()
						uni.showToast({
							title: '反馈提交成功',
							icon: 'success'
						})
					} else {
						uni.showToast({
							title: '提交失败',
							icon: 'error'
						})
					}
				} catch (e) {
					console.log(e)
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

	.export-content {
		margin-bottom: 25rpx;
		color: #666;
		font-size: 28rpx;
		line-height: 1.5;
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

	/* 添加动画效果 */
	.user-card {
		animation: slideDown 0.5s ease-out;
	}

	.feature-list {
		animation: slideUp 0.5s ease-out;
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
