// 【必填】长期订阅链接，节点会加上「长期」前缀。
const primaryUrl = "";
// 【选填】短期订阅链接，节点会加上「短期」前缀。
const backupUrl = "";

function main(config) {
  const sources = [["primary", "长期", primaryUrl.trim()]];
  if (backupUrl.trim()) sources.push(["backup", "短期", backupUrl.trim()]);

  if (sources.some(([, , url]) => !url.startsWith("https://"))) {
    throw new Error("请填写 HTTPS 长期订阅链接。短期订阅可留空。");
  }

  const providers = Object.fromEntries(sources.map(([id, label, url]) => [id, {
    type: "http",
    url,
    path: "./proxy_provider/windows-" + id + ".yaml",
    interval: 3600,
    override: { "additional-prefix": "[" + label + "] " },
  }]));

  const regions = [
    ["香港", String.raw`香港|港|\bHK\b|Hong\s*Kong`],
    ["台湾", String.raw`台湾|台灣|台北|\bTW\b|Taiwan|Taipei`],
    ["日本", String.raw`日本|东京|東京|大阪|\bJP\b|Japan|Tokyo|Osaka`],
    ["韩国", String.raw`韩国|韓國|首尔|首爾|\bKR\b|Korea|Seoul`],
    ["新加坡", String.raw`新加坡|狮城|獅城|\bSG\b|Singapore`],
    ["美国", String.raw`美国|美國|洛杉矶|洛杉磯|硅谷|矽谷|西雅图|西雅圖|纽约|紐約|\bUS\b|United\s*States|Los\s*Angeles|San\s*Jose|Seattle|New\s*York`],
  ];
  const use = Object.keys(providers);
  const automatic = regions.map(([name, pattern]) => ({
    name: name + "自动",
    type: "url-test",
    use,
    filter: "(?i)(" + pattern + ")",
    url: "https://www.gstatic.com/generate_204",
    interval: 300,
    tolerance: 50,
    lazy: true,
  }));
  const manual = regions.map(([name, pattern]) => ({
    name: name + "手动",
    type: "select",
    use,
    filter: "(?i)(" + pattern + ")",
  }));
  manual.push({ name: "全部节点手动", type: "select", use });

  const groups = config["proxy-groups"];
  const mainGroup = groups.find(group => group.name === "主代理");
  if (!mainGroup) throw new Error("当前配置缺少主代理策略组。");

  const choices = [...automatic, ...manual].map(group => group.name);
  mainGroup.proxies = ["全部节点手动", ...choices.filter(name => name !== "全部节点手动"), "DIRECT"];
  for (const group of groups) {
    if (group !== mainGroup && group.proxies?.includes("主代理")) {
      group.proxies = [...new Set([...group.proxies, ...choices])];
    }
  }
  config["proxy-providers"] = providers;
  groups.push(...automatic, ...manual);
  return config;
}
