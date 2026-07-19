<template>
	<view class="goods-list-page">
		<!-- 直接在页面中展示商品列表，不使用 scroll-view -->
		<view v-if="goodsList.length > 0">
			<view class="goods-item" v-for="item in goodsList" :key="item._id" @click="showGoodsDetail(item)">
				<goods-item :item="item"></goods-item>
			</view>

			<!-- 加载更多 -->
			<view class="load-more" v-if="isLoading">
				<text class="loading-text">加载中...</text>
			</view>
			<view class="no-more" v-else>
				<text class="no-more-text">没有更多了</text>
			</view>
		</view>

		<view class="nothing" v-else-if="goodsList.length === 0 && isLoading">
			<text class="font">加载中...</text>
		</view>
		<view class="nothing" v-else-if="goodsList.length === 0 && !isLoading">
			<text class="font">--您还未添加商品--</text>
			<image class="empty-icon" src="/static/empty-cart.png"></image>
		</view>

		<!-- 商品详情弹窗 -->
		<goods-popup :show="showPopup" :goods="currentGoods" @update:show="showPopup = $event" @refresh="refreshList" />
	</view>
</template>

<script>
	import {
		getGoodsList
	} from '@/utils/localdb.js';

	export default {
		data() {
			return {
				goodsList: [],
				page: 1,
				pageSize: 20,
				isLoading: false,
				isNoMore: false,
				showPopup: false,
				currentGoods: {}
			};
		},
		onLoad() {
			this.getGoods();
		},
		onPullDownRefresh() {
			this.page = 1;
			this.pageSize = 20;
			this.goodsList = []
			this.isNoMore = false
			this.getGoods();
		},
		onReachBottom() {
			this.getGoods();
		},
		methods: {
			getGoods() {
				if (this.isLoading || this.isNoMore) {
					return;
				}
				this.isLoading = true;
				try {
					const result = getGoodsList({
						page: this.page,
						pageSize: this.pageSize
					});

					if (result.code === 0) {
						if (result.data.length < this.pageSize) {
							this.isNoMore = true;
						}
						this.goodsList = [...this.goodsList, ...result.data];
						this.page++;
					} else {
						uni.showToast({
							title: result.msg || '获取失败',
							icon: 'none'
						});
					}
				} catch (e) {
					uni.showToast({
						title: '获取失败',
						icon: 'none'
					});
				}
				// 数据获取完成，停止下拉刷新动画
				uni.stopPullDownRefresh();
				this.isLoading = false;
			},

			showGoodsDetail(goods) {
				this.currentGoods = goods;
				this.showPopup = true;
			},
			refreshList() {
				this.page = 1;
				this.pageSize = 20;
				this.goodsList = []
				this.isNoMore = false
				this.getGoods();
				this.showPopup = false;
			}
		}
	};
</script>

<style lang="scss">
	.goods-list-page {
		padding: 20rpx;
	}

	.goods-item {
		border: 1rpx solid #ccc;
		padding: 10rpx;
		border-radius: 20rpx;
		margin-bottom: 10rpx;
	}

	.nothing {
		padding: 30rpx 0;
		display: flex;
		justify-content: center;
		align-items: center;
		flex-direction: column;
	}

	.font {
		font-size: 38rpx;
		color: #c7ccd7;
	}

	.empty-icon {
		width: 500rpx;
		height: 500rpx;
	}

	.load-more,
	.no-more {
		text-align: center;
		padding: 30rpx 0;
	}

	.loading-text,
	.no-more-text {
		font-size: 24rpx;
		color: #999;
	}
</style>