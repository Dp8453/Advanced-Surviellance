import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User, refreshToken?: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Create configured axios instance
export const api = axios.create({
  baseURL: API_URL,
});

// Configure Global Response Interceptor for Standardized API Envelope Unwrapping
const setupGlobalUnwrappingInterceptor = (axiosInstance: typeof axios) => {
  axiosInstance.interceptors.response.use((response) => {
    if (
      response.data &&
      typeof response.data === 'object' &&
      response.data.success === true &&
      'data' in response.data
    ) {
      const envelope = response.data;
      const unwrappedData = envelope.data;

      if (unwrappedData !== undefined && unwrappedData !== null) {
        if (typeof unwrappedData === 'object' && !Array.isArray(unwrappedData)) {
          // Merge metadata into object payload while preserving payload properties
          Object.assign(unwrappedData, {
            _success: envelope.success,
            _message: envelope.message,
            ...(envelope.meta && { _meta: envelope.meta }),
          });
        }
        response.data = unwrappedData;
      }
    }
    return response;
  });
};

setupGlobalUnwrappingInterceptor(axios);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for saved session on mount
    const savedToken = localStorage.getItem('antigravity_surveillance_token');
    const savedUser = localStorage.getItem('antigravity_surveillance_user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      api.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
    }
    
    setIsLoading(false);
  }, []);

  // Axios Interceptor for Automatic Token Refresh on 401
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          const storedRefreshToken = localStorage.getItem('antigravity_surveillance_refresh_token');

          if (storedRefreshToken) {
            try {
              const res = await axios.post(`${API_URL}/auth/refresh`, {
                refreshToken: storedRefreshToken,
              });

              const newAccessToken = res.data.accessToken || res.data.token;
              const newRefreshToken = res.data.refreshToken;

              setToken(newAccessToken);
              localStorage.setItem('antigravity_surveillance_token', newAccessToken);
              if (newRefreshToken) {
                localStorage.setItem('antigravity_surveillance_refresh_token', newRefreshToken);
              }

              api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
              originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
              return api(originalRequest);
            } catch (refreshErr) {
              logout();
            }
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = (newToken: string, newUser: User, newRefreshToken?: string) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('antigravity_surveillance_token', newToken);
    localStorage.setItem('antigravity_surveillance_user', JSON.stringify(newUser));
    if (newRefreshToken) {
      localStorage.setItem('antigravity_surveillance_refresh_token', newRefreshToken);
    }
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  };

  const logout = () => {
    const storedRefreshToken = localStorage.getItem('antigravity_surveillance_refresh_token');
    if (storedRefreshToken) {
      axios.post(`${API_URL}/auth/logout`, { refreshToken: storedRefreshToken }).catch(() => {});
    }

    setToken(null);
    setUser(null);
    localStorage.removeItem('antigravity_surveillance_token');
    localStorage.removeItem('antigravity_surveillance_user');
    localStorage.removeItem('antigravity_surveillance_refresh_token');
    delete api.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: !!token,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
};
