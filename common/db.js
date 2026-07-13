/**
 * 本地数据库服务层
 * 使用 uni.storage 作为本地存储引擎，替代 uniCloud 云数据库
 * 支持类似 MongoDB 的查询语法：where、skip、limit、orderBy
 */

const DB_PREFIX = 'local_db_'

// 生成唯一 ID
function generateId() {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10)
}

// 获取集合的所有数据
function getCollection(collectionName) {
  try {
    const data = uni.getStorageSync(DB_PREFIX + collectionName)
    return data ? JSON.parse(data) : []
  } catch (e) {
    return []
  }
}

// 保存集合数据
function saveCollection(collectionName, data) {
  try {
    uni.setStorageSync(DB_PREFIX + collectionName, JSON.stringify(data))
  } catch (e) {
    console.error('保存数据失败:', e)
  }
}

// 条件匹配
function matchCondition(doc, condition) {
  for (const key in condition) {
    const condValue = condition[key]
    const docValue = doc[key]
    // 支持正则表达式
    if (condValue instanceof RegExp) {
      if (!condValue.test(String(docValue || ''))) return false
    } else if (docValue !== condValue) {
      return false
    }
  }
  return true
}

class LocalDB {
  constructor(collectionName) {
    this.collectionName = collectionName
    this._query = {}
    this._skip = 0
    this._limit = 100
    this._orderField = null
    this._orderDir = 'asc'
  }

  where(condition) {
    this._query = { ...this._query, ...condition }
    return this
  }

  skip(n) {
    this._skip = n
    return this
  }

  limit(n) {
    this._limit = n
    return this
  }

  orderBy(field, dir) {
    this._orderField = field
    this._orderDir = dir || 'asc'
    return this
  }

  // 执行查询
  get() {
    const allData = getCollection(this.collectionName)
    let result = allData.filter(doc => matchCondition(doc, this._query))

    // 排序
    if (this._orderField) {
      result.sort((a, b) => {
        const va = a[this._orderField] || 0
        const vb = b[this._orderField] || 0
        return this._orderDir === 'desc' ? vb - va : va - vb
      })
    }

    // 分页
    const total = result.length
    const paged = result.slice(this._skip, this._skip + this._limit)

    return { data: paged, total }
  }

  // 添加文档
  add(doc) {
    const allData = getCollection(this.collectionName)
    const newDoc = {
      _id: generateId(),
      ...doc,
      create_date: Date.now()
    }
    allData.push(newDoc)
    saveCollection(this.collectionName, allData)
    return { code: 0, data: newDoc, msg: '添加成功' }
  }

  // 根据 ID 获取文档
  doc(id) {
    const allData = getCollection(this.collectionName)
    const doc = allData.find(d => d._id === id)
    return {
      get: () => {
        if (!doc) return { data: [] }
        return { data: [doc] }
      },
      update: (updates) => {
        const idx = allData.findIndex(d => d._id === id)
        if (idx === -1) return { code: -1, msg: '文档不存在' }
        allData[idx] = { ...allData[idx], ...updates }
        saveCollection(this.collectionName, allData)
        return { code: 0, msg: '更新成功' }
      },
      remove: () => {
        const idx = allData.findIndex(d => d._id === id)
        if (idx === -1) return { code: -1, msg: '文档不存在' }
        allData.splice(idx, 1)
        saveCollection(this.collectionName, allData)
        return { code: 0, msg: '删除成功' }
      }
    }
  }

  // 批量添加
  addMany(docs) {
    const allData = getCollection(this.collectionName)
    const newDocs = docs.map(doc => ({
      _id: generateId(),
      ...doc,
      create_date: Date.now()
    }))
    allData.push(...newDocs)
    saveCollection(this.collectionName, allData)
    return { code: 0, data: newDocs, msg: '批量添加成功' }
  }
}

// 暴露本地数据库 API
const localDB = {
  collection(name) {
    return new LocalDB(name)
  }
}

export default localDB