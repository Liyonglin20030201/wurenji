<template>
  <div class="task-stats">
    <div class="container">
      <h1 class="page-title">任务历史与统计</h1>

      <div class="summary-cards">
        <div class="summary-card">
          <div class="summary-icon total">📋</div>
          <div class="summary-info">
            <div class="summary-value">{{ totalTasks }}</div>
            <div class="summary-label">总任务数</div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-icon pending">⏳</div>
          <div class="summary-info">
            <div class="summary-value">{{ pendingTasks }}</div>
            <div class="summary-label">待派发</div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-icon executing">🔄</div>
          <div class="summary-info">
            <div class="summary-value">{{ executingTasks }}</div>
            <div class="summary-label">执行中</div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-icon completed">✅</div>
          <div class="summary-info">
            <div class="summary-value">{{ completedTasks }}</div>
            <div class="summary-label">已完成</div>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="chart-wrapper">
          <div class="chart-header">
            <h3 class="chart-title">无人机任务完成统计</h3>
            <p class="chart-subtitle">每架无人机已完成的任务数量</p>
          </div>
          <div ref="taskChartRef" class="chart-container"></div>
        </div>

        <div class="chart-wrapper">
          <div class="chart-header">
            <h3 class="chart-title">无人机电量消耗趋势</h3>
            <p class="chart-subtitle">每次任务执行后的电量变化</p>
          </div>
          <div ref="batteryChartRef" class="chart-container"></div>
        </div>
      </div>

      <div class="history-section">
        <h2 class="section-title">任务历史记录</h2>
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>任务ID</th>
                <th>巡检区域</th>
                <th>执行无人机</th>
                <th>预计时长</th>
                <th>耗电量</th>
                <th>照片数量</th>
                <th>完成时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="task in completedTasksList" :key="task.id">
                <td>{{ task.id }}</td>
                <td><strong>{{ task.areaName }}</strong></td>
                <td>{{ getDroneName(task.droneId) }}</td>
                <td>{{ task.estimatedDuration }} 分钟</td>
                <td>
                  <span class="battery-consumption">
                    -{{ getTaskConsumption(task.id) }}%
                  </span>
                </td>
                <td>{{ getTaskPhotos(task.id) }} 张</td>
                <td>{{ formatDate(task.completedAt) }}</td>
              </tr>
              <tr v-if="completedTasksList.length === 0">
                <td colspan="7" class="empty-cell">
                  暂无已完成的任务记录
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useStore } from 'vuex'
import * as echarts from 'echarts'

