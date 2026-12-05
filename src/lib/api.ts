let inMemoryAuthToken: string | null = null;

export function setInMemoryAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function buildApiHeaders(extra?: Record<string, string>, isMultipart = false): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...extra,
  };
  if (!isMultipart && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryAuthToken) {
    headers['Authorization'] = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

export async function apiFetch<T>(
  url: string,
  options: {
    method?: string;
    body?: unknown;
    isMultipart?: boolean;
  } = {}
): Promise<T> {
  const method = options.method || 'GET';
  const isMultipart = Boolean(options.isMultipart);
  const headers = buildApiHeaders(undefined, isMultipart);

  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers,
    body:
      options.body === undefined
        ? undefined
        : isMultipart
        ? (options.body as BodyInit)
        : JSON.stringify(options.body),
  });

  if (!res.ok) {
    let errMsg = `Ошибка запроса (${res.status})`;
    try {
      const errJson = (await res.json()) as {error?: string};
      if (errJson.error) errMsg = errJson.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(errMsg);
  }

  return (await res.json()) as T;
}

export async function apiDownloadFile(url: string, body: unknown, fallbackFilename: string): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: buildApiHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let errMsg = 'Не удалось сформировать файл';
    try {
      const errJson = (await res.json()) as {error?: string};
      if (errJson.error) errMsg = errJson.error;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fallbackFilename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
