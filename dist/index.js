// src/index.ts
var IP_SERVICES = [
  {
    url: "https://api.ipify.org?format=json",
    parseResponse: (data) => data.ip
  },
  {
    url: "https://api.seeip.org/jsonip?",
    parseResponse: (data) => data.ip
  },
  {
    url: "https://api.my-ip.io/v2/ip.json",
    parseResponse: (data) => data.ip
  },
  {
    url: "https://api.ip.sb/ip",
    parseResponse: (data) => typeof data === "string" ? data.trim() : String(data).trim()
  }
];
var IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;
async function fetchWithTimeout(url, options = {}, timeoutMs = 3e3) {
  const hasAbortController = typeof AbortController !== "undefined";
  if (hasAbortController) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          Accept: "application/json,text/plain",
          ...options.headers || {}
        }
      });
      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  }
  return await Promise.race([
    fetch(url, {
      ...options,
      headers: {
        Accept: "application/json,text/plain",
        ...options.headers || {}
      }
    }),
    new Promise(
      (_, reject) => setTimeout(
        () => reject(new Error(`Timeout after ${timeoutMs}ms`)),
        timeoutMs
      )
    )
  ]);
}
var getPublicIP = async () => {
  return await new Promise((resolve) => {
    let resolved = false;
    let remaining = IP_SERVICES.length;
    IP_SERVICES.forEach(async (service) => {
      try {
        const response = await fetchWithTimeout(service.url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const contentType = response.headers.get("content-type") || "";
        let data;
        if (contentType.includes("application/json")) {
          data = await response.json();
        } else {
          data = await response.text();
        }
        const ip = service.parseResponse(data);
        if (!resolved && ip && IPV4_REGEX.test(ip)) {
          resolved = true;
          resolve(ip);
          return;
        }
      } catch (_err) {
      } finally {
        remaining -= 1;
        if (!resolved && remaining === 0) {
          resolve(null);
        }
      }
    });
  });
};
var cachedIP = null;
var FIVE_MINUTES = 5 * 60 * 1e3;
var getCachedPublicIP = async () => {
  if (cachedIP && Date.now() - cachedIP.timestamp < FIVE_MINUTES) {
    return cachedIP.ip;
  }
  const ip = await getPublicIP();
  if (ip) cachedIP = { ip, timestamp: Date.now() };
  return ip;
};
var index_default = getPublicIP;
export {
  index_default as default,
  getCachedPublicIP,
  getPublicIP
};
