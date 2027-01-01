import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

// Links are plain anchors on purpose: a full page load is what lets the browser animate between two documents,
// and it is also what frees the graphics card when you leave the trip.
const anchors = { rules: { "@next/next/no-html-link-for-pages": "off" } };

const config = [...next, ...ts, anchors, { ignores: [".next/**", ".harness/**", ".masters/**", "next-env.d.ts"] }];
export default config;
