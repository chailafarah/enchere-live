import { createRouter, createWebHistory } from "vue-router";
import { loadUser } from "./auth";
import AdminView from "./views/AdminView.vue";
import HomeView from "./views/HomeView.vue";
import LoginView from "./views/LoginView.vue";
import RoomView from "./views/RoomView.vue";

declare module "vue-router" {
  interface RouteMeta {
    public?: boolean;
    guestOnly?: boolean;
    admin?: boolean;
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: HomeView, meta: { public: true } },
    { path: "/connexion", component: LoginView, meta: { guestOnly: true } },
    { path: "/inscription", component: LoginView, meta: { guestOnly: true } },
    { path: "/lots/:id", component: RoomView },
    { path: "/admin", component: AdminView, meta: { admin: true } },
  ],
});

router.beforeEach(async (to) => {
  const user = await loadUser();

  if (to.meta.public) return true;
  if (to.meta.guestOnly) {
    return user ? (user.role === "ADMIN" ? "/admin" : "/") : true;
  }
  if (!user) return { path: "/connexion", query: { redirect: to.fullPath } };
  if (to.meta.admin && user.role !== "ADMIN") return "/";
  return true;
});
