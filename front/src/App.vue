<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <header class="border-b border-slate-200 bg-white px-6 py-4">
      <RouterLink to="/" class="text-xl font-bold">EnchèreLive</RouterLink>
    </header>
    <main class="mx-auto max-w-4xl px-6 py-12">
      <RouterView />
    </main>
  </div>
</template>
