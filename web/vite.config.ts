import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // Em desenvolvimento, tudo que começa com /api é repassado pra API (porta 3333).
    // Assim o front chama "/api/..." sem se preocupar com CORS ou endereço.
    proxy: {
      "/api": "http://localhost:3333",
    },
  },
});
