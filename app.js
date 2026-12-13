document.addEventListener("DOMContentLoaded", () => {

  const STORAGE_KEY = "shoe-log-data";
  const $ = (id) => document.getElementById(id);

  let shoes = [];
  let editingId = null;
  let editingRun = null;
  let historyFilter = "all";
  let retiredExpanded = false;

  // 保存済みデータの読み込み
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      shoes = JSON.parse(saved);

      if (!Array.isArray(shoes)) {
        throw new Error("Invalid data");
      }

      shoes = shoes.map((shoe) => ({
        ...shoe,
        runs: shoe.runs ?? [],
        retired: shoe.retired ?? false,
        retiredDate: shoe.retiredDate ?? ""
      }));
    }
  } catch (error) {
    alert("データを読み込めませんでした。");
    return;
  }

  // データの保存
  function saveData(nextShoes) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(nextShoes)
      );

      shoes = nextShoes;
      return true;

    } catch (error) {
      alert("データを保存できませんでした。");
      return false;
    }
  }

  // 距離の計算
  function roundDistance(value) {
    return Math.round(value * 100) / 100;
  }

  function formatDistance(value) {
    return roundDistance(value)
      .toLocaleString("ja-JP");
  }

  // 今日の日付
  function today() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(
      now.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      now.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  // HTML要素を作成する共通処理
  function element(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    if (text !== undefined) {
      node.textContent = text;
    }

    return node;
  }

  // ボタンを作成する共通処理
  function makeButton(text, className, action) {
    const button = element(
      "button", className, text
    );

    button.type = "button";
    button.addEventListener("click", action);

    return button;
  }

  // 使用率・交換目安
  function createLifeIndicator(shoe) {

    const percent =
      shoe.distance / shoe.target * 100;

    const remaining = roundDistance(
      shoe.target - shoe.distance
    );

    const life = element("div", "shoe-life");

    let status = "使用中";

    if (percent >= 100) {
      life.classList.add("overdue");
      status = "交換目安到達";
    } else if (percent >= 80) {
      life.classList.add("warning");
      status = "交換検討";
    }

    const heading = element(
      "div", "life-heading"
    );

    const label = element(
      "span", "life-label", "使用率"
    );

    const rate = element(
      "span",
      "life-percent",
      (Math.floor(percent * 10) / 10)
        .toFixed(1) + "%"
    );

    heading.append(label, rate);

    const track = element("div", "life-track");
    const fill = element("div", "life-fill");

    fill.style.width =
      Math.min(100, Math.max(0, percent)) + "%";

    track.appendChild(fill);

    const details = element(
      "div", "life-details"
    );

    const target = element(
      "span",
      "life-target",
      "交換目安：" +
      formatDistance(shoe.target) + " km"
    );

    const state = element(
      "span", "life-status", status
    );

    details.append(target, state);

    const rest = element(
      "div", "life-remaining"
    );

    if (remaining > 0) {
      rest.textContent =
        "交換目安まで残り " +
        formatDistance(remaining) + " km";

    } else if (remaining === 0) {
      rest.textContent =
        "交換目安に到達しました";

    } else {
      rest.textContent =
        "交換目安を " +
        formatDistance(Math.abs(remaining)) +
        " km 超過";
    }

    life.append(heading, track, details, rest);

    return life;
  }

  // シューズカードの作成
  function createShoeCard(shoe) {

    const card = element(
      "article", "shoe-card"
    );

    const meta = element(
      "div",
      "shoe-meta",
      [shoe.brand, shoe.usage]
        .filter(Boolean).join(" ／ ")
    );

    const name = element(
      "h3", "", shoe.name
    );

    const distance = element(
      "div",
      "shoe-distance",
      formatDistance(shoe.distance) + " km"
    );

    card.append(meta, name, distance);

    if (shoe.retired) {

      card.classList.add("retired-card");

      const date = element(
        "div",
        "retired-date",
        "引退日：" +
        (shoe.retiredDate || "未設定")
          .replaceAll("-", "/")
      );

      card.appendChild(date);

    } else {
      card.appendChild(
        createLifeIndicator(shoe)
      );
    }

    const actions = element(
      "div", "shoe-actions"
    );

    const edit = makeButton(
      "編集",
      "edit-button",
      () => openForm(shoe)
    );

    const remove = makeButton(
      "削除",
      "delete-button",
      () => deleteShoe(shoe.id)
    );

    if (shoe.retired) {

      const restore = makeButton(
        "使用再開",
        "restore-button",
        () => restoreShoe(shoe.id)
      );

      actions.append(edit, restore, remove);

    } else {

      const retire = makeButton(
        "引退",
        "retire-button",
        () => retireShoe(shoe.id)
      );

      actions.append(edit, retire, remove);
    }

    card.appendChild(actions);

    return card;
  }

  // ホーム画面の更新
  function renderHome() {

    const active = shoes.filter(
      (shoe) => !shoe.retired
    );

    const retired = shoes.filter(
      (shoe) => shoe.retired
    );

    $("shoe-count").textContent =
      active.length;

    $("retired-count").textContent =
      retired.length;

    const total = shoes.reduce(
      (sum, shoe) => sum + shoe.distance, 0
    );

    $("total-distance").textContent =
      formatDistance(total);

    $("empty-state").hidden =
      active.length > 0;

    const list = $("shoe-list");
    list.replaceChildren();

    active.forEach((shoe) => {
      list.appendChild(
        createShoeCard(shoe)
      );
    });

    // 引退済み一覧の再作成
    const oldSection = $("retired-section");

    if (oldSection) {
      oldSection.remove();
    }

    if (retired.length > 0) {

      const section = element(
        "details", "retired-section"
      );

      section.id = "retired-section";
      section.open = retiredExpanded;

      section.addEventListener("toggle", () => {
        retiredExpanded = section.open;
      });

      const heading = element(
        "summary",
        "",
        "引退済みシューズ（" +
        retired.length + "足）"
      );

      const retiredList = element(
        "div", "retired-list"
      );

      retired.forEach((shoe) => {
        retiredList.appendChild(
          createShoeCard(shoe)
        );
      });

      section.append(heading, retiredList);

      $("home-screen").appendChild(section);
    }
  }

  // 画面の切り替え
  function showScreen(screenId) {

    [
      "home-screen",
      "form-screen",
      "run-screen",
      "history-screen"
    ].forEach((id) => {
      $(id).hidden = id !== screenId;
    });

    const isHome =
      screenId === "home-screen";

    const isHistory =
      screenId === "history-screen";

    $("bottom-nav").hidden =
      !isHome && !isHistory;

    $("add-shoe").hidden = !isHome;

    const homeButton = $("home-button");

    const historyButton =
      document.querySelector(
        '[data-feature="走行履歴"]'
      );

    homeButton.classList.toggle(
      "active", isHome
    );

    historyButton.classList.toggle(
      "active", isHistory
    );

    homeButton.removeAttribute("aria-current");
    historyButton.removeAttribute("aria-current");

    if (isHome) {
      homeButton.setAttribute(
        "aria-current", "page"
      );
    }

    if (isHistory) {
      historyButton.setAttribute(
        "aria-current", "page"
      );
    }

    window.scrollTo(0, 0);
  }

  function showHome() {
    editingId = null;
    editingRun = null;

    showScreen("home-screen");
    renderHome();
  }

  // シューズ登録・編集画面
  function openForm(shoe = null) {

    $("shoe-form").reset();

    editingId = shoe ? shoe.id : null;

    $("form-title").textContent =
      shoe ? "シューズ編集" : "シューズ登録";

    $("save-shoe").textContent =
      shoe ? "変更を保存する" : "登録する";

    $("brand").value = shoe?.brand ?? "";
    $("shoe-name").value = shoe?.name ?? "";
    $("usage").value = shoe?.usage ?? "ジョグ";

    $("initial-distance").value =
      shoe?.initialDistance ?? 0;

    $("target-distance").value =
      shoe?.target ?? 550;

    $("purchase-date").value =
      shoe?.purchaseDate ?? "";

    $("purchase-price").value =
      shoe?.purchasePrice ?? "";

    $("memo").value = shoe?.memo ?? "";

    showScreen("form-screen");
  }

  // シューズ情報の保存
  $("shoe-form").addEventListener(
    "submit", (event) => {

    event.preventDefault();

    const name = $("shoe-name").value.trim();

    const initialDistance =
      $("initial-distance").valueAsNumber;

    const target =
      $("target-distance").valueAsNumber;

    if (!name) {
      alert("シューズ名を入力してください。");
      return;
    }

    if (!Number.isFinite(initialDistance) ||
        initialDistance < 0 ||
        !Number.isFinite(target) ||
        target <= 0) {

      alert("走行距離を正しく入力してください。");
      return;
    }

    const existing = shoes.find(
      (shoe) => shoe.id === editingId
    );

    const recordedDistance = existing
      ? existing.distance - existing.initialDistance
      : 0;

    const shoe = {
      ...existing,
      id: existing?.id ?? crypto.randomUUID(),
      brand: $("brand").value.trim(),
      name: name,
      usage: $("usage").value,
      initialDistance: initialDistance,
      distance: roundDistance(
        initialDistance + recordedDistance
      ),
      target: target,
      purchaseDate: $("purchase-date").value,
      purchasePrice: $("purchase-price").value,
      memo: $("memo").value.trim(),
      runs: existing?.runs ?? [],
      retired: existing?.retired ?? false,
      retiredDate: existing?.retiredDate ?? ""
    };

    const nextShoes = existing
      ? shoes.map((item) =>
          item.id === editingId ? shoe : item
        )
      : [...shoes, shoe];

    if (saveData(nextShoes)) {
      showHome();
    }
  });

  // シューズの削除
  function deleteShoe(id) {

    const shoe = shoes.find(
      (item) => item.id === id
    );

    if (!shoe) return;

    if (!confirm(
      shoe.name + "を削除しますか？\n" +
      "走行履歴も削除されます。\n" +
      "この操作は元に戻せません。"
    )) return;

    const nextShoes = shoes.filter(
      (item) => item.id !== id
    );

    if (saveData(nextShoes)) {
      renderHome();
    }
  }

  // シューズの引退
  function retireShoe(id) {

    const shoe = shoes.find(
      (item) => item.id === id
    );

    if (!shoe || shoe.retired) return;

    if (!confirm(
      shoe.name + "を引退させますか？\n" +
      "走行履歴はそのまま保存されます。"
    )) return;

    const nextShoes = shoes.map((item) =>
      item.id === id
        ? {
            ...item,
            retired: true,
            retiredDate: today()
          }
        : item
    );

    if (saveData(nextShoes)) {
      renderHome();
    }
  }

  // シューズの使用再開
  function restoreShoe(id) {

    const shoe = shoes.find(
      (item) => item.id === id
    );

    if (!shoe || !shoe.retired) return;

    if (!confirm(
      shoe.name + "の使用を再開しますか？"
    )) return;

    const nextShoes = shoes.map((item) =>
      item.id === id
        ? {
            ...item,
            retired: false,
            retiredDate: ""
          }
        : item
    );

    if (saveData(nextShoes)) {
      renderHome();
    }
  }

  // 走行記録・編集画面
  function openRunForm(
    oldShoeId = null,
    oldRunId = null
  ) {

    editingRun = null;

    const oldShoe = shoes.find(
      (shoe) => shoe.id === oldShoeId
    );

    const oldRun = oldShoe?.runs.find(
      (run) => run.id === oldRunId
    );

    if (oldRun) {
      editingRun = {
        shoeId: oldShoeId,
        run: oldRun
      };
    }

    const available = shoes.filter(
      (shoe) =>
        !shoe.retired ||
        shoe.id === editingRun?.shoeId
    );

    if (available.length === 0) {
      alert("使用中のシューズを登録してください。");
      return;
    }

    $("run-form").reset();

    const select = $("run-shoe");
    select.replaceChildren();

    available.forEach((shoe) => {

      const option = element(
        "option",
        "",
        [shoe.brand, shoe.name]
          .filter(Boolean).join(" ") +
        (shoe.retired ? "（引退済み）" : "")
      );

      option.value = shoe.id;
      select.appendChild(option);
    });

    $("run-date").max = today();

    $("run-date").value =
      oldRun?.date ?? today();

    $("run-distance").value =
      oldRun?.distance ?? "";

    $("run-memo").value =
      oldRun?.memo ?? "";

    if (oldRun) {
      select.value = oldShoeId;
    }

    $("run-screen").querySelector("h2")
      .textContent = oldRun
        ? "走行記録の編集"
        : "走行記録";

    $("save-run").textContent = oldRun
      ? "変更を保存する"
      : "走行記録を保存";

    showScreen("run-screen");
    updateRunPreview();
  }

  // 距離のプレビュー
  function updateRunPreview() {

    const shoe = shoes.find(
      (item) => item.id === $("run-shoe").value
    );

    const distance =
      $("run-distance").valueAsNumber;

    const validDistance =
      Number.isFinite(distance) &&
      distance > 0 &&
      $("run-distance").validity.valid;

    const current = shoe?.distance ?? 0;

    const oldDistance =
      editingRun?.shoeId === shoe?.id
        ? editingRun?.run.distance ?? 0
        : 0;

    const next = current - oldDistance +
      (validDistance ? distance : 0);

    $("run-current-distance").textContent =
      formatDistance(current) + " km";

    $("run-next-distance").textContent =
      formatDistance(next) + " km";

    $("save-run").disabled =
      !shoe || !validDistance;
  }

  $("run-shoe").addEventListener(
    "change", updateRunPreview
  );

  $("run-distance").addEventListener(
    "input", updateRunPreview
  );

  // 走行記録の保存・編集
  $("run-form").addEventListener(
    "submit", (event) => {

    event.preventDefault();

    const shoeId = $("run-shoe").value;
    const date = $("run-date").value;

    const distance =
      $("run-distance").valueAsNumber;

    const memo = $("run-memo").value.trim();

    const shoe = shoes.find(
      (item) => item.id === shoeId
    );

    if (!shoe ||
        (shoe.retired &&
         shoe.id !== editingRun?.shoeId)) {

      alert("シューズを選択してください。");
      return;
    }

    if (!date || date > today()) {
      alert("走行日を正しく入力してください。");
      return;
    }

    if (!Number.isFinite(distance) ||
        distance <= 0 ||
        !$("run-distance").validity.valid) {

      alert("走行距離を正しく入力してください。");
      return;
    }

    const wasEditing = Boolean(editingRun);

    const run = {
      ...editingRun?.run,
      id: editingRun?.run.id ??
        crypto.randomUUID(),
      date: date,
      distance: roundDistance(distance),
      memo: memo,
      source: editingRun?.run.source ?? "manual",
      externalId:
        editingRun?.run.externalId ?? null,
      createdAt:
        editingRun?.run.createdAt ??
        new Date().toISOString()
    };

    const nextShoes = shoes.map((item) => {

      let next = { ...item };

      // 編集前の記録を取り除く
      if (editingRun &&
          item.id === editingRun.shoeId) {

        next.distance = roundDistance(
          next.distance -
          editingRun.run.distance
        );

        next.runs = next.runs.filter(
          (r) => r.id !== editingRun.run.id
        );
      }

      // 新しい記録を追加する
      if (item.id === shoeId) {

        next.distance = roundDistance(
          next.distance + run.distance
        );

        next.runs = [...next.runs, run];
      }

      return next;
    });

    $("save-run").disabled = true;

    if (saveData(nextShoes)) {

      editingRun = null;

      if (wasEditing) {
        showHistory();
      } else {
        showHome();
      }

    } else {
      updateRunPreview();
    }
  });

  // 走行記録の削除
  function deleteRun(shoeId, runId) {

    const shoe = shoes.find(
      (item) => item.id === shoeId
    );

    const run = shoe?.runs.find(
      (item) => item.id === runId
    );

    if (!run) return;

    if (!confirm(
      formatDistance(run.distance) +
      " kmの走行記録を削除しますか？\n" +
      "累積走行距離からも減算されます。"
    )) return;

    const nextShoes = shoes.map((item) => {

      if (item.id !== shoeId) return item;

      return {
        ...item,
        distance: roundDistance(
          item.distance - run.distance
        ),
        runs: item.runs.filter(
          (r) => r.id !== runId
        )
      };
    });

    if (saveData(nextShoes)) {
      renderHistory();
    }
  }

  // 走行履歴画面を開く
  function showHistory() {

    editingRun = null;

    const select = $("history-shoe");

    select.replaceChildren();

    const all = element(
      "option", "", "すべてのシューズ"
    );

    all.value = "all";
    select.appendChild(all);

    shoes.forEach((shoe) => {

      const option = element(
        "option",
        "",
        [shoe.brand, shoe.name]
          .filter(Boolean).join(" ") +
        (shoe.retired ? "（引退済み）" : "")
      );

      option.value = shoe.id;
      select.appendChild(option);
    });

    if (historyFilter !== "all" &&
        !shoes.some(
          (shoe) => shoe.id === historyFilter
        )) {

      historyFilter = "all";
    }

    select.value = historyFilter;

    showScreen("history-screen");
    renderHistory();
  }

  // 走行履歴の表示
  function renderHistory() {

    const selected = shoes.filter(
      (shoe) =>
        historyFilter === "all" ||
        shoe.id === historyFilter
    );

    const records = selected.flatMap(
      (shoe) => shoe.runs.map((run) => ({
        shoe: shoe,
        run: run
      }))
    );

    records.sort((a, b) =>
      b.run.date.localeCompare(a.run.date) ||
      (b.run.createdAt ?? "").localeCompare(
        a.run.createdAt ?? ""
      )
    );

    $("history-count").textContent =
      records.length;

    const total = records.reduce(
      (sum, record) =>
        sum + record.run.distance, 0
    );

    $("history-distance").textContent =
      formatDistance(total);

    $("history-empty").hidden =
      records.length > 0;

    const list = $("history-list");
    list.replaceChildren();

    records.forEach(({ shoe, run }) => {

      const card = element(
        "article", "history-card"
      );

      const date = element(
        "div",
        "history-date",
        run.date.replaceAll("-", "/")
      );

      const heading = element(
        "div", "history-heading"
      );

      const name = element(
        "div",
        "history-name",
        [shoe.brand, shoe.name]
          .filter(Boolean).join(" ") +
        (shoe.retired ? "（引退済み）" : "")
      );

      const km = element(
        "div",
        "history-km",
        formatDistance(run.distance) + " km"
      );

      heading.append(name, km);
      card.append(date, heading);

      if (run.memo) {
        card.appendChild(
          element("div", "history-memo", run.memo)
        );
      }

      const actions = element(
        "div", "shoe-actions"
      );

      const edit = makeButton(
        "編集",
        "edit-button",
        () => openRunForm(shoe.id, run.id)
      );

      const remove = makeButton(
        "削除",
        "delete-button",
        () => deleteRun(shoe.id, run.id)
      );

      actions.append(edit, remove);
      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  // 履歴の絞り込み
  $("history-shoe").addEventListener(
    "change", () => {

      historyFilter = $("history-shoe").value;
      renderHistory();
    }
  );

  // 走行記録画面から戻る
  function closeRunForm() {

    if (editingRun) {
      showHistory();
    } else {
      showHome();
    }
  }

  // 各ボタンの動作
  $("add-shoe").addEventListener(
    "click", () => openForm()
  );

  $("first-shoe").addEventListener(
    "click", () => openForm()
  );

  $("back-button").addEventListener(
    "click", showHome
  );

  $("cancel-button").addEventListener(
    "click", showHome
  );

  $("home-button").addEventListener(
    "click", showHome
  );

  $("run-back-button").addEventListener(
    "click", closeRunForm
  );

  $("run-cancel-button").addEventListener(
    "click", closeRunForm
  );

  document.querySelectorAll("[data-feature]")
    .forEach((button) => {

      button.addEventListener("click", () => {

        const feature = button.dataset.feature;

        if (feature === "走行記録") {
          openRunForm();

        } else if (feature === "走行履歴") {
          showHistory();

        } else {
          alert(
            feature +
            "は次の工程で実装します。"
          );
        }
      });
    });

  // 初期画面
  showHome();

});
