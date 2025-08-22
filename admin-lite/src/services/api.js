import axios from "axios";
const api = axios.create({
  baseURL: "http://localhost:3000",
  //   headers: { "Content-Type": "application/json" },
  withCredentials: true,
});
// login sonrası token ekleme
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  const isFormData = cfg.data instanceof FormData;
  if (isFormData) {
    // Bazı ortamlarda header key'leri büyük/küçük farklı olabilir, o yüzden ikisini de temizliyoruz
    delete cfg.headers["Content-Type"];
    delete cfg.headers["content-type"];
  } else {
    // JSON istekler için set edilebilir (zorunlu değil)
    cfg.headers["Content-Type"] = "application/json";
  }
  return cfg;
});
export default api;
