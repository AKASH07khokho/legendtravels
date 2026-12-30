import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSessions() {
      const custToken = localStorage.getItem('lt_customer_token');
      const admToken = localStorage.getItem('lt_admin_token');

      await Promise.all([
        custToken
          ? api
              .getCustomerProfile()
              .then((res) => setCustomer(res.user))
              .catch(() => localStorage.removeItem('lt_customer_token'))
          : Promise.resolve(),
        admToken
          ? api
              .getAdminProfile()
              .then((res) => setAdmin(res.admin))
              .catch(() => localStorage.removeItem('lt_admin_token'))
          : Promise.resolve(),
      ]);
      setLoading(false);
    }
    restoreSessions();
  }, []);

  const loginCustomer = async (email, password) => {
    const res = await api.loginCustomer({ email, password });
    localStorage.setItem('lt_customer_token', res.token);
    setCustomer(res.user);
    return res.user;
  };

  const registerCustomer = async (payload) => {
    const res = await api.registerCustomer(payload);
    localStorage.setItem('lt_customer_token', res.token);
    setCustomer(res.user);
    return res.user;
  };

  const logoutCustomer = () => {
    localStorage.removeItem('lt_customer_token');
    setCustomer(null);
  };

  const loginAdmin = async (username, password) => {
    const res = await api.loginAdmin({ username, password });
    localStorage.setItem('lt_admin_token', res.token);
    setAdmin(res.admin);
    return res.admin;
  };

  const logoutAdmin = () => {
    localStorage.removeItem('lt_admin_token');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        setCustomer,
        admin,
        loading,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        loginAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
