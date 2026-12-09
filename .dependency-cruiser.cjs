/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    {
      name: "core-remains-pure",
      severity: "error",
      from: { path: "^src/core/" },
      to: { pathNot: ["^src/core/", "^src/configs/"] }
    },
    {
      name: "infra-never-depends-on-render-or-app",
      severity: "error",
      from: { path: "^src/infra/" },
      to: { path: "^src/(render|app)/" }
    },
    {
      name: "render-only-uses-infra-interfaces",
      severity: "error",
      from: { path: "^src/render/" },
      to: { path: "^src/infra/(wechat|mock|web)/" }
    },
    {
      name: "app-scenes-only-use-infra-interfaces",
      severity: "error",
      from: { path: "^src/app/", pathNot: "^src/app/boot-(wx|web)\\.ts$" },
      to: { path: "^src/infra/(wechat|mock|web)/" }
    },
    {
      name: "no-zod-in-runtime",
      severity: "error",
      from: { path: "^src/" },
      to: { path: "node_modules/zod" }
    }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" }
  }
};
