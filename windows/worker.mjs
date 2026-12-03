import { parse, stringify } from 'yaml';
import template from '../config/mihomo.yaml';

const ruleRoot = 'https://raw.githubusercontent.com/zhongyuming/my_openclash/main/rules/';
const testUrl = 'https://www.gstatic.com/generate_204';

function yaml(data) {
  return new Response(stringify(data), {
    headers: {
      'Content-Type': 'application/yaml; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

function profile(origin, token, hasBackup) {
  const config = parse(template);
  for (const key of ['redir-port', 'tproxy-port', 'bind-address', 'external-controller', 'dns']) {
    delete config[key];
  }
  config['allow-lan'] = false;

  for (const rule of Object.values(config['rule-providers'])) {
    if (rule.url.includes('/YOUR_GITHUB_USERNAME/YOUR_GITHUB_REPOSITORY/main/rules/')) {
      rule.url = ruleRoot + rule.url.split('/').at(-1);
    }
  }

  const sources = [['primary', '长期主用']];
  if (hasBackup) sources.push(['backup', '短期备用']);

  config['proxy-providers'] = Object.fromEntries(sources.map(([id, name]) => [id, {
    type: 'http',
    url: origin + '/nodes/' + token + '/' + id + '.yaml',
    interval: 3600,
    override: { 'additional-prefix': name + ' | ' },
  }]));

  const originalGroups = config['proxy-groups'];
  const names = new Set(originalGroups.filter(group => group.use).map(group => group.name));
  const serviceGroups = originalGroups.filter(group => !names.has(group.name));
  for (const group of serviceGroups) {
    if (group.name === '主代理') {
      group.proxies = sources.map(([, name]) => name);
      continue;
    }
    group.proxies = group.proxies.filter(name => !names.has(name));
  }

  config['proxy-groups'] = [
    ...sources.map(([id, name]) => ({
      name,
      type: 'url-test',
      use: [id],
      url: testUrl,
      interval: 300,
      lazy: true,
    })),
    ...serviceGroups,
  ];
  return config;
}

async function nodes(upstream) {
  let failure = "request";
  try {
    if (new URL(upstream).protocol !== 'https:') throw new Error('HTTPS required');
    const response = await fetch(upstream, {
      headers: { 'User-Agent': 'mihomo' },
      signal: AbortSignal.timeout(12000),
    });
    failure = response.ok ? 'invalid node list' : 'HTTP ' + response.status;
    if (!response.ok) throw new Error('Upstream HTTP error');
    const { proxies } = parse(await response.text());
    if (!Array.isArray(proxies) || !proxies.length || proxies.some(proxy =>
      !proxy || typeof proxy.name !== 'string' || typeof proxy.type !== 'string'
    )) {
      throw new Error('Missing Mihomo nodes');
    }
    return yaml({ proxies });
  } catch {
    return new Response('Upstream subscription failed: ' + failure, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = /^\/(profile|nodes)\/([a-f0-9]{64})(?:\/(primary|backup))?\.yaml$/.exec(url.pathname);
    const token = env.ACCESS_TOKEN;
    if (request.method !== 'GET' || !route || !/^[a-f0-9]{64}$/.test(token ?? '')
      || route[2] !== token || (route[1] === 'nodes') !== Boolean(route[3])) {
      return new Response('Not found', { status: 404 });
    }
    if (route[1] === 'profile') {
      if (!env.PRIMARY_SUB_URL) return new Response('Primary subscription is missing', { status: 503 });
      return yaml(profile(url.origin, token, Boolean(env.BACKUP_SUB_URL)));
    }
    const upstream = route[3] === 'primary' ? env.PRIMARY_SUB_URL : env.BACKUP_SUB_URL;
    return upstream ? nodes(upstream) : new Response('Not found', { status: 404 });
  },
};
