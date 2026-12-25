import { initCommon } from "./lib/common-init";

initCommon();

import "./styles/simple.css";

document.querySelectorAll<HTMLButtonElement>("[data-print-revision]").forEach((button) => {
  button.addEventListener("click", () => {
    window.print();
  });
});
