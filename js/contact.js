/* お問い合わせ用メールアドレスをJSで組み立てて表示(スパムボット対策)。 */
(function () {
  var el = document.getElementById("contact-email");
  if (!el) return;

  /* 平文で書かず、パーツから組み立てる */
  var user = ["shimo", "shimoto"].join("");
  var domain = ["gmail", "com"].join(".");
  var address = user + "@" + domain;

  var link = document.createElement("a");
  link.href = "mailto:" + address;
  link.textContent = address;
  el.appendChild(link);
})();
