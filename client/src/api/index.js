import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Query APIs
export const queryAPI = {
  naturalLanguage: (query) => 
    api.post('/query/natural-language', { query }),
  preview: (query) => 
    api.post('/query/preview', { query }),
  executeRaw: (collection, pipeline) => 
    api.post('/query/execute-raw', { collection, pipeline }),
};

// Customer APIs
export const customerAPI = {
  getAll: (params) => 
    api.get('/customers', { params }),
  getById: (id) => 
    api.get(`/customers/${id}`),
  getChurnRisk: (id) => 
    api.get(`/customers/${id}/churn-risk`),
  create: (data) => 
    api.post('/customers', data),
  update: (id, data) => 
    api.put(`/customers/${id}`, data),
  delete: (id) => 
    api.delete(`/customers/${id}`),
};

// Email APIs
export const emailAPI = {
  generate: (customers) => 
    api.post('/emails/generate', { customers }),
  send: (emails) => 
    api.post('/emails/send', { emails }),
  sendSingle: (to, subject, body) => 
    api.post('/emails/send-single', { to, subject, body }),
  generateSequence: (customer) => 
    api.post('/emails/sequence/generate', { customer }),
  generateBulkSequences: (customers) => 
    api.post('/emails/sequence/generate-bulk', { customers }),
  saveSequence: (sequence) => 
    api.post('/emails/sequence/save', { sequence }),
  getSequences: (params) => 
    api.get('/emails/sequences', { params }),
  getSequenceById: (id) => 
    api.get(`/emails/sequences/${id}`),
  executeStep: (id, stepNumber) => 
    api.post(`/emails/sequences/${id}/execute-step`, { stepNumber }),
  updateSequenceStatus: (id, status) => 
    api.put(`/emails/sequences/${id}/status`, { status }),
};

// Analytics APIs
export const analyticsAPI = {
  getDashboard: () => 
    api.get('/analytics/dashboard'),
  getChurnRisk: () => 
    api.get('/analytics/churn-risk'),
  getHighRiskCustomers: (limit) => 
    api.get('/analytics/churn-risk/high', { params: { limit } }),
  getRevenueTrends: (period) => 
    api.get('/analytics/revenue-trends', { params: { period } }),
  getTopCustomers: (params) => 
    api.get('/analytics/top-customers', { params }),
  getInactiveCustomers: (params) => 
    api.get('/analytics/inactive-customers', { params }),
};

export default api;
