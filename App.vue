<script>
	export default {
		onLaunch: function() {
			console.log('App Launch')
			// 初始化本地用户信息
			const userInfo = uni.getStorageSync('uni-id-pages-userInfo')
			if (!userInfo) {
				const defaultUser = { _id: 1, nickname: '本地用户', avatar_file: '' }
				uni.setStorageSync('uni-id-pages-userInfo', JSON.stringify(defaultUser))
			}
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	/*每个页面公共css */
</style>
