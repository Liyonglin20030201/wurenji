<template>
  <div class="modal-overlay" @click.self="handleClose">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">派发任务 - {{ task.areaName }}</h3>
        <button class="modal-close" @click="handleClose">&times;</button>
      </div>

      <div class="modal-body">
        <div class="task-info">
          <div class="info-row">
            <span class="info-label">预计飞行时长：</span>
            <span class="info-value">{{ task.estimatedDuration }} 分钟</span>
          </div>
          <div class="info-row">
            <span class="info-label">预计耗电量：</span>
            <span class="info-value highlight" :class="powerWarning ? 'warning' : ''">
              {{ estimatedPowerConsumption }}%
              <span v-if="powerWarning" class="warning-text">（电量不足风险）</span>
            </span>
          </div>
        </div>

        <h4 class="section-title">选择无人机（仅显示在线且电量 > 20%）</h4>

        <div v-if="availableDrones.length === 0" class="no-drones">
          <div class="no-drones-icon">⚠️</div>
          <p>当前没有可用的无人机</p>
          <p class="hint">请确保无人机在线且电量大于20%</p>
        </div>

        <div v-else class="drone-list">
          <div
            v-for="drone in availableDrones"
            :key="drone.id"
            :class="['drone-card', { selected: selectedDroneId === drone.id }]"
            @click="selectDrone(drone.id)"
          >
            <div class="drone-info">
              <div class="drone-name">
                <span class="drone-icon">🚁</span>
                <strong>{{ drone.name }}</strong>
              </div>
              <div class="drone-status">
                <span class="status-dot online"></span>
                在线
              </div>
            </div>
            <div class="drone-details">
              <div class="detail-item">
                <span class="detail-label">当前电量：</span>
                <span :class="['detail-value', getBatteryClass(drone.battery)]">
                  {{ drone.battery }}%
                </span>
              </div>
              <div class="detail-item">
                <span class="detail-label">剩余可用时长：</span>
                <span class="detail-value">
                  {{ Math.floor(drone.battery / 2) }} 分钟
                </span>
              </div>
              <div class="detail-item">
                <span class="detail-label">任务后剩余电量：</span>
                <span 
                  :class="['detail-value', getBatteryClass(Math.max(0, drone.battery - estimatedPowerConsumption))]"
                >
                  {{ Math.max(0, drone.battery - estimatedPowerConsumption) }}%
                </span>
              </div>
            </div>
            <div class="battery-bar-container">
              <div class="battery-bar">
                <div 
                  :class="['battery-fill', getBatteryBarClass(drone.battery)]"
                  :style="{ width: drone.battery + '%' }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-warning" @click="handleClose">
          取消
        </button>
        <button 
          class="btn btn-success" 
          :disabled="!selectedDroneId || availableDrones.length === 0"
          @click="handleConfirm"
        >
          确认派发
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch } from 'vue'

export default {
  name: 'AssignTaskModal',
  props: {
    task: {
      type: Object,
      required: true
    },
    availableDrones: {
      type: Array,
      default: () => []
    }
  },
  emits: ['close', 'assign'],
  setup(props, { emit }) {
    const selectedDroneId = ref(null)

    const estimatedPowerConsumption = computed(() => {
      return (props.task?.estimatedDuration || 0) * 2
    })

    const powerWarning = computed(() => {
      if (!selectedDroneId.value) return false
      const drone = props.availableDrones.find(d => d.id === selectedDroneId.value)
      if (!drone) return false
      const remaining = drone.battery - estimatedPowerConsumption.value
      return remaining < 10
    })

    const selectDrone = (droneId) => {
      selectedDroneId.value = droneId
    }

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

    const handleClose = () => {
      emit('close')
    }

    const handleConfirm = () => {
      if (!selectedDroneId.value) return
      
      const selectedDrone = props.availableDrones.find(d => d.id === selectedDroneId.value)
      if (!selectedDrone) return
      
      const beforeBattery = selectedDrone.battery
      const consumption = estimatedPowerConsumption.value
      const afterBattery = Math.max(0, beforeBattery - consumption)
      
      emit('assign', {
        taskId: props.task.id,
        droneId: selectedDroneId.value,
        batteryLog: {
          droneId: selectedDroneId.value,
          taskId: props.task.id,
          beforeBattery: beforeBattery,
          afterBattery: afterBattery,
          consumption: consumption,
          createdAt: new Date().toISOString()
        }
      })
    }

    watch(() => props.availableDrones, (newDrones) => {
      if (newDrones.length > 0 && !selectedDroneId.value) {
        selectedDroneId.value = newDrones[0].id
      }
    }, { immediate: true })

    return {
      selectedDroneId,
      estimatedPowerConsumption,
      powerWarning,
      selectDrone,
      getBatteryClass,
      getBatteryBarClass,
      handleClose,
      handleConfirm
    }
  }
}
</script>

<style scoped>
.modal-body {
  padding: 0;
}

.task-info {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.info-row:not(:last-child) {
  border-bottom: 1px solid #e9ecef;
}

.info-label {
  color: #666;
}

.info-value {
  font-weight: 600;
}

.info-value.highlight {
  font-size: 18px;
}

.info-value.warning {
  color: #e74c3c;
}

.warning-text {
  font-size: 12px;
  margin-left: 8px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
}

.no-drones {
  text-align: center;
  padding: 40px 20px;
  color: #999;
  background: #f8f9fa;
  border-radius: 8px;
}

.no-drones-icon {
  font-size: 36px;
  margin-bottom: 12px;
}

.hint {
  font-size: 12px;
  margin-top: 8px;
}

.drone-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.drone-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
}

.drone-icon {
  font-size: 20px;
}

.drone-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #27ae60;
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

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.drone-details {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 12px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  font-size: 12px;
  color: #999;
}

.detail-value {
  font-size: 14px;
  font-weight: 600;
}

.battery-bar-container {
  margin-top: 12px;
}

.battery-bar {
  height: 8px;
  background: #e9ecef;
  border-radius: 4px;
  overflow: hidden;
}

.battery-fill {
  height: 100%;
  transition: width 0.3s ease;
}

.battery-fill.high {
  background: #27ae60;
}

.battery-fill.medium {
  background: #f39c12;
}

.battery-fill.low {
  background: #e74c3c;
}
</style>
