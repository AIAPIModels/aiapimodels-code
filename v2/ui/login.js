const login = document.querySelector("#login"),
  demo = document.querySelector("#demo"),
  hint = document.querySelector("#hint");
document.querySelector("#github").onclick = () => window.aim.github();
let pending = false;
function reset(error) {
  pending = false;
  login.disabled = demo.disabled = false;
  login.textContent = "登录 AIAPIModels  →";
  demo.textContent = "先看看工作区";
  hint.textContent = error
    ? "未能完成登录或启动，请检查网络后重试。"
    : "已取消登录。";
}
window.aim.onSync(() => (hint.textContent = "正在同步账户可用的编程模型…"));
window.aim.onError(() => reset(true));
async function start(mode) {
  pending = true;
  login.disabled = true;
  demo.disabled = mode === "preview";
  demo.textContent = mode === "login" ? "取消登录" : "正在打开…";
  hint.textContent =
    mode === "login"
      ? "请在系统浏览器完成授权，登录后会自动返回。"
      : "正在启动内置编程引擎…";
  const status = await window.aim.open(mode);
  if (status !== "ok") reset(status !== "cancel");
  if (status === "catalog")
    hint.textContent = "模型同步失败，请检查网络和账户密钥后重新登录。";
  if (status === "empty")
    hint.textContent = "当前密钥没有可用的编程模型，请在官网检查密钥权限。";
}
login.onclick = () => start("login");
demo.onclick = () => (pending ? window.aim.cancel() : start("preview"));
