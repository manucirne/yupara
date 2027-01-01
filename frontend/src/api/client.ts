/** Fetch wrapper: session cookie in, CSRF token out. */
/**
 * Vazio em produção: o site e a API compartilham o domínio (o CloudFront serve
 * /api/* a partir do API Gateway), então as chamadas são relativas e o cookie
 * de sessão é first-party. Só o servidor de desenvolvimento, onde o Vite e o
 * uvicorn ficam em portas diferentes, precisa de uma URL absoluta.
 *
 * O default depende de `import.meta.env.DEV` em vez de ser fixo: um build de
 * produção sem VITE_API_URL apontaria para localhost e o site publicado não
 * carregaria conteúdo nenhum — uma falha silenciosa e difícil de ver.
 */
const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ??
  (import.meta.env.DEV ? 'http://localhost:8000' : '');

export { API_URL };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/**
 * The CSRF cookie is readable on purpose — echoing it back in a header is what
 * proves the request came from our own page. The session cookie itself is
 * HttpOnly and never visible here.
 */
export function csrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)yupara_csrf=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export function isLoggedIn(): boolean {
  return csrfToken() !== '';
}

type Options = { method?: string; body?: unknown; formData?: FormData };

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', body, formData } = options;
  const headers: Record<string, string> = {};

  if (method !== 'GET' && method !== 'HEAD') {
    headers['X-CSRF-Token'] = csrfToken();
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    // Sends the HttpOnly session cookie; without it every admin call is anonymous.
    credentials: 'include',
    body: formData ?? (body === undefined ? undefined : JSON.stringify(body)),
  });

  if (response.status === 204) return undefined as T;

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ApiError(payload.detail ?? `Erro ${response.status}`, response.status);
  }

  return (await response.json()) as T;
}
