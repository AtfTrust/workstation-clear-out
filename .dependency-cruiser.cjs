/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    { name: "core-remains-pure", severity: "error", from: { path: "^src/core/" }, to: { pathNot: ["^src/core/", "^src/configs/"] } },
    { name: "infra-never-depends-on-ui", severity: "error", from: { path: "^src/infra/" }, to: { path: "^src/ui/" } },
    { name: "ui-only-uses-infra-interfaces", severity: "error", from: { path: "^src/ui/" }, to: { path: "^src/infra/(wechat|mock)/" } },
    { name: "no-zod-in-runtime", severity: "error", from: { path: "^src/" }, to: { path: "node_modules/zod" } }
  ],
  options: { doNotFollow: { path: "node_modules" }, tsPreCompilationDeps: true, tsConfig: { fileName: "tsconfig.json" } }
};
