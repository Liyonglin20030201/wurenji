<template>
  <div class="task-list">
    <div class="container">
      <div class="page-header">
        <h1 class="page-title">任务列表</h1>
        <router-link to="/tasks/create" class="btn btn-primary">
          ➕ 新建任务
        </router-link>
      </div>

      <div class="filter-bar">
        <div class="filter-group">
          <label class="filter-label">状态筛选：</label>
          <select v-model="filterStatus" class="select-input" @change="applyFilters">
            <option value="">全部状态</option>
            <option value="pending">待派发</option>
            <option value="executing">执行中</option>
            <option value="completed">已完成</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="filter-label">排序方式：</label>
          <select v-model="sortBy" class="select-input" @change="applyFilters">
            <option value="createdAt-desc">创建时间（最新）</option>
            <option value="createdAt-asc">创建时间（最早）</option>
            <option value="estimatedDuration-desc">预计时长（最长）</option>
            <option value="estimatedDuration-asc">预计时长（最短）</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="loading-state">
        加载中...
      </div>

      <div v-else-if="filteredTasks.length === 0" class="empty-state">
        <div class="empty-icon">📭</div>
        <p>暂无任务数据</p>
        <router-link to="/tasks/create" class="btn btn-primary" style="margin-top: 16px">
          创建第一个任务
        </router-link>
      </div>

      <div v-else class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>巡检区域</th>
              <th>飞行路线（摘要）</th>
              <th>预计时长</th>
              <th>状态</th>
              <th>关联无人机</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="task in filteredTasks" :key="task.id">
              <td>{{ task.id }}</td>
              <td>
                <strong>{{ task.areaName }}</strong>
              </td>
              <td class="route-summary">
                {{ getRouteSummary(task.flightRoute) }}
              </td>
              <td>{{ task.estimatedDuration }} 分钟</td>
              <td>
                <span :class="['status-badge', getStatusClass(task.status)]">
                  {{ getStatusText(task.status) }}
                </span>
              </td>
              <td>
                <span v-if="task.droneId">
                  {{ getDroneName(task.droneId) }}
                </span>
                <span v-else class="text-muted">-</span>
              </td>
              <td>{{ formatDate(task.createdAt) }}</td>
              <td class="action-cell">
                <button
                  v-if="task.status === 'pending'"
                  class="btn btn-success btn-sm"
                  @click="openAssignModal(task)"
                >
                  派发
                </button>
                <router-link
                  v-if="task.status === 'executing'"
                  :to="`/tasks/execute/${task.id}`"
                  class="btn btn-primary btn-sm"
                >
                  查看执行
                </router-link>
                <span v-if="task.status === 'completed'" class="text-muted">
                  已完成
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <AssignTaskModal
      v-if="showAssignModal"
      :task="selectedTask"
      :available-drones="availableDrones"
      @close="closeAssignModal"
      @assign="handleAssign"
    />
  </div>
</template>

<script>
import { ref, computed, onMounted, watch } from 'vue'
import { useStore } from 'vuex'
import axios from 'axios'
import AssignTaskModal from '../components/AssignTaskModal.vue'

const API_BASE = '/api'

export default {
  name: 'TaskList',
  components: {
    AssignTaskModal
  },
  setup() {
    const store = useStore()

    const filterStatus = ref('')
    const sortBy = ref('createdAt-desc')
    const showAssignModal = ref(false)
    const selectedTask = ref(null)

    const loading = computed(() => store.state.loading)
    const tasks = computed(() => store.state.tasks)
    const drones = computed(() => store.state.drones)
    const availableDrones = computed(() => store.getters.availableDrones)

    const filteredTasks = computed(() => {
      let result = [...tasks.value]

      if (filterStatus.value) {
        result = result.filter(task => task.status === filterStatus.value)
      }

      const [field, order] = sortBy.value.split('-')
      result.sort((a, b) => {
        let valA = a[field]
        let valB = b[field]

        if (field === 'createdAt') {
          valA = new Date(valA).getTime()
          valB = new Date(valB).getTime()
        }

        if (order === 'asc') {
          return valA - valB
        }
        return valB - valA
      })

      return result
    })

    const getRouteSummary = (route) => {
      if (!route || !Array.isArray(route)) return '无数据'
      const points = route.length
      if (points === 0) return '无坐标点'
      const first = route[0]
      return `${points}个坐标点 (起点: ${first.lat.toFixed(4)}, ${first.lng.toFixed(4)})`
    }

    const getStatusText = (status) => {
      const map = {
        pending: '待派发',
        executing: '执行中',
        completed: '已完成'
      }
      return map[status] || status
    }

    const getStatusClass = (status) => {
      return `status-${status}`
    }

    const getDroneName = (droneId) => {
      const drone = drones.value.find(d => d.id === parseInt(droneId))
      return drone ? drone.name : `无人机-${droneId}`
    }

    const formatDate = (dateStr) => {
      if (!dateStr) return '-'
      const date = new Date(dateStr)
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    }

    const applyFilters = () => {
    }

    const openAssignModal = (task) => {
      selectedTask.value = task
      showAssignModal.value = true
    }

    const closeAssignModal = () => {
      showAssignModal.value = false
      selectedTask.value = null
    }

    const handleAssign = async ({ taskId, droneId, batteryLog }) => {
      try {
        await store.dispatch('assignTaskToDrone', { taskId, droneId })
        
        if (batteryLog) {
          try {
            await axios.post(`${API_BASE}/batteryLogs`, batteryLog)
            console.log('电量日志已记录:', batteryLog)
          } catch (logError) {
            console.error('记录电量日志失败:', logError)
          }
        }
        
        closeAssignModal()
      } catch (error) {
        console.error('派发任务失败:', error)
        alert('派发任务失败，请重试')
      }
    }

    onMounted(() => {
      store.dispatch('fetchTasks')
      store.dispatch('fetchDrones')
    })

    return {
      filterStatus,
      sortBy,
      showAssignModal,
      selectedTask,
      loading,
      availableDrones,
      filteredTasks,
      getRouteSummary,
      getStatusText,
      getStatusClass,
      getDroneName,
      formatDate,
      applyFilters,
      openAssignModal,
      closeAssignModal,
      handleAssign
    }
  }
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 16px;
}

.filter-bar {
  display: flex;
  gap: 24px;
  margin-bottom: 24px;
  flex-wrap: wrap;
  align-items: center;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-label {
  font-weight: 500;
  color: #555;
  white-space: nowrap;
}

.table-container {
  overflow-x: auto;
}

.table th {
  white-space: nowrap;
}

.route-summary {
  max-width: 250px;
  font-size: 12px;
  color: #666;
}

.action-cell {
  white-space: nowrap;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.text-muted {
  color: #999;
}

.loading-state,
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-group {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
