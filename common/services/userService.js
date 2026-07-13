/**
 * 本地用户服务层
 * 替代 uni-id 用户系统，提供简单的本地用户管理
 */
const USER_KEY = 'local_user_info'

const userService = {
  /**
   * 获取当前用户信息
   */
  getUserInfo() {
    try {
      const data = uni.getStorageSync(USER_KEY)
      if (data) {
        return JSON.parse(data)
      }
    } catch (e) {
      // ignore
    }
    return null
  },

  /**
   * 保存用户信息
   */
  saveUserInfo(userInfo) {
    try {
      uni.setStorageSync(USER_KEY, JSON.stringify(userInfo))
    } catch (e) {
      console.error('保存用户信息失败:', e)
    }
  },

  /**
   * 初始化/注册用户（首次使用自动创建）
   */
  initUser() {
    let userInfo = this.getUserInfo()
    if (!userInfo) {
      userInfo = {
        _id: 'local_user_' + Date.now().toString(36),
        nickname: '手机用户',
        avatar_file: '',
        create_date: Date.now()
      }
      this.saveUserInfo(userInfo)
    }
    return userInfo
  },

  /**
   * 更新用户昵称
   */
  updateNickname(nickname) {
    const userInfo = this.getUserInfo()
    if (userInfo) {
      userInfo.nickname = nickname
      this.saveUserInfo(userInfo)
      return { code: 0, msg: '更新成功' }
    }
    return { code: -1, msg: '用户不存在' }
  },

  /**
   * 更新用户头像
   */
  updateAvatar(avatarPath) {
    const userInfo = this.getUserInfo()
    if (userInfo) {
      userInfo.avatar_file = avatarPath
      this.saveUserInfo(userInfo)
      return { code: 0, msg: '更新成功' }
    }
    return { code: -1, msg: '用户不存在' }
  },

  /**
   * 检查是否已登录（本地模式始终为已登录）
   */
  checkLogin() {
    return { code: 200, msg: '已登录' }
  }
}

export default userService