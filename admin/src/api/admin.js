import { api, unwrap } from './client';
import { env } from '../config/env';

/** Old Laravel public/ files (product images, logo) served by the API at /public/... */
export const publicAsset = (path) => (path ? `${env.apiUrl}/public/${String(path).replace(/^\/+/, '')}` : '');

const message = (response) => response.data.message;

export const adminApi = {
  session: () => api.get('/api/admin/session').then(unwrap),
  dashboard: () => api.get('/api/admin/dashboard').then(unwrap),
  staff: () => api.get('/api/admin/staff').then(unwrap),

  orders: (params) => api.get('/api/admin/orders', { params }).then(unwrap),
  order: (id) => api.get(`/api/admin/orders/${id}`).then(unwrap),
  processOrder: (id, body) => api.post(`/api/admin/orders/${id}/process`, body).then(message),
  updateTrack: (detailId, body) => api.put(`/api/admin/order-details/${detailId}/track`, body).then(message),
  assignStaff: (id, staffId) => api.post(`/api/admin/orders/${id}/assign-staff`, { staff_id: staffId }).then(message),
  commission: (id, body) => api.post(`/api/admin/orders/${id}/commission`, body).then(message),
  deleteOrder: (id) => api.delete(`/api/admin/orders/${id}`).then(message),
  cancelOrders: (params) => api.get('/api/admin/cancel-orders', { params }).then(unwrap),

  tickets: () => api.get('/api/admin/tickets').then(unwrap),
  ticketStatus: (id, status) => api.patch(`/api/admin/tickets/${id}/status`, { status }).then(message),
  ticketAssign: (id, assignedTo) => api.post(`/api/admin/tickets/${id}/assign`, { assigned_to: assignedTo }).then(message),
  deleteTicket: (id) => api.delete(`/api/admin/tickets/${id}`).then(message),
};
