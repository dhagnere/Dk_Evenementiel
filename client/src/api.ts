const API_BASE = '/api';

export const EVENEMENT_SESSION_EXPIREE = 'dk:session-expiree';
export const MESSAGE_SESSION_EXPIREE = 'Votre session a expiré. Reconnectez-vous, puis relancez votre action.';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    // 401 hors des routes de connexion : la session a expiré alors que la page restait ouverte.
    // L'AuthContext écoute cet événement, vide la session et renvoie vers l'écran de connexion.
    if (res.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event(EVENEMENT_SESSION_EXPIREE));
      throw new ApiError(MESSAGE_SESSION_EXPIREE, 401);
    }
    throw new ApiError((data && data.message) || `Erreur ${res.status}`, res.status);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  postForm: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', body: form }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
