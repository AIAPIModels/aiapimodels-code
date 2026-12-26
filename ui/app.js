const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const post = (action, data = {}) =>
  window.webkit.messageHandlers.app.postMessage({ action, ...data });
const icon = (el, name) => (el.innerHTML = icons[name]);
all("[data-i]").forEach((el) => icon(el, el.dataset.i));
function waves() {
  const canvas = $("canvas"),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  for (let i = 0; i < 58; i++) {
    const t = i / 57;
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, h * (0.62 + 0.28 * t));
    ctx.bezierCurveTo(
      w * 0.27,
      h * (0.4 + 0.69 * t),
      w * 0.35,
      h * (1.22 - 0.38 * t),
      w * 1.15,
      h * (0.49 + 0.22 * t),
    );
    ctx.lineWidth = 0.85;
    ctx.strokeStyle =
      "rgba(79,255,192," + (0.14 + 0.51 * Math.sin(t * Math.PI)) + ")";
    ctx.stroke();
  }
}
waves();
window.onresize = () => {
  if (!$("#login").hidden) waves();
};
let model = "gpt",
  demo = false,
  project = "",
  edit = false,
  working = false,
  threads = [],
  thread,
  noticeTimer,
  clock;
const names = { gpt: "GPT-6.2 Sol", claude: "Claude Sonnet 5.5" };
function note(message) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = message;
  $("#notice").hidden = false;
  noticeTimer = setTimeout(() => ($("#notice").hidden = true), 3200);
}
function node(tag, parent, text, cls) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  parent.append(el);
  return el;
}
let waiting = false;
function setWaiting(value) {
  waiting = value;
  $("#google span").textContent = value
    ? "等待官网登录 · 点击取消"
    : "使用 Google 登录";
  $("#submit").disabled = value;
  $("#preview").disabled = value;
  $("#google").disabled = false;
}
$("#google").onclick = () => {
  if (waiting) {
    post("cancelLogin");
    return;
  }
  demo = false;
  $("#password").value = "";
  $("#error").textContent = "";
  setWaiting(true);
  post("google");
};
function ready(profile) {
  setWaiting(false);
  $("#balance").title = profile.browser ? "登录时余额，点击查看实时余额" : "";

  $("#password").value = "";
  $("#submit").disabled = false;
  $("#preview").disabled = false;
  $("#login").hidden = true;
  $("#desk").hidden = false;
  $("#desk").classList.toggle("offline", demo);
  $(".avatar").textContent = profile.name.slice(0, 1).toUpperCase();
  $("#name").textContent = profile.name;
  $("#balance").textContent = demo
    ? "—"
    : "$" + Number(profile.balance).toFixed(2);
  $(".status").textContent = demo ? "离线体验" : "已登录";
  $("#account").textContent = demo ? "示例工作区" : "官网账户";
  if (profile.created) note("已为你创建 AIAPIModels Code 密钥");
  resetProject("");
}
function resetProject(name) {
  project = name;
  edit = false;
  threads = [];
  thread = null;
  $("#project").textContent = name || "未打开项目";
  $("#closeProject").hidden = !name;
  $("#folder span").textContent = project ? "切换项目" : "打开项目";
  permissions();
  start();
}
function start() {
  if (working) return;
  if (!thread || thread.items.length) thread = { items: [], id: "" };
  $("textarea").value = "";
  render();
  $("textarea").focus();
}
function render() {
  $(".chat").classList.toggle("empty", !thread.items.length);
  $("#history").replaceChildren();
  for (const item of threads) {
    const b = node(
      "button",
      $("#history"),
      "",
      item === thread ? "active" : "",
    );
    icon(node("i", b), "message-square");
    node("span", b, item.items[0].value);
    b.onclick = () => {
      if (!working) {
        thread = item;
        render();
      }
    };
  }
  $("article").replaceChildren();
  for (const item of thread.items) {
    if (item.me) {
      node("div", $("article"), item.value, "me");
      continue;
    }
    const answer = node("div", $("article"), "", "answer");
    const label = node("strong", answer);
    node("img", label).src = "logo.svg";
    node("span", label, names[item.model]);
    if (item.tool) node("small", answer, item.tool);
    const content = item.value || (working ? "正在处理…" : "已停止");
    content.split("```").forEach((part, index) => {
      if (index % 2)
        node("pre", answer, part.replace(/^[a-zA-Z0-9+-]*\n/, "").trimEnd());
      else
        part
          .split("**")
          .forEach((text, i) => node(i % 2 ? "b" : "span", answer, text));
    });
  }
  $("#feed").scrollTop = $("#feed").scrollHeight;
  icon($("#send"), working ? "square" : "arrow-up");
  $("#send").setAttribute("aria-label", working ? "停止" : "发送");
  for (const el of all("#new,#folder,#models,#access,#closeProject"))
    el.disabled = working;
}
function select(id) {
  model = id;
  $("#model").textContent = names[id];
  const logo = $("#models span");
  logo.classList.toggle("claude", id === "claude");
  logo.textContent = id === "gpt" ? "G" : "✳";
  all("[data-model]").forEach(
    (b) => (b.querySelector("i").hidden = b.dataset.model !== id),
  );
  $(".popup").hidden = true;
}
select("gpt");
function permissions() {
  $("#access span").textContent = edit ? "可编辑" : "只读";
  $("#access").classList.toggle("editing", edit);
}
function send() {
  if (working) {
    if (demo) {
      clearTimeout(clock);
      working = false;
      render();
    } else post("cancel");
    return;
  }
  const text = $("textarea").value.trim();
  if (!text) {
    $("textarea").focus();
    return;
  }
  if (!thread.items.length) threads.unshift(thread);
  thread.items.push({ me: true, value: text }, { model, value: "" });
  working = true;
  $("textarea").value = "";
  render();
  if (!demo) {
    post("run", { text, id: thread.id, model, edit });
    return;
  }
  clock = setTimeout(() => {
    const sample = text.includes("测试")
      ? "可以先覆盖正常输入和空数组两种情况。\n\n```js\nexpect(sum([2, 3])).toBe(5)\nexpect(sum([])).toBe(0)\n```"
      : text.includes("错误")
        ? "排查数组越界时，先检查循环条件。最后一个有效下标是数组长度减一。"
        : "这个示例项目是一个使用 TypeScript 的任务管理应用。\n\n**src/components**    任务卡片和列表\n**src/store**    管理任务状态\n**tests**    创建、完成和删除任务的测试\n\n建议从入口文件 src/main.ts 开始阅读。";
    thread.items.at(-1).value =
      sample + "\n\n离线示例 · 未读取本地文件，未调用模型。";
    working = false;
    render();
  }, 450);
}
window.receive = (data) => {
  switch (data.event) {
    case "failure":
      setWaiting(false);
      $("#submit").disabled = false;
      $("#preview").disabled = false;
      if ($("#login").hidden) {
        note(data.message);
        working = false;
        render();
      } else $("#error").textContent = data.message;
      break;
    case "ready":
      ready(data);
      break;
    case "folder":
      resetProject(data.name);
      break;
    case "balance":
      $("#balance").textContent = "$" + Number(data.balance).toFixed(2);
      break;
    case "session":
      thread.id = data.id;
      break;
    case "text":
      thread.items.at(-1).value += data.value + "\n";
      render();
      break;
    case "tool":
      thread.items.at(-1).tool = data.name + " · " + data.status;
      render();
      break;
    case "done":
      working = false;
      if (thread) render();
      break;
  }
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  if ($("#submit").disabled) return;
  $("#error").textContent = "";
  $("#google").disabled = true;
  $("#submit").disabled = true;
  $("#preview").disabled = true;
  demo = false;
  post("login", {
    email: $("#email").value.trim(),
    password: $("#password").value,
  });
  $("#password").value = "";
};
$("#reveal").onclick = () => {
  const show = $("#password").type === "password";
  $("#password").type = show ? "text" : "password";
  icon($("#reveal i"), show ? "eye-off" : "eye");
};
$("#preview").onclick = () => {
  demo = true;
  ready({ name: "访客" });
};
$("#new").onclick = start;
$("#folder").onclick = () =>
  demo ? note("离线体验不访问本地文件，请登录后打开项目。") : post("choose");
