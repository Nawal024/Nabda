/**
 * تشغيل خادم التطوير عبر HTTPS على الشبكة المحلية لتجربة التطبيق من الجوال.
 * (cross-platform: يعمل على Windows و macOS و Linux)
 */
import { spawn } from 'node:child_process';

spawn('npx', ['vite', '--host'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, HTTPS: '1' },
});
