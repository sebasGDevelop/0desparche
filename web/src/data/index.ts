import type { Api } from "./api";
import { httpApi } from "./http";
import { localApi } from "./local/engine";

const base = import.meta.env.VITE_API_URL as string | undefined;

export const api: Api = base ? httpApi(base.replace(/\/$/, "")) : localApi();

export { ApiError, setToken } from "./api";
