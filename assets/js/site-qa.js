(() => {
  const menu = document.querySelector(".floating-menu");
  const actions = menu?.querySelector(".menu-actions");
  const dialog = document.createElement("dialog");
  if (!actions || typeof dialog.showModal !== "function") {
    return;
  }

  const scriptUrl = document.currentScript.src;
  const siteRoot = new URL("../../", scriptUrl);
  const searchUrl = new URL("site-qa-search.mjs?v=1", scriptUrl);
  const english = document.documentElement.lang.startsWith("en");
  const language = english ? "en" : "zh";
  const pageName = english ? "index.en.html" : "index.html";
  const copy = english ? {
    title: "Site Q&A",
    entry: "Ask a question",
    close: "Close",
    help: "Ask about the résumé, portfolio, or public notes in English or Chinese.",
    question: "Your question",
    placeholder: "e.g. Mini LED",
    submit: "Ask",
    more: "Read more",
    email: "Send an email",
    fallback: "I can answer common questions about skills, projects, notes, and contact information. Try one of the suggested questions.",
    loading: "Loading the search model for the first time (about 47 MB)…",
    searching: "Searching the public sources…",
    unavailable: "Semantic search is unavailable. Showing the FAQ response.",
    empty: "I couldn’t find a closely related passage. Try adding a project name or describe what you want to know in a little more detail.",
    prompts: ["Which MCUs?", "Mini LED project", "Technical skills", "Where are the notes?"],
  } : {
    title: "網站問答",
    entry: "問答",
    close: "關閉",
    help: "可以用自己的問法，詢問簡歷、作品集和公開筆記中的內容。",
    question: "你的問題",
    placeholder: "例如 Mini LED 專案",
    submit: "送出",
    more: "查看詳情",
    email: "寄送 Email",
    fallback: "我可以回答技能、專案、筆記和聯絡方式的常見問題。你也可以點選上方的問題試試看。",
    loading: "首次載入語意搜尋模型（約 47 MB）…",
    searching: "正在搜尋公開資料…",
    unavailable: "語意搜尋暫時無法使用。以下是常見問答的回答。",
    empty: "找不到和問題足夠相關的原文。可以補上專案名稱，或多描述一點你想知道的細節。",
    prompts: ["熟悉哪些 MCU？", "Mini LED 專案", "有哪些技術技能？", "技術筆記在哪裡？"],
  };

  const answers = [
    {
      match: /聯絡|聯繫|联系|信箱|電子郵件|電話|\b(?:contact|reach you|e-?mail|phone)\b/i,
      priority: 12,
      email: "ybjin.0902@gmail.com",
      zh: "可以透過 Email 聯絡黃書俊，信箱是 ybjin.0902@gmail.com。",
      en: "You can contact Shu Chun Huang at ybjin.0902@gmail.com.",
    },
    {
      match: /區域調光|分區調光|背光|\b(?:mini[\s-]*led|local dimming|backlight|anfis|ca[\s-]*310|resnet[\s-]*(?:5|20)l)\b/i,
      related: /fpga|zcu104|rk3588|環境光|光學量測|\bnpu\b/i,
      priority: 9,
      page: "portfolio/",
      hash: "#industry-projects",
      zh: "Mini LED 研究包含兩個方向。FPGA 多模態專案用環境光、色溫與距離等資訊調整分區背光。另一個專案在 RK3588 上整合顯示與光學量測，並將模型部署到 NPU。",
      en: "The Mini LED work includes two projects. The FPGA project uses ambient light, color temperature, and distance to guide local dimming. The RK3588 project combines display control and optical measurements with a model deployed on its NPU.",
      details: {
        technology: {
          zh: "FPGA 專案以 ZCU104 與 PetaLinux 透過 AXI 傳遞控制參數，由 LVDS SerDes 輸出影像、PWM 控制背光，並規劃用 ANFIS 估算調光參數。RK3588 原型以 DRM/KMS 控制顯示、CA-310 量測亮度與色度，再用 RKNN 將 ResNet 部署至 NPU。",
          en: "The FPGA project uses ZCU104 and PetaLinux, with AXI for control parameters, LVDS SerDes for video, PWM for backlight control, and a planned ANFIS model. The RK3588 prototype uses DRM/KMS, CA-310 optical measurements, and RKNN to deploy ResNet on the NPU.",
        },
        role: {
          page: "resume/",
          hash: "#research-title",
          zh: "在 FPGA 案負責系統架構與開發，整合 LVDS SerDes、PWM 與 CNN 硬體加速。在 RK3588 案負責整合 Debian、DRM/KMS、CA-310 量測與 RKNN 模型部署。",
          en: "For the FPGA project, Shu Chun Huang handles system architecture and integrates LVDS SerDes, PWM, and a CNN accelerator. For the RK3588 project, he integrated Debian, DRM/KMS, CA-310 measurements, and model deployment with RKNN.",
        },
        results: {
          zh: "RK3588 原型已完成驗證。該次測試中，ResNet 5L 相較 ResNet 20L 的平均 NPU 運算時間減少約 71.5%，記憶體讀寫量減少約 72.9%，並維持該批樣本的正確分類。FPGA 多模態案在作品集中列為執行中。",
          en: "The RK3588 prototype was validated. In those tests, ResNet 5L reduced average NPU execution time by about 71.5% and memory traffic by about 72.9% versus ResNet 20L, while correctly classifying the same samples. The portfolio lists the FPGA project as ongoing.",
        },
      },
    },
    {
      match: /車用|車載|儀表|儀錶|八層板|\b(?:instrument clusters?|dashboard|socketcan|can[\s/-]*fd|sta1295)\b/i,
      related: /yocto|opengl|pcb|wayland/i,
      priority: 9,
      page: "portfolio/",
      hash: "#industry-projects",
      zh: "車用數位儀表專案使用 Yocto 建置 STA1295 的嵌入式 Linux，以 SocketCAN 處理 CAN Bus 與 CAN FD 資料，並用 OpenGL ES 實作儀表圖形介面。",
      en: "The instrument cluster project uses Yocto to build embedded Linux for the STA1295, SocketCAN to handle CAN and CAN FD data, and OpenGL ES to render the instrument graphics.",
      details: {
        technology: {
          zh: "專案製作八層 PCB，以 Yocto 和 systemd 啟動 STA1295 上的 CAN 介面。SocketCAN 收發 CAN 與 CAN FD 訊框，Unix domain socket 在程式間傳遞訊息，Wayland／Weston 與 OpenGL ES 負責顯示。",
          en: "The project includes an eight-layer PCB. Yocto and systemd bring up CAN on the STA1295, SocketCAN handles CAN and CAN FD frames, Unix domain sockets pass messages between processes, and Wayland/Weston and OpenGL ES drive the display.",
        },
        role: {
          page: "resume/",
          hash: "#research-title",
          zh: "簡歷列出的負責項目是 STA1295 的 Yocto Linux 建置、SocketCAN 車載通訊整合，以及 OpenGL ES 儀表圖形介面。",
          en: "The résumé lists responsibility for building Yocto Linux on the STA1295, integrating vehicle communications with SocketCAN, and implementing the instrument graphics with OpenGL ES.",
        },
        results: {
          zh: "這個專案完成原型展示，並用 CAN 分析儀與模擬訊號，驗證車載訊框收發、解析與畫面更新流程。",
          en: "The project reached a prototype demonstration. A CAN analyzer and simulated signals were used to verify frame transmission, decoding, and display updates.",
        },
      },
    },
    {
      match: /智慧蜂箱|物聯網蜂箱|養蜂|\b(?:beehives?|beekeeping|honey)\b/i,
      priority: 9,
      page: "portfolio/",
      hash: "#student-projects",
      zh: "智慧蜂箱以 HT32F52352 量測溫濕度、蜂蜜重量及蜜蜂進出次數，並用 LoRa 將資料送到接收站，再經 NB-IoT 上傳。黃書俊負責硬體與韌體開發。",
      en: "The smart beehive uses an HT32F52352 to monitor temperature, humidity, honey weight, and bee activity. LoRa sends readings to a gateway that uploads them over NB-IoT. Shu Chun Huang handled hardware and firmware development.",
    },
    {
      match: /物料盤點|智慧盤點|揀貨|\b(?:material inventory|smart inventory|warehouse|rfid)\b/i,
      priority: 9,
      page: "portfolio/",
      hash: "#student-projects",
      zh: "智慧物料盤點專案整合電子紙、RFID、QR Code 與 Wi-Fi，依工單規劃揀貨路徑並點亮指定貨架。黃書俊負責硬體與韌體開發。",
      en: "The smart inventory project combines e-paper, RFID, QR codes, and Wi-Fi to plan picking routes from work orders and light up the designated shelves. Shu Chun Huang handled hardware and firmware development.",
    },
    {
      match: /獲獎|獎項|得獎|獎牌|拿過.*獎|比賽|競賽|盛群盃|晶心盃|\b(?:awards?|medals?|competition|contest|what did you win|have you won)\b/i,
      priority: 8,
      page: "resume/",
      hash: "#awards-title",
      zh: "簡歷列有 2022、2023 年盛群盃創意大賽銀牌，2023 年晶心盃 RISC-V 創意大賽銀牌，以及 2026 年全國學生專題製作競賽研究所組優等。",
      en: "The résumé lists silver medals in the 2022 and 2023 Holtek MCU Design Contests and the 2023 Andes RISC-V Design Competition, plus a graduate-division distinction in the 2026 national student project competition.",
    },
    {
      match: /即時作業系統|\b(?:freertos|rtos)\b/i,
      priority: 7,
      page: "notes/",
      hash: "#firmware-notes",
      zh: "FreeRTOS 是用於微控制器的即時作業系統。黃書俊的韌體經驗包括 FreeRTOS 整合與任務管理，筆記頁的韌體區收錄了相關筆記。",
      en: "FreeRTOS is a real-time operating system for microcontrollers. Shu Chun Huang has experience integrating it and managing tasks. The Firmware section links to his FreeRTOS notes.",
    },
    {
      match: /微控制器|單晶片|周邊驅動|裸機|\b(?:mcus?|microcontrollers?|stm32(?!mp)[a-z0-9]*|ht32[a-z0-9]*|cortex[\s-]*m|bare[\s-]*metal)\b/i,
      priority: 7,
      page: "resume/",
      hash: "#skills-title",
      zh: "熟悉 STM32、HT32 等 ARM Cortex-M 微控制器，具備裸機程式、周邊驅動、中斷與記憶體管理，以及 FreeRTOS 整合經驗。",
      en: "Shu Chun Huang works with ARM Cortex-M microcontrollers such as STM32 and HT32, with experience in bare-metal programming, peripheral drivers, interrupts, memory management, and FreeRTOS integration.",
    },
    {
      match: /嵌入式作業系統|裝置樹|交叉編譯|\b(?:linux|yocto|petalinux|bsp|u[\s-]*boot|device tree|systemd|rk3588|stm32mp157[a-z0-9]*|genio)\b/i,
      priority: 7,
      page: "resume/",
      hash: "#skills-title",
      zh: "嵌入式 Linux 經驗包含開機流程、U-Boot、Device Tree、根檔案系統與 systemd。專案中曾用 Yocto 建置 STA1295 和 STM32MP157F 的系統，也在 RK3588 的 Debian 上整合 DRM/KMS 顯示及 NPU 推論。",
      en: "Embedded Linux experience covers boot flow, U-Boot, device trees, root filesystems, and systemd. Projects include Yocto on the STA1295 and STM32MP157F, and DRM/KMS display control and NPU inference on Debian on the RK3588.",
      details: {
        notes: {
          page: "notes/",
          hash: "#software-notes",
          zh: "筆記頁的軟體區收錄 Linux 系統、STM32MP157、RK3588 與 MTK Genio 720 EVK 開發筆記。",
          en: "The Software section of the Notes page includes Linux system notes and development notes for the STM32MP157, RK3588, and MTK Genio 720 EVK.",
        },
      },
    },
    {
      match: /數位電路|數位硬體|邏輯設計|\b(?:fpga|verilog|vhdl|rtl|vivado|quartus|zcu104|zynq)\b/i,
      priority: 7,
      page: "resume/",
      hash: "#skills-title",
      zh: "FPGA 經驗涵蓋 Verilog、VHDL、RTL 與 FSM 設計、客製 IP 和機器學習 IP 架構設計。Mini LED 專案在 Zynq UltraScale+ MPSoC 上整合顯示介面與背光控制。",
      en: "FPGA experience includes Verilog, VHDL, RTL and FSM design, custom IP, and IP architecture for machine learning. The Mini LED project uses a Zynq UltraScale+ MPSoC for the display interface and backlight control.",
      details: {
        notes: {
          page: "notes/",
          hash: "#hardware-notes",
          zh: "筆記頁的硬體區收錄 Xilinx ZCU104 開發筆記。",
          en: "The Hardware section of the Notes page links to the Xilinx ZCU104 development notes.",
        },
      },
    },
    {
      match: /機器學習|深度學習|模型量化|邊緣\s*ai|\b(?:machine learning|edge ai|quantization|int8|resnet|cnn|rknn|npu)\b/i,
      priority: 7,
      page: "resume/",
      hash: "#skills-title",
      zh: "模型工程經驗包括 MLP、ResNet、CNN、GMU 和 ANFIS，並運用 INT8 量化、定點運算及效能分析。Mini LED 原型曾用 RKNN 將 ResNet 部署到 RK3588 的 NPU。",
      en: "Model engineering experience includes MLP, ResNet, CNN, GMU, and ANFIS, as well as INT8 quantization, fixed-point arithmetic, and profiling. The Mini LED prototype deployed ResNet to the RK3588 NPU with RKNN.",
      details: {
        notes: {
          page: "notes/",
          hash: "#software-notes",
          zh: "筆記頁的軟體區收錄機器學習筆記，可從該區前往 GitHub。",
          en: "The Software section of the Notes page links to the machine learning notes on GitHub.",
        },
      },
    },
    {
      match: /筆記|定位|教學|\b(?:notes?|tutorials?|docs|documentation|wi[\s-]*fi|positioning)\b/i,
      priority: 5,
      page: "notes/",
      hash: "",
      zh: "筆記依硬體、韌體、軟體整理，包含 Xilinx ZCU104、FreeRTOS、嵌入式 Linux、機器學習與 Wi-Fi 室內定位。",
      en: "The notes are organized into Hardware, Firmware, and Software. They cover topics such as Xilinx ZCU104, FreeRTOS, embedded Linux, machine learning, and Wi-Fi indoor positioning.",
    },
    {
      match: /技能|專長|擅長|會什麼|技術|硬體|韌體|軟體|\b(?:skills?|expertise|technologies|tech stack|good at|speciali[sz]es?|what can you do|hardware|firmware|software|embedded)\b/i,
      priority: 3,
      page: "resume/",
      hash: "#skills-title",
      zh: "技能涵蓋電路與 FPGA 數位硬體設計、MCU 韌體、嵌入式 Linux 與應用軟體整合，也包含 AI 模型量化與部署。",
      en: "Skills span circuit and FPGA design, MCU firmware, embedded Linux, application integration, and AI model quantization and deployment.",
    },
    {
      match: /產學|專案|作品|研究|做過什麼|\b(?:projects?|portfolio|research|what have you built)\b/i,
      priority: 3,
      page: "portfolio/",
      hash: "",
      zh: "作品集收錄 Mini LED 背光調光、車用數位儀表、智慧蜂箱與智慧物料盤點等專案。",
      en: "The portfolio includes Mini LED local dimming, an automotive instrument cluster, a smart beehive, and an IoT inventory system.",
    },
    {
      match: /簡歷|履歷|學歷|就讀|學校|讀書|自我介紹|你是誰|黃書俊|\b(?:education|university|resume|who are you|about yourself|about you|shu chun huang)\b/i,
      priority: 3,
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
  const detailPatterns = [
    ["notes", /筆記|教學|\b(?:notes?|tutorials?|docs|documentation)\b/i],
    ["role", /負責|分工|貢獻|你做了什麼|\b(?:role|responsibilities|responsible for|contribution|what did you do|what did you handle)\b/i],
    ["results", /成果|成效|進度|完成了嗎|改善多少|提升多少|快多少|省多少|效能|性能|測試結果|驗證結果|\b(?:results?|outcomes?|performance|benchmarks?|how much faster|how did it perform|status|validated)\b/i],
    ["technology", /用到|用哪些|用了什麼|用了哪些|使用了什麼|什麼技術|哪些技術|技術架構|用什麼板|怎麼做|如何實作|\b(?:tools?|technologies|tech stack|how does it work|how was it built|what (?:hardware|board|platform|software)|what did you use)\b/i],
  ];
  const followUp = /^(?:那|這個|該專案|它|接著|\b(?:and|then|what about it|how about it|for that project)\b)/i;
  let lastTopic;
  let previousQuestion = "";
  let searchWorker;
  let searchReady = false;
  let searchUnavailable = false;
  let requestId = 0;
  let activeSearch;

  function findAnswer(question) {
    const normalized = question.normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u2010-\u2015\u2212]/g, "-");
    const detail = detailPatterns.find(([, pattern]) => pattern.test(normalized))?.[0];
    let topic;
    let score = 0;

    for (const entry of answers) {
      if (!entry.match.test(normalized)) {
        continue;
      }
      const relevance = entry.priority + (entry.related?.test(normalized) ? 2 : 0);
      if (relevance > score) {
        topic = entry;
        score = relevance;
      }
    }

    // Use project context for follow-ups that do not name a different topic.
    if (lastTopic?.details?.[detail] && (!topic || score <= 3 || (score === 5 && followUp.test(normalized)))) {
      topic = lastTopic;
    }
    if (topic) {
      lastTopic = topic;
      return { ...topic, ...topic.details?.[detail] };
    }
    return null;
  }

  function showPrompt(question, message) {
    const prompt = document.createElement("p");
    prompt.className = "qa-question";
    prompt.textContent = question;
    const status = document.createElement("p");
    status.textContent = message;
    result.replaceChildren(prompt, status);
  }

  function showFaq(question) {
    const match = findAnswer(question);
    showPrompt(question, copy.unavailable);
    const answer = document.createElement("p");
    answer.textContent = match?.[language] ?? copy.fallback;
    answer.className = "qa-passage";
    result.append(answer);

    if (match) {
      const link = document.createElement("a");
      link.href = match.email ? "mailto:" + match.email : new URL(match.page + pageName + match.hash, siteRoot);
      link.textContent = match.email ? copy.email : copy.more;
      result.append(link);
    }
  }

  function showMatches(question, matches) {
    if (!matches.length) {
      showPrompt(question, copy.empty);
      return;
    }

    showPrompt(question, "");
    result.lastElementChild.remove();
    for (const match of matches) {
      const citation = new URL(match.url, siteRoot);
      if (!/^https?:$/.test(citation.protocol)) continue;
      const passage = document.createElement("div");
      passage.className = "qa-passage";
      const excerpt = document.createElement("p");
      excerpt.className = "qa-excerpt";
      excerpt.lang = match.language;
      excerpt.textContent = match.text;
      const link = document.createElement("a");
      link.href = citation.href;
      const title = english ? match.englishTitle ?? match.title : match.title;
      link.textContent = match.heading ? title + " · " + match.heading : title;
      passage.append(excerpt, link);
      result.append(passage);
    }
  }

  function disableSearch() {
    searchUnavailable = true;
    searchWorker?.terminate();
    searchWorker = undefined;
    if (activeSearch) {
      clearTimeout(activeSearch.timeout);
      showFaq(activeSearch.question);
      activeSearch = undefined;
    }
  }

  function prepareSearch() {
    if (searchUnavailable || location.protocol === "file:" || typeof Worker !== "function") return false;
    if (searchWorker) return true;

    try {
      searchWorker = new Worker(searchUrl, { type: "module" });
      searchWorker.addEventListener("error", disableSearch, { once: true });
      searchWorker.addEventListener("message", ({ data }) => {
        if (data.type === "ready") {
          searchReady = true;
          if (activeSearch) showPrompt(activeSearch.question, copy.searching);
          return;
        }
        if (data.type === "unavailable" || data.type === "error") {
          disableSearch();
          return;
        }
        if (data.type !== "results" || activeSearch?.id !== data.id) return;

        const { question, context, timeout } = activeSearch;
        clearTimeout(timeout);
        activeSearch = undefined;
        if (data.results.length && !context) {
          const source = data.results[0];
          previousQuestion = english ? source.englishTitle ?? source.title : source.title;
        }
        showMatches(question, data.results);
      });
      searchWorker.postMessage({ type: "warm" });
      return true;
    } catch {
      disableSearch();
      return false;
    }
  }

  function showAnswer(question) {
    if (!prepareSearch()) {
      showFaq(question);
      return;
    }
    if (activeSearch) clearTimeout(activeSearch.timeout);
    const questionHasTopic = answers.some(entry => entry.priority >= 7 && entry.match.test(question));
    const asksForDetail = detailPatterns.some(([, pattern]) => pattern.test(question));
    const context = !questionHasTopic && (followUp.test(question) || asksForDetail) ? previousQuestion : "";
    const id = ++requestId;
    activeSearch = { id, question, context, timeout: setTimeout(disableSearch, 90000) };
    showPrompt(question, searchReady ? copy.searching : copy.loading);
    searchWorker.postMessage({ type: "query", id, question, context });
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
    prepareSearch();
  });
  dialog.addEventListener("close", () => menu.querySelector("summary").focus());
})();
