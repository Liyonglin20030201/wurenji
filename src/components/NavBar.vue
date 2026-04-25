<template>
  <nav class="navbar">
    <div class="navbar-container">
      <div class="navbar-brand">
        <span class="brand-icon">🛸</span>
        <span class="brand-text">无人机巡检系统</span>
      </div>
      <ul class="navbar-menu" :class="{ 'menu-open': isMenuOpen }">
        <li class="navbar-item">
          <router-link 
            to="/tasks" 
            class="navbar-link"
            :class="{ active: isRouteActive('/tasks') }"
            @click="closeMenu"
          >
            <span class="link-icon">📋</span>
            <span>任务列表</span>
          </router-link>
        </li>
        <li class="navbar-item">
          <router-link 
            to="/tasks/create" 
            class="navbar-link"
            :class="{ active: isRouteActive('/tasks/create') }"
            @click="closeMenu"
          >
            <span class="link-icon">➕</span>
            <span>创建任务</span>
          </router-link>
        </li>
        <li class="navbar-item">
          <router-link 
            to="/drones" 
            class="navbar-link"
            :class="{ active: isRouteActive('/drones') }"
            @click="closeMenu"
          >
            <span class="link-icon">🚁</span>
            <span>无人机管理</span>
          </router-link>
        </li>
        <li class="navbar-item">
          <router-link 
            to="/stats" 
            class="navbar-link"
            :class="{ active: isRouteActive('/stats') }"
            @click="closeMenu"
          >
            <span class="link-icon">📊</span>
            <span>历史统计</span>
          </router-link>
        </li>
      </ul>
      <button class="menu-toggle" @click="toggleMenu">
        <span v-if="!isMenuOpen">☰</span>
        <span v-else>✕</span>
      </button>
    </div>
  </nav>
</template>

<script>
import { ref } from 'vue'
import { useRoute } from 'vue-router'

export default {
  name: 'NavBar',
  setup() {
    const route = useRoute()
    const isMenuOpen = ref(false)

    const toggleMenu = () => {
      isMenuOpen.value = !isMenuOpen.value
    }

    const closeMenu = () => {
      isMenuOpen.value = false
    }

    const isRouteActive = (path) => {
      return route.path === path
    }

    return {
      isMenuOpen,
      toggleMenu,
      closeMenu,
      isRouteActive
    }
  }
}
</script>

<style scoped>
.navbar {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 60px;
}

.navbar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: white;
  font-weight: 600;
  font-size: 18px;
}

.brand-icon {
  font-size: 24px;
}

.navbar-menu {
  display: flex;
  list-style: none;
  gap: 8px;
}

.navbar-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  color: #a8b2d1;
  text-decoration: none;
  border-radius: 6px;
  transition: all 0.3s ease;
  font-weight: 500;
}

.navbar-link:hover {
  color: white;
  background-color: rgba(255, 255, 255, 0.1);
}

.navbar-link.active {
  color: white;
  background-color: rgba(52, 152, 219, 0.3);
}

.link-icon {
  font-size: 16px;
}

.menu-toggle {
  display: none;
  background: none;
  border: none;
  color: white;
  font-size: 24px;
  cursor: pointer;
  padding: 8px;
}

@media (max-width: 768px) {
  .navbar-menu {
    position: absolute;
    top: 60px;
    left: 0;
    right: 0;
    background: #1a1a2e;
    flex-direction: column;
    padding: 16px;
    gap: 8px;
    display: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  .navbar-menu.menu-open {
    display: flex;
  }

  .navbar-item {
    width: 100%;
  }

  .navbar-link {
    padding: 12px 16px;
  }

  .menu-toggle {
    display: block;
  }
}
</style>
