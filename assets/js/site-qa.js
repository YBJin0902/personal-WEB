(() => {
  const menu = document.querySelector(".floating-menu");
  const actions = menu?.querySelector(".menu-actions");
  const dialog = document.createElement("dialog");
  if (!actions || typeof dialog.showModal !== "function") {
    return;
  }

  const siteRoot = new URL("../../", document.currentScript.src);
  const english = document.documentElement.lang.startsWith("en");
  const language = english ? "en" : "zh";
  const pageName = english ? "index.en.html" : "index.html";
  const copy = english ? {
    title: "Site Q&A",
    entry: "Ask a question",
    close: "Close",
    help: "Ask about Shu Chun Huang’s skills, projects, or technical notes.",
    question: "Your question",
    placeholder: "e.g. Mini LED",
    submit: "Ask",
    more: "Read more",
    email: "Send an email",
    fallback: "I can answer common questions about skills, projects, notes, and contact information. Try one of the suggested questions.",
    prompts: ["Which MCUs?", "Mini LED project", "Technical skills", "Where are the notes?"],
  } : {
    title: "網站問答",
    entry: "問答",
    close: "關閉",
    help: "可以詢問黃書俊的技能、專案或技術筆記。",
    question: "你的問題",
    placeholder: "例如 Mini LED 專案",
    submit: "送出",
    more: "查看詳情",
    email: "寄送 Email",
    fallback: "我可以回答技能、專案、筆記和聯絡方式的常見問題。你也可以點選上方的問題試試看。",
    prompts: ["熟悉哪些 MCU？", "Mini LED 專案", "有哪些技術技能？", "技術筆記在哪裡？"],
  };

  const answers = [
    {
      match: /聯絡|聯繫|信箱|電子郵件|電話|\b(?:contact|e-?mail|phone)\b/i,
      email: "ybjin.0902@gmail.com",
      zh: "可以透過 Email 聯絡黃書俊，信箱是 ybjin.0902@gmail.com。",
      en: "You can contact Shu Chun Huang at ybjin.0902@gmail.com.",
    },
    {
      match: /區域調光|背光|\b(?:mini[\s-]*led|local dimming|backlight|anfis)\b/i,
      page: "portfolio/",
      hash: "#industry-projects",
      zh: "Mini LED 研究包含兩個方向。FPGA 多模態專案用環境光、色溫與距離等資訊調整分區背光。另一個專案在 RK3588 上整合顯示與光學量測，並將模型部署到 NPU。",
      en: "The Mini LED work includes two projects. The FPGA project uses ambient light, color temperature, and distance to guide local dimming. The RK3588 project combines display control and optical measurements with a model deployed on its NPU.",
    },
    {
      match: /車用|儀表|\b(?:instrument cluster|dashboard|socketcan|can fd|sta1295)\b/i,
      page: "portfolio/",
      hash: "#industry-projects",
      zh: "車用數位儀表專案使用 Yocto 建置 STA1295 的嵌入式 Linux，以 SocketCAN 處理 CAN Bus 與 CAN FD 資料，並用 OpenGL ES 實作儀表圖形介面。",
      en: "The instrument cluster project uses Yocto to build embedded Linux for the STA1295, SocketCAN to handle CAN and CAN FD data, and OpenGL ES to render the instrument graphics.",
    },
    {
      match: /即時作業系統|\b(?:freertos|rtos)\b/i,
      page: "notes/",
      hash: "#firmware-notes",
      zh: "韌體經驗包含 FreeRTOS 整合與任務管理。筆記頁的韌體區有 FreeRTOS 筆記。",
      en: "Firmware experience includes FreeRTOS integration and task management. The Firmware section of the Notes page links to the FreeRTOS notes.",
    },
    {
      match: /微控制器|\b(?:mcus?|microcontrollers?|stm32(?!mp)[a-z0-9]*|ht32[a-z0-9]*)\b/i,
      page: "resume/",
      hash: "#skills-title",
      zh: "熟悉 STM32、HT32 等 ARM Cortex-M 微控制器，具備裸機程式、周邊驅動、中斷與記憶體管理，以及 FreeRTOS 整合經驗。",
      en: "Shu Chun Huang works with ARM Cortex-M microcontrollers such as STM32 and HT32, with experience in bare-metal programming, peripheral drivers, interrupts, memory management, and FreeRTOS integration.",
    },
    {
      match: /筆記|定位|\b(?:notes?|linux|wi-fi|zcu104|rk3588|stm32mp157|genio)\b/i,
      page: "notes/",
      hash: "",
      zh: "筆記依硬體、韌體、軟體整理，包含 Xilinx ZCU104、FreeRTOS、嵌入式 Linux、機器學習與 Wi-Fi 室內定位。",
      en: "The notes are organized into Hardware, Firmware, and Software. They cover topics such as Xilinx ZCU104, FreeRTOS, embedded Linux, machine learning, and Wi-Fi indoor positioning.",
    },
    {
      match: /技能|硬體|韌體|軟體|\b(?:skills?|hardware|firmware|software|fpga|verilog|vhdl|embedded)\b/i,
      page: "resume/",
      hash: "#skills-title",
      zh: "技能涵蓋電路與 FPGA 數位硬體設計、MCU 韌體、嵌入式 Linux 與應用軟體整合，也包含 AI 模型量化與部署。",
      en: "Skills span circuit and FPGA design, MCU firmware, embedded Linux, application integration, and AI model quantization and deployment.",
    },
    {
      match: /產學|專案|作品|研究|\b(?:projects?|portfolio|research)\b/i,
      page: "portfolio/",
      hash: "",
      zh: "作品集收錄 Mini LED 背光調光、車用數位儀表、智慧蜂箱與智慧物料盤點等專案。",
      en: "The portfolio includes Mini LED local dimming, an automotive instrument cluster, a smart beehive, and an IoT inventory system.",
    },
    {
      match: /簡歷|學歷|就讀|你是誰|黃書俊|\b(?:education|university|resume|résumé|about|shu chun huang)\b/i,
      page: "resume/",
      hash: "#education-title",
      zh: "黃書俊就讀國立虎尾科技大學資訊工程系碩士班，研究方向為異質嵌入式系統、FPGA 硬體設計與邊緣 AI。",
      en: "Shu Chun Huang is pursuing a master's degree in Computer Science and Information Engineering at National Formosa University, focusing on heterogeneous embedded systems, FPGA design, and edge AI.",
    },
  ];

  const opener = document.createElement("button");
  opener.type = "button";
  opener.className = "qa-launch";
  opener.textContent = copy.entry;
  opener.setAttribute("aria-haspopup", "dialog");
  opener.setAttribute("aria-controls", "site-qa");
  actions.append(opener);

  dialog.id = "site-qa";
  dialog.className = "site-qa";
  dialog.setAttribute("aria-labelledby", "qa-title");
  dialog.innerHTML = `
    <div class="qa-header">
      <h2 id="qa-title" tabindex="-1" autofocus>${copy.title}</h2>
      <form method="dialog"><button type="submit">${copy.close}</button></form>
    </div>
    <p class="qa-help">${copy.help}</p>
    <div class="qa-suggestions"></div>
    <form class="qa-form">
      <label for="qa-input">${copy.question}</label>
      <div class="qa-controls">
        <input id="qa-input" type="text" placeholder="${copy.placeholder}" maxlength="180" autocomplete="off" required>
        <button type="submit">${copy.submit}</button>
      </div>
    </form>
    <div class="qa-result" role="status"></div>
  `;
  document.body.append(dialog);

  const input = dialog.querySelector("#qa-input");
  const result = dialog.querySelector(".qa-result");
  const suggestions = dialog.querySelector(".qa-suggestions");

  function showAnswer(question) {
    const match = answers.find(({ match }) => match.test(question.normalize("NFKC")));
    const prompt = document.createElement("p");
    prompt.className = "qa-question";
    prompt.textContent = question;
    const answer = document.createElement("p");
    answer.textContent = match?.[language] ?? copy.fallback;
    result.replaceChildren(prompt, answer);

    if (match) {
      const link = document.createElement("a");
      link.href = match.email ? "mailto:" + match.email : new URL(match.page + pageName + match.hash, siteRoot);
      link.textContent = match.email ? copy.email : copy.more;
      result.append(link);
    }
  }

  for (const question of copy.prompts) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = question;
    button.addEventListener("click", () => {
      input.value = "";
      showAnswer(question);
    });
    suggestions.append(button);
  }

  dialog.querySelector(".qa-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (question) {
      showAnswer(question);
      input.value = "";
    }
  });

  opener.addEventListener("click", () => {
    menu.open = false;
    dialog.showModal();
  });
  dialog.addEventListener("close", () => menu.querySelector("summary").focus());
})();