export default {
  name: 'TaskStats',
  setup() {
    const store = useStore()

    const taskChartRef = ref(null)
    const batteryChartRef = ref(null)
    let taskChart = null
    let batteryChart = null

    const tasks = computed(() => store.state.tasks)
    const drones = computed(() => store.state.drones)
    const missions = computed(() => store.state.missions)
    const batteryLogs = computed(() => store.state.batteryLogs)

    const totalTasks = computed(() => tasks.value.length)
    const pendingTasks = computed(() => tasks.value.filter(t => t.status === 'pending').length)
    const executingTasks = computed(() => tasks.value.filter(t => t.status === 'executing').length)
    const completedTasks = computed(() => tasks.value.filter(t => t.status === 'completed').length)

    const completedTasksList = computed(() => {
      return tasks.value
        .filter(t => t.status === 'completed')
        .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
    })

    const getDroneName = (droneId) => {
      if (!droneId) return 'N/A'
      const drone = drones.value.find(d => d.id === parseInt(droneId))
      return drone ? drone.name : `无人机-${droneId}`
    }

    const getTaskConsumption = (taskId) => {
      const log = batteryLogs.value.find(l => l.taskId === parseInt(taskId))
      return log ? log.consumption : 0
    }

    const getTaskPhotos = (taskId) => {
      const mission = missions.value.find(m => m.taskId === parseInt(taskId))
      return mission ? mission.photoCount : 0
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

    const initTaskChart = () => {
      if (!taskChartRef.value) return

      taskChart = echarts.init(taskChartRef.value)

      const droneTaskCounts = {}
      drones.value.forEach(drone => {
        droneTaskCounts[drone.name] = tasks.value.filter(
          t => t.droneId === drone.id && t.status === 'completed'
        ).length
      })

      const droneNames = Object.keys(droneTaskCounts)
      const taskCounts = droneNames.map(name => droneTaskCounts[name])

      const colors = ['#3498db', '#2ecc71', '#f39c12', '#e74c3c', '#9b59b6', '#1abc9c']

      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          },
          formatter: '{b}: {c} 个任务'
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: droneNames.length > 0 ? droneNames : ['暂无数据'],
          axisLabel: {
            rotate: 30
          }
        },
        yAxis: {
          type: 'value',
          name: '任务数量',
          minInterval: 1
        },
        series: [
          {
            name: '完成任务数',
            type: 'bar',
            data: droneNames.length > 0 ? taskCounts : [0],
            itemStyle: {
              color: (params) => colors[params.dataIndex % colors.length],
              borderRadius: [4, 4, 0, 0]
            },
            barWidth: '50%',
            label: {
              show: true,
              position: 'top',
              formatter: '{c}',
              fontWeight: 'bold'
            }
          }
        ]
      }

      taskChart.setOption(option)
    }

    const initBatteryChart = () => {
      if (!batteryChartRef.value) return

      batteryChart = echarts.init(batteryChartRef.value)

      const dronesWithLogs = {}
      drones.value.forEach(drone => {
        dronesWithLogs[drone.name] = []
      })

      batteryLogs.value.forEach(log => {
        const drone = drones.value.find(d => d.id === log.droneId)
        if (drone) {
          dronesWithLogs[drone.name].push({
            taskId: log.taskId,
            before: log.beforeBattery,
            after: log.afterBattery,
            consumption: log.consumption
          })
        }
      })

      const droneNames = Object.keys(dronesWithLogs)
      const seriesData = droneNames.map((name, index) => {
        const logs = dronesWithLogs[name]
        return {
          name: name,
          type: 'line',
          smooth: true,
          data: logs.length > 0 
            ? logs.map(log => log.after)
            : [null],
          symbol: 'circle',
          symbolSize: 10,
          lineStyle: {
            width: 3
          }
        }
      })

      const colors = ['#3498db', '#2ecc71', '#f39c12', '#e74c3c', '#9b59b6', '#1abc9c']
      seriesData.forEach((s, i) => {
        s.lineStyle.color = colors[i % colors.length]
        s.itemStyle = { color: colors[i % colors.length] }
      })

      const maxLogs = Math.max(...droneNames.map(name => dronesWithLogs[name].length), 1)
      const xAxisData = Array.from({ length: maxLogs }, (_, i) => `第${i + 1}次任务`)

      const option = {
        tooltip: {
          trigger: 'axis',
          formatter: (params) => {
            let result = params[0].axisValue + '<br/>'
            params.forEach(param => {
              if (param.value !== null) {
                result += `${param.marker} ${param.seriesName}: ${param.value}%<br/>`
              }
            })
            return result
          }
        },
        legend: {
          data: droneNames,
          bottom: 10
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '80px',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: xAxisData
        },
        yAxis: {
          type: 'value',
          name: '剩余电量 (%)',
          min: 0,
          max: 100,
          axisLabel: {
            formatter: '{value}%'
          }
        },
        series: seriesData.length > 0 ? seriesData : [{
          name: '暂无数据',
          type: 'line',
          data: []
        }]
      }

      batteryChart.setOption(option)
    }

    const handleResize = () => {
      if (taskChart) taskChart.resize()
      if (batteryChart) batteryChart.resize()
    }

    const loadData = async () => {
      await store.dispatch('fetchAllData')
      await nextTick()
      initTaskChart()
      initBatteryChart()
    }

    watch(
      () => [tasks.value.length, drones.value.length, batteryLogs.value.length],
      () => {
        nextTick(() => {
          if (taskChart) taskChart.dispose()
          if (batteryChart) batteryChart.dispose()
          initTaskChart()
          initBatteryChart()
        })
      },
      { deep: true }
    )

    onMounted(() => {
      loadData()
      window.addEventListener('resize', handleResize)
    })

    onUnmounted(() => {
      window.removeEventListener('resize', handleResize)
      if (taskChart) taskChart.dispose()
      if (batteryChart) batteryChart.dispose()
    })

    return {
      taskChartRef,
      batteryChartRef,
      totalTasks,
      pendingTasks,
      executingTasks,
      completedTasks,
      completedTasksList,
      getDroneName,
      getTaskConsumption,
      getTaskPhotos,
      formatDate
    }
  }
}
</script>

<style scoped>
.summary-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 32px;
}

.summary-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.summary-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.summary-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
}

.summary-icon.total {
  background: linear-gradient(135deg, #e8f4fd, #d4eaf7);
}

.summary-icon.pending {
  background: linear-gradient(135deg, #fff3cd, #ffeaa7);
}

.summary-icon.executing {
  background: linear-gradient(135deg, #d4edda, #a8e6cf);
}

.summary-icon.completed {
  background: linear-gradient(135deg, #d4edda, #a8e6cf);
}

.summary-info {
  display: flex;
  flex-direction: column;
}

.summary-value {
  font-size: 32px;
  font-weight: 700;
  color: #1a1a2e;
}

.summary-label {
  font-size: 13px;
  color: #666;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.chart-wrapper {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.chart-header {
  margin-bottom: 16px;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0 0 4px 0;
}

.chart-subtitle {
  font-size: 12px;
  color: #999;
  margin: 0;
}

.chart-container {
  height: 350px;
}

.history-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a2e;
  margin-bottom: 20px;
}

.table-container {
  overflow-x: auto;
}

.table {
  width: 100%;
}

.table th {
  background: #f8f9fa;
  font-weight: 600;
  white-space: nowrap;
}

.table td {
  vertical-align: middle;
}

.empty-cell {
  text-align: center;
  padding: 40px;
  color: #999;
}

.battery-consumption {
  color: #e74c3c;
  font-weight: 600;
}

@media (max-width: 768px) {
  .summary-cards {
    grid-template-columns: repeat(2, 1fr);
  }

  .summary-value {
    font-size: 24px;
  }

  .charts-grid {
    grid-template-columns: 1fr;
  }

  .chart-container {
    height: 300px;
  }
}
</style>
