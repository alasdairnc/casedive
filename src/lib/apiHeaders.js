/**
 * Headers for a JSON request to our own API. The token, when signed in, gives
 * the request that account's hourly limit instead of the one for its IP address.
 */
export function jsonHeaders(token) {
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
