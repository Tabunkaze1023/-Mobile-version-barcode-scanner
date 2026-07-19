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
				<view class="export-content">{{exportTip}}</view>
				<view class="popup-buttons">
					<button class="confirm-btn" @click="closeexportPopup">好的</button>
				</view>
			</view>
		</uni-popup>
	</view>
</template>

<script>
	import { goodsExportImport, updateLocalUser } from '@/utils/localDB.js'
	import { imageToBase64, chooseAndReadExcelFile, saveExcelFile } from '@/utils/fileHelper.js'
	import * as XLSX from 'xlsx';

	export default {
		data() {
			return {
				userInfo: {},
				newNickname: '',
				feedbackContent: '',
				mobile: '',
				exportTip: ''
			}
		},
		onLoad() {
			this.getUserInfo()
		},
		onShow() {
			// 每次进入页面刷新用户信息（头像/昵称可能在其他地方被修改）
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

			async getUserInfo() {
				try {
					let userInfo = uni.getStorageSync('uni-id-pages-userInfo')
					if (this.isJSON(userInfo)) {
						userInfo = JSON.parse(userInfo)
					}
					this.userInfo = userInfo || {}
				} catch (error) {
					console.error('获取用户信息时发生错误:', error);
				}
			},

			showNicknameInput() {
				if (!this.userInfo || !this.userInfo.nickname) {
					this.newNickname = '本地用户'
				} else {
					this.newNickname = this.userInfo.nickname
				}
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
					success: async (res) => {
						const tempFilePath = res.tempFilePaths[0]
						uni.showLoading({
							title: '上传中...'
						})
						try {
							// 本地模式：转 base64 后保存到本地用户信息
							const avatarUrl = await imageToBase64(tempFilePath)

							this.userInfo = updateLocalUser({ avatar_file: avatarUrl })
							// 触发视图更新
							this.userInfo = Object.assign({}, this.userInfo)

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
					this.userInfo = updateLocalUser({ nickname: this.newNickname })
					this.userInfo = Object.assign({}, this.userInfo)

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
					uni.showLoading({ title: '处理中...' })
					// 跨平台选择并读取 Excel 文件
					const { base64 } = await chooseAndReadExcelFile()

					// 使用 xlsx 解析 Excel 文件
					const workbook = XLSX.read(base64, {
						type: 'base64'
					});
					const worksheet = workbook.Sheets[workbook.SheetNames[0]];

					// 将工作表转换为 JSON 数据
					const jsonData = XLSX.utils.sheet_to_json(worksheet, {
						header: 1
					});
					// 移除表头行
					if (jsonData.length > 0) jsonData.shift()

					console.log(jsonData)

					if (jsonData.length === 0) {
						uni.hideLoading()
						uni.showToast({
							title: '文件中没有数据',
							icon: 'none'
						});
						return;
					}

					// 检查 goods_price 列是否包含非数字
					const hasNonNumericPrice = jsonData.some(row => {
						const price = row[2];
						return !(typeof price === 'number' && !isNaN(price) && Number(price) >= 0);
					});

					// 检查名字是否有空
					const hasEmptyName = jsonData.some(row => {
						const name = row[1];
						return !name || String(name).trim() === '';
					});

					const hasNum = jsonData.some(row => {
						const num = row[3]
						return !(num === '' || num === null || num === undefined || (typeof num ===
							'number' && !isNaN(num) && Number(num) >= 0))
					});


					if (hasNonNumericPrice) {
						uni.hideLoading()
						uni.showToast({
							title: '价格列包含非数字或者负数,请修改后重新上传',
							icon: 'none',
							duration: 2000
						});
						return;
					} else if (hasEmptyName) {
						uni.hideLoading()
						uni.showToast({
							title: '商品名称不能为空',
							icon: 'none',
							duration: 2000
						});
						return;
					} else if (hasNum) {
						uni.hideLoading()
						uni.showToast({
							title: '数量列包含非数字或者负数,请修改后重新上传',
							icon: 'none',
							duration: 2000
						});
						return;
					}

					// 调用本地数据层处理数据
					const res = await goodsExportImport.importGoods(jsonData);
					uni.hideLoading()
					uni.showToast({
						title: res.message,
						icon: 'none',
						duration: 2000
					})
				} catch (error) {
					uni.hideLoading()
					console.log(error)
					uni.showToast({
						title: error.message || '导入失败',
						icon: 'none',
						duration: 2000
					})
				}
			},



			async handleExport() {
				try {
					uni.showLoading({ title: '导出中...' })
					const res = await goodsExportImport.exportGoods();
					if (res.code === 200) {
						const list = res.data || []
						if (list.length === 0) {
							uni.hideLoading()
							uni.showToast({
								title: '没有可导出的商品',
								icon: 'none'
							})
							return
						}
						// 构造 Excel 数据（含表头）
						const excelData = [['商品条形码', '商品名称', '商品价格', '商品数量', '商品备注', '修改时间']]
						list.forEach(goods => {
							const date = new Date(goods.last_modify_date || Date.now())
							const year = date.getFullYear()
							const month = String(date.getMonth() + 1).padStart(2, '0')
							const day = String(date.getDate()).padStart(2, '0')
							const formatTime = `${year}-${month}-${day}`
							excelData.push([
								goods.goods_sn || '',
								goods.goods_name || '',
								goods.goods_price || 0,
								goods.goods_num || '',
								goods.goods_notes || '',
								formatTime
							])
						})
						await saveExcelFile(excelData, 'goods_export')
						uni.hideLoading()
						this.exportTip = '已保存到应用文档目录并尝试打开，如未自动打开请到文件管理器查看。'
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
					console.error(e)
					uni.showToast({
						title: e.message || '导出失败',
						icon: 'none'
					})
				}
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
					const res = await goodsExportImport.addFeedback(this.feedbackContent, this.mobile)
					console.log(res)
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