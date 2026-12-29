//importaciones axios para hacer peticiones HTTP
import axios from "axios";

// Por defecto se usa la API de producción. Para probar con un backend local, define una
// URL absoluta en .env.development.local, p. ej. VITE_API_URL=http://127.0.0.1:8000/api
const configuredApiUrl = (import.meta.env.VITE_API_URL || "").trim();
export const API_URL = /^https?:\/\//.test(configuredApiUrl)
  ? configuredApiUrl.replace(/\/+$/, "")
  : "https://api.lauapp.es/api";
export const BASE_URL = API_URL.replace(/\/api$/, ""); // Verificar URL base de la API
// http://127.0.0.1:8000
// https://api.lauapp.es

//Creamos una instancia de axios para configuracion basica
const api = axios.create({
  baseURL: API_URL, //url para toodas las peticiones
  headers: {
    "Content-Type": "application/json", //el tipo contenido que enviamos
    Accept: "application/json", //tipo de contenitdo que espero recibir
  },
  timeout: 10000, //10 segundos de espera como max
});

// Interceptor para agregar el token automáticamente a todas las peticiones
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("auth_token") ||
      sessionStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Evita redirigir varias veces cuando la app lanza varias peticiones a la vez
let redirigiendoAVerificacion = false;

// Interceptor para manejar errores de autenticación globalmente
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const url = error.config?.url || "";

    // Token vencido o revocado: App.vue cierra la sesión local y lleva a entrar, una sola vez
    const conToken = Boolean(error.config?.headers?.Authorization);
    if (status === 401 && conToken && !/\/auth\/(login|logout)/.test(url)) {
      window.dispatchEvent(new CustomEvent("lau-sesion-vencida"));
    }

    // Correo sin verificar: el backend responde 403 con { verified: false }
    const esRutaVerificacion = /\/auth\/email\/(send-code|verify-code)/.test(url);
    if (status === 403 && data?.verified === false && !esRutaVerificacion && !redirigiendoAVerificacion) {
      redirigiendoAVerificacion = true;
      import("@/router")
        .then(({ default: router }) => {
          if (router.currentRoute.value.path !== "/verify-email") {
            return router.replace("/verify-email");
          }
        })
        .finally(() => {
          setTimeout(() => {
            redirigiendoAVerificacion = false;
          }, 1500);
        });
    }

    return Promise.reject(error);
  },
);

// Exportar la instancia de axios directamente para uso en otros servicios
export { api };

// Exportamos funciones simples para cada endpoint (métodos helper)
export default {
  // La instancia de axios con interceptores
  ...api,

  //funcion para probar la conexion con la API
  test: () => {
    return api.get("/test");
  },

  //funcion para hacer el login y obtener token
  login: (email, password) => {
    return api.post("/auth/login", {
      email: email,
      password: password,
    });
  },

  //funciones para obtener los posts (ya no necesitan token manualmente)
  getPost: () => {
    return api.get("/posts");
  },

  // Obtener un post específico por ID
  getPostById: (postId) => {
    return api.get(`/posts/${postId}`);
  },

  // Crear un nuevo post (imagen o normal)
  createPost: (formData) => {
    return api.post("/posts", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  getUsers(params = {}) {
    return api.get("/users", { params });
  },

  // Verificar disponibilidad de username y email
  checkUsernameAvailability: (username) => {
    return api.post("/auth/check-username", { username });
  },

  checkEmailAvailability: (email) => {
    return api.post("/auth/check-email", { email });
  },

  // Verificación de correo por código
  sendEmailCode: () => {
    return api.post("/auth/email/send-code");
  },

  verifyEmailCode: (code) => {
    return api.post("/auth/email/verify-code", { code });
  },

  // Endpoints de búsqueda de música
  searchMusic: (query, limit = 20, country = "US") => {
    return api.get("/music/search", {
      params: { query, limit, country },
    });
  },

  getMusicTrack: (trackId) => {
    return api.get("/music/track", {
      params: { trackId },
    });
  },

  searchMusicByGenre: (genre, limit = 10) => {
    return api.get("/music/genre", {
      params: { genre, limit },
    });
  },

  getPopularMusic: (limit = 20, country = "US") => {
    return api.get("/music/popular", {
      params: { limit, country },
    });
  },

  // Endpoint para buscar actualizaciones de la app
  checkAppUpdate: (currentVersion) => {
    return api.get("/check-update", {
      params: {
        app_version: currentVersion,
      },
    });
  },

  // Métodos HTTP genéricos para usar en otros servicios
  get: (url, config) => api.get(url, config),
  post: (url, data, config) => api.post(url, data, config),
  put: (url, data, config) => api.put(url, data, config),
  delete: (url, config) => api.delete(url, config),
  patch: (url, data, config) => api.patch(url, data, config),
};
