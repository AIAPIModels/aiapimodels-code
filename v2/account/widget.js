function AimAccountRow() {
  const profile = window.aimAccount?.profile;
  if (!profile) return null;
  const { name, balance } = profile;
  const initial = [
    ...new Intl.Segmenter("zh", { granularity: "grapheme" }).segment(name),
  ][0].segment.toUpperCase();
  const subtitle =
    balance === null
      ? "AIAPIModels · 预览"
      : "登录时余额 $" + Number(balance).toFixed(2);
  return Q.jsxs("button", {
    type: "button",
    "data-aim-account": "true",
    "aria-haspopup": "menu",
    title: name + " · 账户管理",
    className: "hover:bg-sidebar-row-hover rounded-lg",
    style: {
      display: "flex",
      alignItems: "center",
      width: "100%",
      minWidth: 0,
      gap: 10,
      padding: "7px 9px",
      cursor: "pointer",
      textAlign: "left",
      WebkitAppRegion: "no-drag",
    },
    onClick: () => window.aimAccount.menu(),
    children: [
      Q.jsx("span", {
        style: {
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          background: "linear-gradient(130deg,#9af8d9,#25d9a3)",
          color: "#083e31",
          fontSize: 16,
          fontWeight: 650,
        },
        children: initial,
      }),
      Q.jsxs("span", {
        style: { display: "grid", gap: 2, flex: 1, minWidth: 0 },
        children: [
          Q.jsx("strong", {
            style: {
              fontSize: 14,
              fontWeight: 550,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            },
            dir: "auto",
            children: name,
          }),
          Q.jsx("span", {
            style: {
              fontSize: 11,
              opacity: 0.67,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            },
            children: subtitle,
          }),
        ],
      }),
      Q.jsx("span", {
        "aria-hidden": true,
        style: { opacity: 0.65, letterSpacing: 1 },
        children: "•••",
      }),
    ],
  });
}
