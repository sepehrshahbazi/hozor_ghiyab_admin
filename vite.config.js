import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "fs";

export default defineConfig({
  base: "/employer/",   // <-- این خط رو اضافه کن
  plugins: [react()],
  server: {
    // ⏸️ HTTPS غیرفعال شد چون بک‌اند فعلاً روی HTTP هست
    // برای برگشت به HTTPS، این بلاک رو از کامنت خارج کن
    /*
    https: {
      key: fs.readFileSync("cert/server.key"),
      cert: fs.readFileSync("cert/server.pem"),
    },
    */
    port: 5174,
  },
});