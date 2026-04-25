import { createStore } from 'vuex'
import axios from 'axios'

const API_BASE = '/api'

export default createStore({
  state: {
    tasks: [],
    drones: [],
    missions: [],
    batteryLogs: [],
    currentExecutingTask: null,
    currentDronePosition: null,
    loading: false,
    error: null
  },

  getters: {
    pendingTasks: (state) => {
      return state.tasks.filter(task => task.status === 'pending')
    },
    executingTasks: (state) => {
      return state.tasks.filter(task => task.status === 'executing')
    },
    completedTasks: (state) => {
      return state.tasks.filter(task => task.status === 'completed')
    },
    availableDrones: (state) => {
      return state.drones.filter(drone => drone.online && drone.battery > 20)
    },
    onlineDrones: (state) => {
      return state.drones.filter(drone => drone.online)
    },
    getTaskById: (state) => (id) => {
      return state.tasks.find(task => task.id === parseInt(id))
    },
    getDroneById: (state) => (id) => {
      return state.drones.find(drone => drone.id === parseInt(id))
    },
    getMissionByTaskId: (state) => (taskId) => {
      return state.missions.find(mission => mission.taskId === parseInt(taskId))
    },
    getBatteryLogsByDroneId: (state) => (droneId) => {
      return state.batteryLogs.filter(log => log.droneId === parseInt(droneId))
    }
  },

  mutations: {
    SET_TASKS(state, tasks) {
      state.tasks = tasks
    },
    SET_DRONES(state, drones) {
      state.drones = drones
    },
    SET_MISSIONS(state, missions) {
      state.missions = missions
    },
    SET_BATTERY_LOGS(state, logs) {
      state.batteryLogs = logs
    },
    ADD_TASK(state, task) {
      state.tasks.push(task)
    },
    UPDATE_TASK(state, updatedTask) {
      const index = state.tasks.findIndex(task => task.id === updatedTask.id)
      if (index !== -1) {
        state.tasks.splice(index, 1, updatedTask)
      }
    },
    DELETE_TASK(state, taskId) {
      state.tasks = state.tasks.filter(task => task.id !== taskId)
    },
    ADD_DRONE(state, drone) {
      state.drones.push(drone)
    },
    UPDATE_DRONE(state, updatedDrone) {
      const index = state.drones.findIndex(drone => drone.id === updatedDrone.id)
      if (index !== -1) {
        state.drones.splice(index, 1, updatedDrone)
      }
    },
    DELETE_DRONE(state, droneId) {
      state.drones = state.drones.filter(drone => drone.id !== droneId)
    },
    ADD_MISSION(state, mission) {
      state.missions.push(mission)
    },
    UPDATE_MISSION(state, updatedMission) {
      const index = state.missions.findIndex(mission => mission.id === updatedMission.id)
      if (index !== -1) {
        state.missions.splice(index, 1, updatedMission)
      }
    },
    ADD_BATTERY_LOG(state, log) {
      state.batteryLogs.push(log)
    },
    SET_CURRENT_EXECUTING_TASK(state, task) {
      state.currentExecutingTask = task
    },
    SET_CURRENT_DRONE_POSITION(state, position) {
      state.currentDronePosition = position
    },
    SET_LOADING(state, loading) {
      state.loading = loading
    },
    SET_ERROR(state, error) {
      state.error = error
    }
  },

  actions: {
    async fetchTasks({ commit }) {
      commit('SET_LOADING', true)
      try {
        const response = await axios.get(`${API_BASE}/tasks`)
        commit('SET_TASKS', response.data)
        commit('SET_ERROR', null)
      } catch (error) {
        commit('SET_ERROR', '获取任务列表失败')
        console.error('Error fetching tasks:', error)
      } finally {
        commit('SET_LOADING', false)
      }
    },

    async fetchDrones({ commit }) {
      commit('SET_LOADING', true)
      try {
        const response = await axios.get(`${API_BASE}/drones`)
        commit('SET_DRONES', response.data)
        commit('SET_ERROR', null)
      } catch (error) {
        commit('SET_ERROR', '获取无人机列表失败')
        console.error('Error fetching drones:', error)
      } finally {
        commit('SET_LOADING', false)
      }
    },

    async fetchMissions({ commit }) {
      try {
        const response = await axios.get(`${API_BASE}/missions`)
        commit('SET_MISSIONS', response.data)
      } catch (error) {
        console.error('Error fetching missions:', error)
      }
    },

    async fetchBatteryLogs({ commit }) {
      try {
        const response = await axios.get(`${API_BASE}/batteryLogs`)
        commit('SET_BATTERY_LOGS', response.data)
      } catch (error) {
        console.error('Error fetching battery logs:', error)
      }
    },

    async createTask({ commit }, taskData) {
      try {
        const newTask = {
          ...taskData,
          status: 'pending',
          droneId: null,
          createdAt: new Date().toISOString(),
          completedAt: null
        }
        const response = await axios.post(`${API_BASE}/tasks`, newTask)
        commit('ADD_TASK', response.data)
        return response.data
      } catch (error) {
        console.error('Error creating task:', error)
        throw error
      }
    },

    async assignTaskToDrone({ commit, dispatch, getters }, { taskId, droneId }) {
      try {
        const task = getters.getTaskById(taskId)
        const drone = getters.getDroneById(droneId)
        
        if (!task || !drone) {
          throw new Error('任务或无人机不存在')
        }

        const estimatedConsumption = task.estimatedDuration * 2
        const newBattery = Math.max(0, drone.battery - estimatedConsumption)

        const updatedTask = {
          ...task,
          status: 'executing',
          droneId: droneId
        }

        const updatedDrone = {
          ...drone,
          battery: newBattery
        }

        const taskResponse = await axios.put(`${API_BASE}/tasks/${taskId}`, updatedTask)
        const droneResponse = await axios.put(`${API_BASE}/drones/${droneId}`, updatedDrone)

        commit('UPDATE_TASK', taskResponse.data)
        commit('UPDATE_DRONE', droneResponse.data)

        const existingMission = getters.getMissionByTaskId(taskId)
        if (!existingMission) {
          const mission = {
            taskId: taskId,
            photoCount: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
          const missionResponse = await axios.post(`${API_BASE}/missions`, mission)
          commit('ADD_MISSION', missionResponse.data)
        }

        commit('SET_CURRENT_EXECUTING_TASK', taskResponse.data)
        commit('SET_CURRENT_DRONE_POSITION', drone.currentPosition)

        return { task: taskResponse.data, drone: droneResponse.data }
      } catch (error) {
        console.error('Error assigning task:', error)
        throw error
      }
    },

    async completeTask({ commit, getters }, { taskId, droneId }) {
      try {
        const task = getters.getTaskById(taskId)
        
        if (!task) {
          throw new Error('任务不存在')
        }

        const updatedTask = {
          ...task,
          status: 'completed',
          completedAt: new Date().toISOString()
        }

        const response = await axios.put(`${API_BASE}/tasks/${taskId}`, updatedTask)
        commit('UPDATE_TASK', response.data)
        commit('SET_CURRENT_EXECUTING_TASK', null)

        return response.data
      } catch (error) {
        console.error('Error completing task:', error)
        throw error
      }
    },

    async createDrone({ commit }, droneData) {
      try {
        const newDrone = {
          ...droneData,
          currentPosition: { lat: 39.9042, lng: 116.4074 }
        }
        const response = await axios.post(`${API_BASE}/drones`, newDrone)
        commit('ADD_DRONE', response.data)
        return response.data
      } catch (error) {
        console.error('Error creating drone:', error)
        throw error
      }
    },

    async updateDrone({ commit }, droneData) {
      try {
        const response = await axios.put(`${API_BASE}/drones/${droneData.id}`, droneData)
        commit('UPDATE_DRONE', response.data)
        return response.data
      } catch (error) {
        console.error('Error updating drone:', error)
        throw error
      }
    },

    async deleteDrone({ commit }, droneId) {
      try {
        await axios.delete(`${API_BASE}/drones/${droneId}`)
        commit('DELETE_DRONE', droneId)
      } catch (error) {
        console.error('Error deleting drone:', error)
        throw error
      }
    },

    async updateMissionPhotoCount({ commit, getters }, { taskId, photoCount }) {
      try {
        const mission = getters.getMissionByTaskId(taskId)
        if (mission) {
          const updatedMission = {
            ...mission,
            photoCount: mission.photoCount + photoCount,
            updatedAt: new Date().toISOString()
          }
          const response = await axios.put(`${API_BASE}/missions/${mission.id}`, updatedMission)
          commit('UPDATE_MISSION', response.data)
          return response.data
        }
      } catch (error) {
        console.error('Error updating mission:', error)
        throw error
      }
    },

    async addBatteryLog({ commit }, logData) {
      try {
        const response = await axios.post(`${API_BASE}/batteryLogs`, logData)
        commit('ADD_BATTERY_LOG', response.data)
        return response.data
      } catch (error) {
        console.error('Error adding battery log:', error)
        throw error
      }
    },

    async fetchAllData({ dispatch }) {
      await Promise.all([
        dispatch('fetchTasks'),
        dispatch('fetchDrones'),
        dispatch('fetchMissions'),
        dispatch('fetchBatteryLogs')
      ])
    }
  }
})
