<script>
	import { getCurrentUserId } from '@/utils/localUser.js'

	export default {
		onLaunch: function() {
			console.log('App Launch')
			// 初始化本地用户（首次启动自动创建，替代原云端的 uni-id 登录）
			try {
				getCurrentUserId()
			} catch (e) {
				console.error('初始化本地用户失败:', e)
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
