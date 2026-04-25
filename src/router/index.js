import { createRouter, createWebHistory } from 'vue-router'
import TaskCreate from '../views/TaskCreate.vue'
import TaskList from '../views/TaskList.vue'
import DroneManage from '../views/DroneManage.vue'
import TaskExecute from '../views/TaskExecute.vue'
import TaskStats from '../views/TaskStats.vue'

const routes = [
  {
    path: '/',
    redirect: '/tasks'
  },
  {
    path: '/tasks',
    name: 'TaskList',
    component: TaskList,
    meta: { title: '任务列表' }
  },
  {
    path: '/tasks/create',
    name: 'TaskCreate',
    component: TaskCreate,
    meta: { title: '创建任务' }
  },
  {
    path: '/tasks/execute/:id',
    name: 'TaskExecute',
    component: TaskExecute,
    meta: { title: '任务执行' }
  },
  {
    path: '/drones',
    name: 'DroneManage',
    component: DroneManage,
    meta: { title: '无人机管理' }
  },
  {
    path: '/stats',
    name: 'TaskStats',
    component: TaskStats,
    meta: { title: '历史统计' }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 无人机巡检系统` : '无人机巡检任务派发系统'
  next()
})

export default router
