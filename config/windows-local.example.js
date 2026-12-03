// 在这份订阅的「扩展脚本」中粘贴此模板，再在本机填写地址。
const primaryUrl = "";
const backupUrl = "";

function main(config) {
  const sources = [["primary", "长期主用", primaryUrl.trim()]];
  if (backupUrl.trim()) sources.push(["backup", "短期备用", backupUrl.trim()]);

  if (sources.some(([, , url]) => !url.startsWith("https://"))) {
    throw new Error("请在本机扩展脚本中填写 HTTPS 长期订阅地址；短期订阅可留空。");
  }

  const mainGroup = config["proxy-groups"].find(group => group.name === "主代理");
  if (!mainGroup) throw new Error("当前配置缺少主代理策略组。");

  const providers = {};
  const groups = sources.map(([id, name, url]) => {
    providers[id] = {
      type: "http",
      url,
      path: "./proxy_provider/windows-" + id + ".yaml",
      interval: 3600,
      override: { "additional-prefix": name + " | " },
    };
    return {
      name,
      type: "url-test",
      use: [id],
      url: "https://www.gstatic.com/generate_204",
      interval: 300,
      lazy: true,
    };
  });

  config["proxy-providers"] = providers;
  mainGroup.proxies = groups.map(group => group.name);
  config["proxy-groups"].unshift(...groups);
  return config;
}
