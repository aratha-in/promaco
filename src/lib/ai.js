export function getAiGatewayConfig() {
  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL;
  const token = process.env.NEON_AI_GATEWAY_TOKEN;
  if (!baseUrl || !token) {
    throw new Error('NEON_AI_GATEWAY_BASE_URL or NEON_AI_GATEWAY_TOKEN is not configured.');
  }
  return {
    baseUrl: baseUrl.replace(/\/+$/, ''),
    token,
  };
}

export async function listAiModels() {
  const { baseUrl, token } = getAiGatewayConfig();
  const res = await fetch(`${baseUrl}/v1/models`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

export async function chatCompletion({ model, messages, max_tokens = 256 }) {
  const { baseUrl, token } = getAiGatewayConfig();
  const res = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model, messages, max_tokens }),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}
