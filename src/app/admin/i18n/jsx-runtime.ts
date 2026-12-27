import * as React from "react/jsx-runtime";
import { localize } from "./runtime";

export type { JSX } from "react/jsx-runtime";
export const Fragment = React.Fragment;
export const jsx: typeof React.jsx = (type, props, key) => React.jsx(type, localize(type, props as any), key);
export const jsxs: typeof React.jsxs = (type, props, key) => React.jsxs(type, localize(type, props as any), key);
