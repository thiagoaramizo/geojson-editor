import config from "eslint-config-next/core-web-vitals";

const eslintConfig = [{ ignores: [".next/**", "node_modules/**"] }, ...config];

export default eslintConfig;
