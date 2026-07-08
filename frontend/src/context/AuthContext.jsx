import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Provider
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from localStorage on refresh
  useEffect(() => {
    const storedUser = localStorage.getItem('user');

    if (storedUser && storedUser !== "undefined") {
      try {
        const parsedUser = JSON.parse(storedUser);

        if (parsedUser && parsedUser.email) {
          setUser(parsedUser);
        } else {
          localStorage.removeItem('user');
        }
      } catch (error) {
        console.error("Invalid user data:", error);
        localStorage.removeItem('user');
      }
    }

    setLoading(false);
  }, []);

  // 🔥 FIXED LOGIN FUNCTION
  const login = async (email, password) => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', { // ✅ FIXED URL
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => null);

      console.log("LOGIN RESPONSE:", data); // ✅ DEBUG

      // ❌ अगर backend simple response दे रहा हो
      const userObj = data?.data?.user || data?.user;
      const token = data?.data?.token || data?.token;

      if (!response.ok || !userObj) {
        return { success: false, message: data?.message || 'Login failed' };
      }

      const userData = {
        id: userObj.id,
        email: userObj.email,
        role: userObj.role || 'user',
        token: token,
      };

      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));

      if (token) {
        localStorage.setItem('token', token);
      }

      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, message: 'Server not connected' };
    }
  };

  // Logout function
  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};