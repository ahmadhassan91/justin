export async function posRequest<T>(url: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, body
    ? { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" }, signal }
    : { cache: "no-store", signal });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data?.error ?? "The demo request failed.");
  return data;
}
