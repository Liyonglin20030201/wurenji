<template>
  <div class="modal-overlay" @click.self="handleClose">
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">
          {{ mode === 'add' ? '新增无人机' : '编辑无人机' }}
        </h3>
        <button class="modal-close" @click="handleClose">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="drone-form">
        <div class="form-group">
          <label class="form-label">设备名称 <span class="required">*</span></label>
          <input
            type="text"
            v-model="form.name"
            class="form-input"
            placeholder="请输入无人机名称，如：无人机-001"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">当前电量（%） <span class="required">*</span></label>
          <input
            type="range"
            v-model.number="form.battery"
            min="0"
            max="100"
            class="range-input"
          />
          <div class="range-display">
            <span :class="['battery-value', getBatteryClass(form.battery)]">
              {{ form.battery }}%
            </span>
            <span class="battery-hint">
              可用飞行时长：{{ Math.floor(form.battery / 2) }} 分钟
            </span>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">在线状态</label>
          <div class="toggle-group">
            <label class="toggle-label">
              <input
                type="radio"
                v-model="form.online"
                :value="true"
                class="toggle-input"
              />
              <span class="toggle-display online">
                <span class="dot"></span>
                在线
              </span>
            </label>
            <label class="toggle-label">
              <input
                type="radio"
                v-model="form.online"
                :value="false"
                class="toggle-input"
              />
              <span class="toggle-display offline">
                <span class="dot"></span>
                离线
              </span>
            </label>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">当前位置坐标</label>
          <div class="coords-inputs">
            <div class="coord-input">
              <label class="coord-label">纬度 (Lat)</label>
              <input
                type="number"
                v-model.number="form.currentPosition.lat"
                class="form-input"
                step="0.0001"
                placeholder="39.9042"
              />
            </div>
            <div class="coord-input">
              <label class="coord-label">经度 (Lng)</label>
              <input
                type="number"
                v-model.number="form.currentPosition.lng"
                class="form-input"
                step="0.0001"
                placeholder="116.4074"
              />
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-warning" @click="handleClose">
            取消
          </button>
          <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
            {{ isSubmitting ? '保存中...' : (mode === 'add' ? '新增' : '保存') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import { ref, reactive, watch } from 'vue'

export default {
  name: 'DroneModal',
  props: {
    mode: {
      type: String,
      default: 'add'
    },
    drone: {
      type: Object,
      default: null
    }
  },
  emits: ['close', 'save'],
  setup(props, { emit }) {
    const isSubmitting = ref(false)

    const form = reactive({
      id: null,
      name: '',
      battery: 100,
      online: true,
      currentPosition: {
        lat: 39.9042,
        lng: 116.4074
      }
    })

    watch(() => props.drone, (newDrone) => {
      if (newDrone) {
        form.id = newDrone.id
        form.name = newDrone.name
        form.battery = newDrone.battery
        form.online = newDrone.online
        form.currentPosition = {
          lat: newDrone.currentPosition?.lat || 39.9042,
          lng: newDrone.currentPosition?.lng || 116.4074
        }
      }
    }, { immediate: true, deep: true })

    const getBatteryClass = (battery) => {
      if (battery < 30) return 'battery-low'
      if (battery < 60) return 'battery-medium'
      return 'battery-high'
    }

    const handleClose = () => {
      emit('close')
    }

    const handleSubmit = () => {
      if (!form.name.trim()) {
        alert('请输入无人机名称')
        return
      }

      isSubmitting.value = true
      
      const droneData = {
        ...form
      }

      if (props.mode === 'add') {
        delete droneData.id
      }

      emit('save', droneData)
      isSubmitting.value = false
    }

    return {
      form,
      isSubmitting,
      getBatteryClass,
      handleClose,
      handleSubmit
    }
  }
}
</script>

<style scoped>
.modal-content {
  max-width: 500px;
}

.drone-form {
  margin-top: 16px;
}

.required {
  color: #e74c3c;
}

.range-input {
  width: 100%;
  height: 8px;
  border-radius: 4px;
  background: #e9ecef;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
}

.range-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #3498db;
  cursor: pointer;
  transition: background 0.3s ease;
}

.range-input::-webkit-slider-thumb:hover {
  background: #2980b9;
}

.range-display {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}

.battery-value {
  font-size: 20px;
  font-weight: 700;
}

.battery-hint {
  font-size: 13px;
  color: #666;
}

.toggle-group {
  display: flex;
  gap: 16px;
}

.toggle-label {
  cursor: pointer;
}

.toggle-input {
  display: none;
}

.toggle-display {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: 8px;
  border: 2px solid #e9ecef;
  transition: all 0.3s ease;
  font-weight: 500;
}

.toggle-input:checked + .toggle-display.online {
  border-color: #27ae60;
  background: #d4edda;
  color: #155724;
}

.toggle-input:checked + .toggle-display.offline {
  border-color: #e74c3c;
  background: #f8d7da;
  color: #721c24;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.toggle-display.online .dot {
  background: #27ae60;
}

.toggle-display.offline .dot {
  background: #e74c3c;
}

.toggle-input:checked + .toggle-display .dot {
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.6;
    transform: scale(1.1);
  }
}

.coords-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.coord-label {
  display: block;
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}
</style>
