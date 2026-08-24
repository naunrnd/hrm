import axios from 'axios'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { clearAuth, loadAuth, saveAuth } from '../lib/authStorage'
import type { LoginResponse } from '../types/auth'

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1'

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const auth = loadAuth()
  if (auth?.accessToken) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`
  }
  return config
})

// access token(기본 30분) 만료로 401을 받으면, 로그인 화면으로 바로 튕기지 않고
// refresh token으로 조용히 재발급받아 원래 요청을 이어서 재시도한다. 여러 요청이
// 동시에 401을 받아도 refresh 호출은 한 번만 나가도록 대기열로 묶는다.
let isRefreshing = false
let pendingQueue: Array<(accessToken: string | null) => void> = []

function resolvePendingQueue(accessToken: string | null) {
  pendingQueue.forEach((resolve) => resolve(accessToken))
  pendingQueue = []
}

function forceLogout(showMessage: boolean) {
  clearAuth()
  if (!window.location.pathname.startsWith('/login')) {
    if (showMessage) {
      window.alert('세션이 만료되어 다시 로그인해야 합니다. 작성 중이던 내용은 저장되지 않았습니다.')
    }
    window.location.href = '/login'
  }
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  try {
    // apiClient가 아닌 별도 axios 인스턴스로 호출한다 - apiClient를 쓰면 만료된
    // accessToken이 요청 인터셉터에서 다시 실리고, 이 응답 인터셉터를 재귀적으로
    // 타게 되어 불필요하게 얽힌다.
    const { data } = await axios.post<LoginResponse>(`${baseURL}/auth/refresh`, { refreshToken })
    saveAuth(data)
    return data.accessToken
  } catch {
    return null
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined
    if (error.response?.status !== 401) {
      return Promise.reject(error)
    }

    const url = config?.url ?? ''
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/refresh')
    const auth = loadAuth()

    if (config && !isAuthEndpoint && !config._retry && auth?.refreshToken) {
      config._retry = true

      if (isRefreshing) {
        // 이미 다른 요청이 refresh 중이면 그 결과를 기다렸다가 같이 재시도한다.
        return new Promise((resolve, reject) => {
          pendingQueue.push((accessToken) => {
            if (!accessToken) {
              reject(error)
              return
            }
            config.headers.Authorization = `Bearer ${accessToken}`
            resolve(apiClient(config))
          })
        })
      }

      isRefreshing = true
      const newAccessToken = await refreshAccessToken(auth.refreshToken)
      isRefreshing = false
      resolvePendingQueue(newAccessToken)

      if (newAccessToken) {
        config.headers.Authorization = `Bearer ${newAccessToken}`
        return apiClient(config)
      }
      // refresh token마저 만료/무효화된 경우에만 아래로 내려가 진짜 로그아웃 처리한다.
    }

    // refresh 대상이 아니거나(로그인/재발급 요청 자체가 401), refresh token이 없거나,
    // 재발급 후 재시도했는데도 또 401이면 진짜 세션 만료로 보고 로그인 화면으로 이동한다.
    const wasLoggedIn = auth !== null
    forceLogout(wasLoggedIn)
    return Promise.reject(error)
  },
)
