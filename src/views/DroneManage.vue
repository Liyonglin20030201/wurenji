<template>
  <div class="drone-manage">
    <div class="container">
      <div class="page-header">
        <h1 class="page-title">无人机管理</h1>
        <button class="btn btn-primary" @click="openAddModal">
          ➕ 新增无人机
        </button>
      </div>

      <div class="stats-cards">
        <div class="stat-card">
          <div class="stat-icon total">🚁</div>
          <div class="stat-info">
            <div class="stat-value">{{ drones.length }}</div>
            <div class="stat-label">无人机总数</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon online">🟢</div>
          <div class="stat-info">
            <div class="stat-value">{{ onlineCount }}</div>
            <div class="stat-label">在线数量</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon available">✅</div>
          <div class="stat-info">
            <div class="stat-value">{{ availableCount }}</div>
            <div class="stat-label">可用数量</div>
          </div>
        </div>
      </div>

      <div v-if="loading" class="loading-state">
        加载中...
      </div>

      <div v-else-if="drones.length === 0" class="empty-state">
        <div class="empty-icon">🚁</div>
        <p>暂无无人机数据</p>
        <button class="btn btn-primary" style="margin-top: 16px" @click="openAddModal">
          添加第一架无人机
        </button>
      </div>

      <div v-else class="drone-grid">
        <div 
          v-for="drone in drones" 
          :key="drone.id" 
          class="drone-card-wrapper"
        >
          <div class="drone-card">
            <div class="drone-header">
              <div class="drone-title">
                <span class="drone-icon">🚁</span>
                <h3 class="drone-name">{{ drone.name }}</h3>
              </div>
              <div class="drone-status-badge">
                <span :class="['status-dot', drone.online ? 'online' : 'offline']"></span>
                <span>{{ drone.online ? '在线' : '离线' }}</span>
              </div>
            </div>

            <div class="drone-body">
              <div class="battery-section">
                <div class="battery-header">
                  <span class="battery-label">电量</span>
                  <span :class="['battery-percent', getBatteryClass(drone.battery)]">
                    {{ drone.battery }}%
                  </span>
                </div>
                <div class="battery-bar-large">
                  <div 
                    :class="['battery-fill-large', getBatteryBarClass(drone.battery)]"
                    :style="{ width: drone.battery + '%' }"
                  ></div>
                </div>
              </div>

              <div class="info-section">
                <div class="info-row">
                  <span class="info-label">可用飞行时长</span>
                  <span class="info-value">
                    {{ Math.floor(drone.battery / 2) }} 分钟
                  </span>
                </div>
                <div class="info-row">
                  <span class="info-label">当前位置</span>
                  <span class="info-value coords">
                    {{ drone.currentPosition?.lat?.toFixed(4) || 'N/A' }}, 
                    {{ drone.currentPosition?.lng?.toFixed(4) || 'N/A' }}
                  </span>
                </div>
              </div>
            </div>

            <div class="drone-footer">
              <button class="btn btn-primary btn-sm" @click="openEditModal(drone)">
                ✏️ 编辑
              </button>
              <button 
                class="btn btn-danger btn-sm" 
                @click="confirmDelete(drone)"
              >
                🗑️ 删除
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <DroneModal
      v-if="showModal"
      :mode="modalMode"
      :drone="editingDrone"
      @close="closeModal"
      @save="handleSave"
    />
  </div>
</template>

<script>
import { ref, computed, onMounted, reactive } from 'vue'
import { useStore } from 'vuex'
import DroneModal from '../components/DroneModal.vue'

