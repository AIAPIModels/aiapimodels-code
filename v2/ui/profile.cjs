const entries = [
  ["账户概览", "overview"],
  ["余额与充值", "credits"],
  ["用量统计", "usage"],
  ["调用记录", "records"],
  ["API 密钥", "keys"],
  ["账户安全", "security"],
];
function profile(auth) {
  const name =
    String(auth?.name || "预览用户")
      .trim()
      .slice(0, 100) || "AIAPIModels";
  const amount = Number(auth?.balance);
  return {
    name,
    balance: auth?.balance != null && Number.isFinite(amount) ? amount : null,
  };
}
function menuItems(open) {
  return entries.map(([label, hash]) => ({
    label: label + "  ↗",
    click: () => open("https://www.aiapimodels.com/console#" + hash),
  }));
}
module.exports = { profile, menuItems };
