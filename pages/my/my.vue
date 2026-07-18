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
					<text class="nickname">{{ userInfo.nickname || '未登录' }}</text>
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
				<view class="popup-title">导出成功√</view>
				<view class="export-content">已导出 Excel 文件，文件路径已复制。App 端会自动尝试打开，也可手动粘贴路径到文件管理器查看。</view>
				<input class="tmpurl-input" v-model="tmpurl" />
				<view class="popup-buttons">
					<button class="confirm-btn" @click="coypContent">复制</button>
					<button class="confirm-btn" @click="closeexportPopup">好的</button>
				</view>
			</view>
		</uni-popup>
	</view>
</template>

<script>
	import { goodsExportImport } from '@/utils/localExportImport.js'
	import { getUserInfo, setUserInfo, getCurrentUserId, saveAvatar, addFeedback } from '@/utils/localUser.js'
	import * as XLSX from 'xlsx';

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
			// 进入页面时确保已存在本地用户
			getCurrentUserId()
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

			gotoLogin() {
				// 本地版无需登录，预留接口
			},

			async getUserInfo() {
				try {
					// 本地版：直接读取本地用户信息
					this.userInfo = getUserInfo()
				} catch (error) {
					console.error('获取用户信息时发生错误:', error);
				}
			},


			showNicknameInput() {
				if (!this.userInfo._id) {
					getCurrentUserId()
					this.getUserInfo()
				}
				this.newNickname = this.userInfo.nickname || '本地用户'
				this.$refs.nicknamePopup.open()
			},

			closeNicknamePopup() {
				this.$refs.nicknamePopup.close()
			},


			changeAvatar() {
				if (!this.userInfo._id) {
					getCurrentUserId()
					this.getUserInfo()
				}
				uni.chooseImage({
					count: 1,
					sizeType: ['compressed'],
					sourceType: ['album', 'camera'],
					success: async (res) => {
						const tempFilePath = res.tempFilePaths[0]

						uni.showLoading({
							title: '上传中...'
						})
						try {
							// 本地版：将图片保存到本地文件系统
							let avatarUrl
							try {
								avatarUrl = await saveAvatar(tempFilePath)
							} catch (e) {
								// 保存失败时回退使用临时路径
								avatarUrl = tempFilePath
							}

							// 更新本地用户信息
							setUserInfo({ avatar_file: avatarUrl })
							this.userInfo = getUserInfo()

							uni.hideLoading()
							uni.showToast({
								title: '头像更新成功',
								icon: 'success'
							})
						} catch (e) {
							console.error('头像更新失败:', e)
							uni.hideLoading()
							uni.showToast({
								title: e.message || '上传失败',
								icon: 'error'
							})
						}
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

			async updateNickname() {
				if (!this.newNickname.trim()) {
					uni.showToast({
						title: '昵称不能为空',
						icon: 'none'
					})
					return
				}

				try {
					// 本地版：直接更新本地用户信息
					setUserInfo({ nickname: this.newNickname })
					this.userInfo = getUserInfo()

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
					let filePath = ''
					let fileData = ''

					// #ifdef MP-WEIXIN || MP-ALIPAY || MP-BAIDU || MP-TOUTIAO || MP-QQ
					// 小程序端：使用 chooseMessageFile
					const chooseRes = await uni.chooseMessageFile({
						count: 1,
						type: 'file',
						extension: ['xlsx', '.xlsx']
					});
					filePath = chooseRes.tempFiles[0].path
					const fs = wx.getFileSystemManager();
					try {
						fileData = fs.readFileSync(filePath, 'base64');
					} catch (error) {
						uni.showToast({
							title: '读取文件失败',
							icon: 'none',
							duration: 2000
						});
						return;
					}
					// #endif

					// #ifdef APP-PLUS
					// App 端：使用 chooseFile 选择文件
					const chooseFileRes = await new Promise((resolve, reject) => {
						plus.io.chooseFile({
							multiple: false,
							filter: 'file',
							extension: ['xlsx']
						}, (path) => {
							resolve(path)
						}, (err) => {
							reject(err)
						})
					}).catch(() => null)

					if (!chooseFileRes) {
						uni.showToast({
							title: '未选择文件',
							icon: 'none'
						})
						return
					}
					filePath = chooseFileRes

					// App 端读取文件为 base64
					fileData = await new Promise((resolve, reject) => {
						plus.io.resolveLocalFileSystemURL(filePath, entry => {
							entry.file(file => {
								const reader = new plus.io.FileReader()
								reader.onloadend = (e) => {
									// data:image/...;base64,xxxx
									const result = e.target.result || ''
									const base64 = result.split(',')[1] || result
									resolve(base64)
								}
								reader.onerror = (e) => reject(e)
								reader.readAsDataURL(file)
							}, e => reject(e))
						}, e => reject(e))
					})
					// #endif

					// #ifdef H5
					// H5 端：使用 input[type=file]
					const h5Input = document.createElement('input')
					h5Input.type = 'file'
					h5Input.accept = '.xlsx'
					const h5File = await new Promise((resolve, reject) => {
						h5Input.onchange = (e) => {
							const f = e.target.files[0]
							if (f) resolve(f)
							else reject(new Error('未选择文件'))
						}
						h5Input.click()
					})
					const arrayBuffer = await h5File.arrayBuffer()
					fileData = arrayBuffer
					// #endif

					if (!fileData) {
						uni.showToast({
							title: '读取文件失败',
							icon: 'none',
							duration: 2000
						});
						return;
					}

					// 使用 xlsx 解析 Excel 文件
					const workbook = XLSX.read(fileData, {
						type: 'base64'
					});
					const worksheet = workbook.Sheets[workbook.SheetNames[0]];

					// 将工作表转换为 JSON 数据
					const jsonData = XLSX.utils.sheet_to_json(worksheet, {
						header: 1
					});
					jsonData.shift()

					// 检查 goods_price 列是否包含非数字
					const hasNonNumericPrice = jsonData.some(row => {
						const price = row[2];
						return !(typeof price === 'number' && !isNaN(price) && Number(price) >= 0);
					});

					// 检查名字是否有空
					const hasEmptyName = jsonData.some(row => {
						const name = row[1];
						return !name || name.trim() === '';
					});

					const hasNum = jsonData.some(row => {
						const num = row[3]
						return !(num === '' || num === null || num === undefined || (typeof num ===
							'number' && !isNaN(num) && Number(num) >= 0))
					});


					if (hasNonNumericPrice) {
						uni.showToast({
							title: '价格列包含非数字或者负数,请修改后重新上传',
							icon: 'none',
							duration: 2000
						});
						return;
					} else if (hasEmptyName) {
						uni.showToast({
							title: '商品名称不能为空',
							icon: 'none',
							duration: 2000
						});
						return;
					} else if (hasNum) {
						uni.showToast({
							title: '数量列包含非数字或者负数,请修改后重新上传',
							icon: 'none',
							duration: 2000
						});
						return;
					}

					// 调用本地导入工具处理数据
					const res = await goodsExportImport.importGoods(jsonData);
					if (res.code === 500) {
						uni.showToast({
							title: res.message,
							icon: 'none',
							duration: 2000
						})
					} else if (res.code === -1) {
						this.gotoLogin()
						return
					} else {
						uni.showToast({
							title: res.message,
							icon: 'none',
							duration: 2000
						})
					}

				} catch (error) {
					console.log(error)
				}
			},



			async handleExport() {
				try {
					uni.showLoading({ title: '导出中...' })
					const res = await goodsExportImport.exportGoods();
					uni.hideLoading()
					if (res.code === 200) {
						this.tmpurl = res.downloadUrl
						this.$refs.exportPopup.open()
						// 尝试直接打开文件（App 端），失败则复制路径
						// #ifdef APP-PLUS
						this.openExportedFile(res.filePath)
						// #endif
						this.coypContent(this.tmpurl)
					} else if (res.code === -1) {
						this.gotoLogin()
						return
					} else {
						uni.showToast({
							title: '导出失败',
							icon: 'none'
						})
					}
				} catch (e) {
					uni.hideLoading()
					uni.showToast({
						title: '导出失败',
						icon: 'none'
					})
				}
			},

			// App 端打开导出的 Excel 文件
			openExportedFile(filePath) {
				// #ifdef APP-PLUS
				if (!filePath) return
				try {
					plus.runtime.openFile(filePath, {}, (err) => {
						console.log('打开文件失败:', err)
					})
				} catch (e) {
					console.log('打开文件异常:', e)
				}
				// #endif
			},

			coypContent() {
				uni.setClipboardData({
					data: this.tmpurl,
					success: () => {
						uni.showToast({
							title: '复制成功',
							icon: 'success'
						})
					},
					fail: () => {
						uni.showToast({
							title: '复制失败',
							icon: 'none'
						})
					}
				})
			},

			closeexportPopup() {
				this.$refs.exportPopup.close()
			},

			async showFeedback() {
				// 本地版：直接打开反馈弹窗
				this.$refs.feedbackPopup.open()
			},
			closeFeedbackPopup() {
				this.$refs.feedbackPopup.close()
				this.feedbackContent = ''
			},
			async submitFeedback() {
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
					console.log(this.mobile);
					uni.showToast({
						title: '请输入有效的手机号',
						icon: 'none'
					})
					return
				}

				try {
					// 本地版：保存反馈到本地存储
					await addFeedback({
						user_id: this.userInfo._id,
						content: this.feedbackContent,
						mobile: this.mobile,
						create_date: Date.now()
					})

					this.closeFeedbackPopup()
					uni.showToast({
						title: '反馈提交成功',
						icon: 'success'
					})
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

	.edit-badge {
		position: absolute;
		right: -6rpx;
		bottom: -6rpx;
		width: 40rpx;
		height: 40rpx;
		background: #007AFF;
		border-radius: 20rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.edit-badge .icon-camera {
		color: #fff;
		font-size: 24rpx;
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