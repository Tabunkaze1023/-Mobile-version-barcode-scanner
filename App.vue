<script>
import userService from '@/common/services/userService.js'

export default {
	onLaunch: function() {
		console.log('App Launch')
		// 初始化本地用户（自动创建一个本地用户）
		userService.initUser()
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
