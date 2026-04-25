<template>
  <div class="task-execute">
    <div class="container">
      <div class="page-header">
        <h1 class="page-title">任务执行监控</h1>
        <div class="header-actions">
          <router-link to="/tasks" class="btn btn-warning">
            ← 返回任务列表
          </router-link>
        </div>
      </div>

      <div v-if="loading" class="loading-state">
        加载中...
      </div>

      <div v-else-if="!task" class="empty-state">
        <div class="empty-icon">❌</div>
        <p>任务不存在</p>
        <router-link to="/tasks" class="btn btn-primary" style="margin-top: 16px">
          返回任务列表
        </router-link>
      </div>

      <div v-else>
        <div class="task-info-bar">
          <div class="info-item">
            <span class="info-label">任务名称</span>
            <span class="info-value">{{ task.areaName }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">预计时长</span>
            <span class="info-value">{{ task.estimatedDuration }} 分钟</span>
          </div>
          <div class="info-item">
            <span class="info-label">执行状态</span>
            <span :class="['status-badge', getStatusClass(task.status)]">
              {{ getStatusText(task.status) }}
            </span>
          </div>
          <div class="info-item" v-if="drone">
            <span class="info-label">关联无人机</span>
            <span class="info-value">{{ drone.name }}</span>
          </div>
        </div>

        <div class="monitor-grid">
          <div class="map-section">
            <h3 class="section-title">实时位置监控</h3>
            <div ref="mapContainer" class="map-container"></div>
            <div class="coords-display">
              <span class="coords-label">当前坐标：</span>
              <span class="coords-value">
                {{ currentPosition.lat.toFixed(6) }}, {{ currentPosition.lng.toFixed(6) }}
              </span>
            </div>
          </div>

          <div class="data-section">
            <div class="status-cards">
              <div class="status-card battery-card">
                <div class="card-header">
                  <span class="card-icon">🔋</span>
                  <span class="card-title">剩余电量</span>
                </div>
                <div class="card-body">
                  <div class="battery-display">
                    <span :class="['battery-percent', getBatteryClass(currentBattery)]">
                      {{ currentBattery }}%
                    </span>
                  </div>
                  <div class="battery-bar-large">
                    <div 
                      :class="['battery-fill-large', getBatteryBarClass(currentBattery)]"
                      :style="{ width: currentBattery + '%' }"
                    ></div>
                  </div>
                  <div class="battery-hint">
                    剩余可用时长：约 {{ Math.floor(currentBattery / 2) }} 分钟
                  </div>
                </div>
              </div>

              <div class="status-card photo-card">
                <div class="card-header">
                  <span class="card-icon">📷</span>
                  <span class="card-title">已拍摄照片</span>
                </div>
                <div class="card-body">
                  <div class="photo-display">
                    <span class="photo-count">{{ photoCount }}</span>
                    <span class="photo-unit">张</span>
                  </div>
                  <div class="photo-hint">
                    本次任务已拍摄 {{ photoCount }} 张照片
                  </div>
                </div>
              </div>
            </div>

            <div class="control-panel">
              <h4 class="panel-title">控制面板</h4>
              <div class="control-buttons">
                <button 
                  v-if="task.status === 'executing'"
                  class="btn btn-success" 
                  @click="completeTask"
                >
                  ✅ 标记完成
                </button>
                <button 
                  class="btn btn-primary" 
                  @click="refreshData"
                >
                  🔄 手动刷新
                </button>
              </div>
              <div class="refresh-info">
                数据每3秒自动刷新 | 上次刷新：{{ lastRefreshTime }}
              </div>
            </div>

            <div class="flight-route">
              <h4 class="panel-title">飞行路线</h4>
              <div class="route-list">
                <div 
                  v-for="(point, index) in task.flightRoute" 
                  :key="index"
                  class="route-point"
                >
                  <span class="point-index">{{ index + 1 }}</span>
                  <span class="point-coords">
                    {{ point.lat.toFixed(4) }}, {{ point.lng.toFixed(4) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useStore } from 'vuex'
import { useRoute, useRouter } from 'vue-router'
import L from 'leaflet'
import axios from 'axios'

const API_BASE = '/api'

export default {
  name: 'TaskExecute',
  setup() {
    const store = useStore()
    const route = useRoute()
    const router = useRouter()

    const mapContainer = ref(null)
    const map = ref(null)
    const marker = ref(null)
    const routePolyline = ref(null)
    const refreshInterval = ref(null)

    const loading = ref(true)
    const task = ref(null)
    const drone = ref(null)
    const currentPosition = ref({ lat: 39.9042, lng: 116.4074 })
    const currentBattery = ref(100)
    const photoCount = ref(0)
    const lastRefreshTime = ref('--:--:--')

    const statusTextMap = {
      pending: '待派发',
      executing: '执行中',
      completed: '已完成'
    }

    const getStatusText = (status) => statusTextMap[status] || status
    const getStatusClass = (status) => `status-${status}`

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

    const loadLeafletScript = () => {
      return new Promise((resolve, reject) => {
        if (typeof L !== 'undefined') {
          resolve(L)
          return
        }

        const checkInterval = setInterval(() => {
          if (typeof L !== 'undefined') {
            clearInterval(checkInterval)
            resolve(L)
          }
        }, 100)

        setTimeout(() => {
          clearInterval(checkInterval)
          reject(new Error('Leaflet加载超时'))
        }, 10000)
      })
    }

    const initMap = async () => {
      if (!mapContainer.value || !task.value) return

      try {
        await loadLeafletScript()

        map.value = L.map(mapContainer.value).setView([
          currentPosition.value.lat,
          currentPosition.value.lng
        ], 15)

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map.value)

        const customIcon = L.divIcon({
          className: 'custom-marker',
          html: `<div style="
            width: 32px;
            height: 32px;
            background: #3498db;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
          ">🚁</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        })

        marker.value = L.marker(
          [currentPosition.value.lat, currentPosition.value.lng],
          { icon: customIcon }
        ).addTo(map.value)

        if (task.value.flightRoute && task.value.flightRoute.length > 0) {
          const routeCoords = task.value.flightRoute.map(p => [p.lat, p.lng])
          routePolyline.value = L.polyline(routeCoords, {
            color: '#e74c3c',
            weight: 3,
            opacity: 0.7,
            dashArray: '10, 10'
          }).addTo(map.value)

          task.value.flightRoute.forEach((point, index) => {
            const pointIcon = L.divIcon({
              className: 'waypoint-marker',
              html: `<div style="
                width: 24px;
                height: 24px;
                background: #f39c12;
                border-radius: 50%;
                border: 2px solid white;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: bold;
                color: white;
              ">${index + 1}</div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            })
            L.marker([point.lat, point.lng], { icon: pointIcon }).addTo(map.value)
          })
        }
      } catch (error) {
        console.error('地图初始化失败:', error)
      }
    }

    const updateMarkerPosition = () => {
      if (marker.value && map.value) {
        marker.value.setLatLng([currentPosition.value.lat, currentPosition.value.lng])
        map.value.panTo([currentPosition.value.lat, currentPosition.value.lng])
      }
    }

    const generateRandomOffset = () => {
      const offset = (Math.random() - 0.5) * 0.002
      return offset
    }

    const fetchDroneBattery = async () => {
      if (!drone.value) return
      try {
        const response = await axios.get(`${API_BASE}/drones/${drone.value.id}`)
        currentBattery.value = response.data.battery
        drone.value = response.data
      } catch (error) {
        console.error('获取无人机电量失败:', error)
      }
    }

    const fetchMissionPhotos = async () => {
      if (!task.value) return
      try {
        const response = await axios.get(`${API_BASE}/missions?taskId=${task.value.id}`)
        if (response.data.length > 0) {
          photoCount.value = response.data[0].photoCount
        }
      } catch (error) {
        console.error('获取任务照片数失败:', error)
      }
    }

    const updateMissionPhotos = async (increment) => {
      if (!task.value) return
      try {
        const response = await axios.get(`${API_BASE}/missions?taskId=${task.value.id}`)
        if (response.data.length > 0) {
          const mission = response.data[0]
          const updatedMission = {
            ...mission,
            photoCount: mission.photoCount + increment,
            updatedAt: new Date().toISOString()
          }
          await axios.put(`${API_BASE}/missions/${mission.id}`, updatedMission)
          photoCount.value = updatedMission.photoCount
        }
      } catch (error) {
        console.error('更新任务照片数失败:', error)
      }
    }

    const refreshData = async () => {
      if (task.value && task.value.status === 'executing') {
        currentPosition.value = {
          lat: currentPosition.value.lat + generateRandomOffset(),
          lng: currentPosition.value.lng + generateRandomOffset()
        }
        updateMarkerPosition()

        if (drone.value) {
          try {
            const updatedDrone = {
              ...drone.value,
              currentPosition: {
                lat: currentPosition.value.lat,
                lng: currentPosition.value.lng
              }
            }
            await axios.put(`${API_BASE}/drones/${drone.value.id}`, updatedDrone)
            drone.value = updatedDrone
          } catch (error) {
            console.error('同步无人机位置失败:', error)
          }
        }

        const photoIncrement = Math.floor(Math.random() * 3) + 1
        await updateMissionPhotos(photoIncrement)
      }

      await fetchDroneBattery()
      await fetchMissionPhotos()

      lastRefreshTime.value = new Date().toLocaleTimeString('zh-CN')
    }

    const completeTask = async () => {
      if (!task.value) return
      if (confirm('确定要将此任务标记为已完成吗？')) {
        try {
          await store.dispatch('completeTask', {
            taskId: task.value.id,
            droneId: task.value.droneId
          })

          if (drone.value) {
            await store.dispatch('addBatteryLog', {
              droneId: drone.value.id,
              taskId: task.value.id,
              beforeBattery: task.value.estimatedDuration * 2,
              afterBattery: currentBattery.value,
              consumption: task.value.estimatedDuration * 2 - currentBattery.value,
              createdAt: new Date().toISOString()
            })
          }

          if (refreshInterval.value) {
            clearInterval(refreshInterval.value)
          }

          alert('任务已标记为完成！')
          router.push('/tasks')
        } catch (error) {
          console.error('标记任务完成失败:', error)
          alert('标记任务完成失败，请重试')
        }
      }
    }

    const loadData = async () => {
      loading.value = true
      const taskId = route.params.id

      try {
        await store.dispatch('fetchTasks')
        await store.dispatch('fetchDrones')
        await store.dispatch('fetchMissions')

        const foundTask = store.getters.getTaskById(taskId)
        if (foundTask) {
          task.value = foundTask
          
          if (foundTask.droneId) {
            const foundDrone = store.getters.getDroneById(foundTask.droneId)
            if (foundDrone) {
              drone.value = foundDrone
              currentBattery.value = foundDrone.battery
              currentPosition.value = foundDrone.currentPosition || { lat: 39.9042, lng: 116.4074 }
            }
          }

          const mission = store.getters.getMissionByTaskId(taskId)
          if (mission) {
            photoCount.value = mission.photoCount
          }

          await nextTick()
          initMap()

          if (foundTask.status === 'executing') {
            refreshInterval.value = setInterval(refreshData, 3000)
          }
        }
      } catch (error) {
        console.error('加载数据失败:', error)
      } finally {
        loading.value = false
        lastRefreshTime.value = new Date().toLocaleTimeString('zh-CN')
      }
    }

    onMounted(() => {
      loadData()
    })

    onUnmounted(() => {
      if (refreshInterval.value) {
        clearInterval(refreshInterval.value)
      }
      if (map.value) {
        map.value.remove()
      }
    })

    return {
      mapContainer,
      loading,
      task,
      drone,
      currentPosition,
      currentBattery,
      photoCount,
      lastRefreshTime,
      getStatusText,
      getStatusClass,
      getBatteryClass,
      getBatteryBarClass,
      refreshData,
      completeTask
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

.task-info-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  background: white;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: #666;
}

.info-value {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a2e;
}

.monitor-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
}

.map-section {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #1a1a2e;
}

.map-container {
  height: 500px;
  border-radius: 8px;
  overflow: hidden;
}

.coords-display {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  font-family: monospace;
}

.coords-label {
  color: #666;
}

.coords-value {
  font-weight: 600;
  color: #3498db;
}

.data-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.status-cards {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.status-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.card-icon {
  font-size: 20px;
}

.card-title {
  font-weight: 600;
  color: #333;
}

.battery-display {
  text-align: center;
  margin-bottom: 12px;
}

.battery-percent {
  font-size: 42px;
  font-weight: 700;
}

.battery-bar-large {
  height: 16px;
  background: #e9ecef;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 8px;
}

.battery-fill-large {
  height: 100%;
  transition: width 0.3s ease;
  border-radius: 8px;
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

.battery-hint,
.photo-hint {
  font-size: 12px;
  color: #666;
  text-align: center;
}

.photo-display {
  text-align: center;
}

.photo-count {
  font-size: 42px;
  font-weight: 700;
  color: #3498db;
}

.photo-unit {
  font-size: 16px;
  color: #666;
  margin-left: 4px;
}

.control-panel {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #333;
}

.control-buttons {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}

.refresh-info {
  font-size: 12px;
  color: #999;
  text-align: center;
}

.flight-route {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.route-list {
  max-height: 200px;
  overflow-y: auto;
}

.route-point {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: #f8f9fa;
  border-radius: 6px;
  margin-bottom: 8px;
}

.point-index {
  width: 24px;
  height: 24px;
  background: #3498db;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
}

.point-coords {
  font-family: monospace;
  font-size: 12px;
  color: #666;
}

@media (max-width: 1024px) {
  .monitor-grid {
    grid-template-columns: 1fr;
  }
}
</style>
