export interface NetworkInfo {
  local_ip: string;
  port: number;
  protocol: string;
  camera_url: string;
  cert_url: string;
  qr_code_data_url: string;
  setup_instructions: string[];
}

export async function fetchNetworkInfo(): Promise<NetworkInfo> {
  const protocol = window.location.protocol.replace(':', '');
  const port = window.location.port || (protocol === 'https' ? '443' : '80');
  const res = await fetch(`/api/network/info?port=${port}&protocol=${protocol}`);
  if (!res.ok) throw new Error('Failed to fetch local network discovery info');
  return res.json();
}
