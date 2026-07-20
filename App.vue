<script>
	import { ensureUser } from '@/utils/storage.js'

	export default {
		onLaunch: function() {
			console.log('App Launch')
			// 初始化本地用户数据，确保首次使用不会白屏
			try {
				ensureUser()
				console.log('本地数据初始化完成')
			} catch (e) {
				console.error('初始化失败:', e)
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
	page {
		background: #f5f5f5;
	}
</style>