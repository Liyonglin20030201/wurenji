<template>
  <div class="task-create">
    <div class="container">
      <h1 class="page-title">创建巡检任务</h1>
      
      <form @submit.prevent="handleSubmit" class="task-form">
        <div class="form-group">
          <label class="form-label">巡检区域名称 <span class="required">*</span></label>
          <input
            type="text"
            v-model="form.areaName"
            class="form-input"
            placeholder="请输入巡检区域名称，如：工业园区A区"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">飞行路线坐标点列表 <span class="required">*</span></label>
          <textarea
            v-model="flightRouteJson"
            class="form-input form-textarea"
            placeholder='请输入JSON数组格式的坐标点列表，如：
[
  {"lat": 39.9042, "lng": 116.4074},
  {"lat": 39.9050, "lng": 116.4085},
  {"lat": 39.9042, "lng": 116.4074}
]'
            required
          ></textarea>
          <div v-if="jsonError" class="error-message">
            {{ jsonError }}
          </div>
          <div class="form-hint">
            每个坐标点包含 lat（纬度）和 lng（经度），最后一个点应与起点相同形成闭合航线
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">预计飞行时长（分钟） <span class="required">*</span></label>
          <input
            type="number"
            v-model.number="form.estimatedDuration"
            class="form-input"
            placeholder="请输入预计飞行时长，如：30"
            min="1"
            max="480"
            required
          />
          <div class="form-hint">
            预计耗电量：{{ estimatedPowerConsumption }}%（按每分钟耗电2%计算）
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-warning" @click="resetForm">
            重置
          </button>
          <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
            {{ isSubmitting ? '提交中...' : '创建任务' }}
          </button>
        </div>
      </form>

      <div v-if="showSuccess" class="success-message">
        ✅ 任务创建成功！
        <router-link to="/tasks" class="success-link">查看任务列表</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, reactive } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'

export default {
  name: 'TaskCreate',
  setup() {
    const store = useStore()
    const router = useRouter()

    const form = reactive({
      areaName: '',
      estimatedDuration: 30
    })

    const flightRouteJson = ref('')
    const jsonError = ref('')
    const isSubmitting = ref(false)
    const showSuccess = ref(false)

    const estimatedPowerConsumption = computed(() => {
      return (form.estimatedDuration || 0) * 2
    })

    const validateFlightRoute = () => {
      try {
        const parsed = JSON.parse(flightRouteJson.value)
        if (!Array.isArray(parsed)) {
          throw new Error('坐标点必须是数组格式')
        }
        if (parsed.length < 2) {
          throw new Error('至少需要2个坐标点')
        }
        parsed.forEach((point, index) => {
          if (typeof point.lat !== 'number' || typeof point.lng !== 'number') {
            throw new Error(`第${index + 1}个坐标点格式错误，必须包含 lat 和 lng 数字字段`)
          }
        })
        jsonError.value = ''
        return parsed
      } catch (error) {
        jsonError.value = `JSON格式错误: ${error.message}`
        return null
      }
    }

    const handleSubmit = async () => {
      const flightRoute = validateFlightRoute()
      if (!flightRoute) return

      isSubmitting.value = true
      try {
        await store.dispatch('createTask', {
          areaName: form.areaName,
          flightRoute: flightRoute,
          estimatedDuration: form.estimatedDuration
        })
        showSuccess.value = true
        setTimeout(() => {
          router.push('/tasks')
        }, 2000)
      } catch (error) {
        console.error('创建任务失败:', error)
        alert('创建任务失败，请重试')
      } finally {
        isSubmitting.value = false
      }
    }

    const resetForm = () => {
      form.areaName = ''
      form.estimatedDuration = 30
      flightRouteJson.value = ''
      jsonError.value = ''
      showSuccess.value = false
    }

    return {
      form,
      flightRouteJson,
      jsonError,
      isSubmitting,
      showSuccess,
      estimatedPowerConsumption,
      handleSubmit,
      resetForm
    }
  }
}
</script>

<style scoped>
.task-create {
  max-width: 800px;
  margin: 0 auto;
}

.task-form {
  margin-top: 20px;
}

.required {
  color: #e74c3c;
}

.form-hint {
  font-size: 12px;
  color: #7f8c8d;
  margin-top: 8px;
  line-height: 1.5;
}

.error-message {
  color: #e74c3c;
  font-size: 14px;
  margin-top: 8px;
  padding: 8px 12px;
  background-color: #fdf2f2;
  border-radius: 4px;
  border-left: 4px solid #e74c3c;
}

.success-message {
  margin-top: 24px;
  padding: 16px;
  background-color: #d4edda;
  color: #155724;
  border-radius: 6px;
  text-align: center;
  font-weight: 500;
}

.success-link {
  color: #155724;
  text-decoration: underline;
  margin-left: 8px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}
</style>
