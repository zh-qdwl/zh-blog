import { defineConfig } from 'vitest/config';

// 只跑纯 TS 单元测试。.astro 组件不在这里测，靠 npm run build + npm run dev 本地预览验证。
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
