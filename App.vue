<script>
	import { ensureLocalUser } from './utils/localDB.js'

	export default {
		onLaunch: function() {
			console.log('App Launch')
			try {
				// 启动即初始化本地用户，保证所有页面读取到的登录态都是有效的
				// 避免 my.vue 中 typeof userInfo.nickname === 'undefined' 跳转到云登录页
				ensureLocalUser()
			} catch (e) {
				console.error('初始化本地用户失败', e)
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
