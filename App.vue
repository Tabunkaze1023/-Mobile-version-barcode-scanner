<script>
	import {
		getUserInfo
	} from '@/utils/localdb.js'

	export default {
		onLaunch: function() {
			console.log('App Launch')
			// 初始化本地用户信息
			try {
				getUserInfo()
			} catch (e) {
				console.error('初始化用户信息失败:', e)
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
