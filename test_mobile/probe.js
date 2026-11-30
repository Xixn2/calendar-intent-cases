(async function () {
  async function report(ok, detail) {
    await fetch("/_result", {
      method: "POST",
      body: JSON.stringify({ ok, detail, userAgent: navigator.userAgent }),
    });
  }
  try {
    const select = document.querySelector("#scenario");
    select.value = "*";
    select.dispatchEvent(new Event("change"));
    document.querySelector("button").click();
    const text = document.querySelector("#result").textContent;
    await report(text === "20 passed", text);
  } catch (error) {
    await report(false, String(error));
  }
})();
