import { createRouter, createWebHistory } from "vue-router";
import { loadUser } from "./auth";
import AdminView from "./views/AdminView.vue";
import HomeView from "./views/HomeView.vue";
import LoginView from "./views/LoginView.vue";
import RoomView from "./views/RoomView.vue";

declare module "vue-router" {
  interface RouteMeta {
    public?: boolean;
    admin?: boolean;
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: HomeView },
    { path: "/connexion", component: LoginView, meta: { public: true } },
    { path: "/lots/:id", component: RoomView },
    { path: "/admin", component: AdminView, meta: { admin: true } },
  ],
});

router.beforeEach(async (to) => {
  const user = await loadUser();

  if (to.meta.public) {
    return user ? (user.role === "ADMIN" ? "/admin" : "/") : true;
  }
  if (!user) return "/connexion";
  if (to.meta.admin && user.role !== "ADMIN") return "/";
  return true;
});
