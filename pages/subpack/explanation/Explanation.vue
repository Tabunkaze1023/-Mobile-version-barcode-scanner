<template>
	<view class="container">
		<!-- 标题 -->
		<view class="title">
			<text class="h1">ImportModel.xlsx文档使用说明</text>
		</view>
		<!-- 一、文档概述 -->
		<view class="section">
			<text class="h2">一、文档概述：</text>
			<br />
			<text class="p">该文档名为 ImportModel.xlsx，作为导入商品信息模板。</text>
			<button class="btn" @tap="downloadTemplate">点击下载模板文件</button>
		</view>
		<!-- 二、工作表结构 -->
		<view class="section">
			<text class="h2">二、查重覆盖规则说明：</text>
			<br />
			<text class="p">导入时，先按商品条形码查询是否有重复商品，有则覆盖；条形码无重复，再按商品名称查询，有重复同样覆盖，都无重复才作为新数据导入。
			</text>

		</view>

		<view class="section">
			<text class="h2">三、导入示例：</text>
			<!-- 表格预览（替代原云存储图片） -->
			<view class="preview-table">
				<view class="preview-row preview-header">
					<text class="preview-cell">商品条形码</text>
					<text class="preview-cell">商品名称</text>
					<text class="preview-cell">商品价格</text>
					<text class="preview-cell">商品数量</text>
					<text class="preview-cell">商品备注</text>
				</view>
				<view class="preview-row">
					<text class="preview-cell">6901234567890</text>
					<text class="preview-cell">示例商品A</text>
					<text class="preview-cell">9.9</text>
					<text class="preview-cell">100</text>
					<text class="preview-cell">热销</text>
				</view>
				<view class="preview-row">
					<text class="preview-cell"></text>
					<text class="preview-cell">示例商品B</text>
					<text class="preview-cell">19.9</text>
					<text class="preview-cell">50</text>
					<text class="preview-cell"></text>
				</view>
			</view>
			<view class="table">
				<view class="table-header">
					<view class="table-cell">列名</view>
					<view class="table-cell">含义</view>
				</view>
				<view class="table-body">
					<view class="table-row" v-for="(row, index) in tableBody" :key="index">
						<view class="table-cell">
							<text :class="{ bold: row.isBold }">{{ row.name }}</text>
						</view>
						<view class="table-cell">{{ row.desc }}</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import { saveExcelFile } from '@/utils/fileHelper.js'

	export default {
		data() {
			return {
				tableBody: [{
						name: '商品条形码 (选填)',
						desc: '用于唯一标识商品的条形码信息。用于商品的识别操作。',
						isBold: true
					},
					{
						name: '商品名称 (必填)',
						desc: '商品的具体名称，方便直观地了解商品内容。',
						isBold: true
					},
					{
						name: '商品价格 (必填，填数字且大于等于零)',
						desc: '记录商品的销售价格信息。',
						isBold: true
					},
					{
						name: '商品数量 (选填，填数字且大于等于零)',
						desc: '记录商品的数量。',
						isBold: true
					},
					{
						name: '商品备注 (选填)',
						desc: '可填写关于商品的额外信息，如商品的特性、使用说明、注意事项等补充内容。',
						isBold: true
					}
				]
			};
		},

		methods: {
			async downloadTemplate() {
				try {
					uni.showLoading({ title: '生成模板...' })
					// 本地生成模板文件（含表头与一行示例）
					const templateData = [
						['商品条形码', '商品名称', '商品价格', '商品数量', '商品备注'],
						['6901234567890', '示例商品A', 9.9, 100, '热销']
					]
					await saveExcelFile(templateData, 'ImportModel')
					uni.hideLoading()
					uni.showToast({
						title: '模板已生成',
						icon: 'none'
					})
				} catch (e) {
					uni.hideLoading()
					console.error('生成模板失败', e)
					uni.showToast({
						title: e.message || '生成模板失败',
						icon: 'none'
					})
				}
			}
		}
	};
</script>

<style lang="scss">
	.container {
		padding: 20rpx;
	}
	.btn{
		margin: 24rpx 0;
		border: 1px solid #000;
	}
	.title {
		text-align: center;
		margin-bottom: 30rpx;
		font-size: 40rpx;
	}

	.section {
		margin-bottom: 31rpx;
	}

	.h1 {
		font-size: 37rpx;
		color: #333;
	}

	.h2 {
		font-size: 37rpx;
		color: #555;
		margin-top: 30rpx;
		margin-bottom: 15rpx;
	}

	.p {
		font-size: 37rpx;
		color: #666;
	}

	.img {
		width: 100%;
		margin-top: 20rpx;
		margin-bottom: 40rpx;
	}

	.preview-table {
		width: 100%;
		margin-top: 20rpx;
		margin-bottom: 40rpx;
		border: 1rpx solid #ccc;
		border-radius: 8rpx;
		overflow: hidden;
	}

	.preview-row {
		display: flex;
		border-bottom: 1rpx solid #eee;
	}

	.preview-row:last-child {
		border-bottom: none;
	}

	.preview-header {
		background: #f5f5f5;
		font-weight: bold;
	}

	.preview-cell {
		flex: 1;
		padding: 16rpx 8rpx;
		font-size: 24rpx;
		color: #333;
		text-align: center;
		border-right: 1rpx solid #eee;
	}

	.preview-cell:last-child {
		border-right: none;
	}

	.table {
		width: 100%;
	}

	.table-header {
		display: flex;
		border-bottom: 1rpx solid #ccc;
		font-weight: bold;
		padding-bottom: 8rpx;
	}

	.table-body {
		width: 100%;
	}

	.table-row {
		display: flex;
		border-bottom: 1rpx solid #ccc;
		padding: 13rpx 0;
	}

	.table-cell {
		flex: 1;
		text-align: left;
	}

	.bold {
		font-weight: bold;
	}
</style>