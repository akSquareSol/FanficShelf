import axios from "axios";

const api = axios.create({ baseURL: "/api" });

export const Fics = {
  list: (params) => api.get("/fics", { params }).then((r) => r.data),
  get: (id) => api.get(`/fics/${id}`).then((r) => r.data),
  create: (body) => api.post("/fics", body).then((r) => r.data),
  update: (id, body) => api.put(`/fics/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/fics/${id}`),
};

export const Import = {
  dryRun: (file, options) => {
    const form = new FormData();
    form.append("file", file);
    if (options) form.append("options", JSON.stringify(options));
    return api.post("/import/dry-run", form).then((r) => r.data);
  },
  apply: (file, options) => {
    const form = new FormData();
    form.append("file", file);
    if (options) form.append("options", JSON.stringify(options));
    return api.post("/import/apply", form).then((r) => r.data);
  },
  logs: () => api.get("/import/logs").then((r) => r.data),
};

export default api;