export default {
  name: 'DroneManage',
  components: {
    DroneModal
  },
  setup() {
    const store = useStore()

    const showModal = ref(false)
    const modalMode = ref('add')
    const editingDrone = ref(null)

    const loading = computed(() => store.state.loading)
    const drones = computed(() => store.state.drones)

    const onlineCount = computed(() => {
      return drones.value.filter(d => d.online).length
    })

    const availableCount = computed(() => {
      return drones.value.filter(d => d.online && d.battery > 20).length
    })

    const getBatteryClass = (battery) => {
      if (battery < 30) return 'battery-low'
      if (battery < 60) return 'battery-medium'
      return 'battery-high'
    }

    const getBatteryBarClass = (battery) => {
      if (battery < 30) return 'low'
      if (battery < 60) return 'medium'
      return 'high'
    }

    const openAddModal = () => {
      modalMode.value = 'add'
      editingDrone.value = {
        name: '',
        battery: 100,
        online: true,
        currentPosition: { lat: 39.9042, lng: 116.4074 }
      }
      showModal.value = true
    }

    const openEditModal = (drone) => {
      modalMode.value = 'edit'
      editingDrone.value = { ...drone }
      showModal.value = true
    }

    const closeModal = () => {
      showModal.value = false
      editingDrone.value = null
    }

    const handleSave = async (droneData) => {
      try {
        if (modalMode.value === 'add') {
          await store.dispatch('createDrone', droneData)
        } else {
          await store.dispatch('updateDrone', droneData)
        }
        closeModal()
      } catch (error) {
        console.error('保存无人机失败:', error)
        alert('保存失败，请重试')
      }
    }

    const confirmDelete = (drone) => {
      if (confirm(`确定要删除无人机 "${drone.name}" 吗？`)) {
        handleDelete(drone.id)
      }
    }

    const handleDelete = async (droneId) => {
      try {
        await store.dispatch('deleteDrone', droneId)
      } catch (error) {
        console.error('删除无人机失败:', error)
        alert('删除失败，请重试')
      }
    }

    onMounted(() => {
      store.dispatch('fetchDrones')
    })

    return {
      showModal,
      modalMode,
      editingDrone,
      loading,
      drones,
      onlineCount,
      availableCount,
      getBatteryClass,
      getBatteryBarClass,
      openAddModal,
      openEditModal,
      closeModal,
      handleSave,
      confirmDelete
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

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.stat-icon.total {
  background: #e8f4fd;
}

.stat-icon.online {
  background: #d4edda;
}

.stat-icon.available {
  background: #fff3cd;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #1a1a2e;
}

.stat-label {
  font-size: 13px;
  color: #666;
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

.drone-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.drone-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.drone-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.drone-header {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  padding: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.drone-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.drone-icon {
  font-size: 24px;
}

.drone-name {
  color: white;
  font-size: 16px;
  font-weight: 600;
}

.drone-status-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.15);
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  color: white;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-dot.online {
  background: #27ae60;
  animation: pulse 2s infinite;
}

.status-dot.offline {
  background: #e74c3c;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.drone-body {
  padding: 20px;
}

.battery-section {
  margin-bottom: 16px;
}

.battery-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.battery-label {
  font-size: 13px;
  color: #666;
}

.battery-percent {
  font-size: 18px;
  font-weight: 700;
}

.battery-bar-large {
  height: 12px;
  background: #e9ecef;
  border-radius: 6px;
  overflow: hidden;
}

.battery-fill-large {
  height: 100%;
  transition: width 0.3s ease;
  border-radius: 6px;
}

.battery-fill-large.high {
  background: linear-gradient(90deg, #27ae60, #2ecc71);
}

.battery-fill-large.medium {
  background: linear-gradient(90deg, #f39c12, #f1c40f);
}

.battery-fill-large.low {
  background: linear-gradient(90deg, #e74c3c, #c0392b);
}

.info-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
}

.info-row:not(:last-child) {
  border-bottom: 1px solid #e9ecef;
}

.info-label {
  font-size: 13px;
  color: #666;
}

.info-value {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.info-value.coords {
  font-family: monospace;
  font-size: 12px;
}

.drone-footer {
  padding: 16px;
  border-top: 1px solid #eee;
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.btn-sm {
  padding: 8px 16px;
  font-size: 13px;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: stretch;
  }

  .stats-cards {
    grid-template-columns: 1fr;
  }

  .drone-grid {
    grid-template-columns: 1fr;
  }
}
</style>
