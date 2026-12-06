const ACCESS_TOKEN_PATTERN = /^[0-9a-f]{64}$/;

export function consumeAccessToken(): string | null {
  const token = window.location.hash.slice(1);
  window.history.replaceState(
    null,
    document.title,
    `${window.location.pathname}${window.location.search}`,
  );

  return ACCESS_TOKEN_PATTERN.test(token) ? token : null;
}