$("#closeProject").onclick = () => {
  post("clear");
  resetProject("");
};
$("#models").onclick = () => ($(".popup").hidden = !$(".popup").hidden);
document.addEventListener("click", (event) => {
  if (!event.target.closest("#models,.popup")) $(".popup").hidden = true;
});
all("[data-model]").forEach(
  (el) => (el.onclick = () => select(el.dataset.model)),
);
all("[data-page]").forEach(
  (el) => (el.onclick = () => post("website", { page: el.dataset.page })),
);
$("#access").onclick = () => {
  if (!project) return note("请先打开一个可信项目。");
  if (edit) {
    edit = false;
    permissions();
  } else $("dialog").showModal();
};
$("#deny").onclick = () => $("dialog").close();
$("#allow").onclick = () => {
  edit = true;
  permissions();
  $("dialog").close();
};
$("#logout").onclick = () => {
  clearTimeout(clock);
  if (!demo) post("logout");
  working = false;
  threads = [];
  thread = null;
  $("#password").type = "password";
  icon($("#reveal i"), "eye");
  $("#desk").hidden = true;
  $("#login").hidden = false;
  $("#error").textContent = "";
  $("#email").value = "";
  $("article").replaceChildren();
  $("#history").replaceChildren();
  select("gpt");
  waves();
};
const prompts = [
  "请介绍这个项目的目录结构，并推荐阅读顺序。",
  "请帮我排查下面的错误并解释原因。",
  "请为核心功能编写单元测试，覆盖常见边界情况。",
];
all(".suggestion").forEach(
  (b, index) =>
    (b.onclick = () => {
      $("textarea").value = prompts[index];
      $("textarea").focus();
    }),
);
$("#send").onclick = send;
$("textarea").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    if (!working) send();
  }
};
window.onkeydown = (e) => {
  if (e.key === "Escape") $(".popup").hidden = true;
  if (!$("#desk").hidden && e.metaKey && e.key === "n") {
    e.preventDefault();
    start();
  }
};
