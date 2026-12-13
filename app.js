document.addEventListener("DOMContentLoaded", () => {

  const STORAGE_KEY = "shoe-log-data";
  const $ = (id) => document.getElementById(id);

  let shoes = [];
  let editingId = null;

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
        runs: shoe.runs ?? []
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

  // 小数点以下2桁に丸める
  function roundDistance(value) {
    return Math.round(value * 100) / 100;
  }

  // 距離の表示形式
  function formatDistance(value) {
    return roundDistance(value)
      .toLocaleString("ja-JP");
  }

  // 今日の日付を取得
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

  // シューズの使用率・交換目安
  function createLifeIndicator(shoe) {

    const percent =
      shoe.distance / shoe.target * 100;

    const remaining = roundDistance(
      shoe.target - shoe.distance
    );

    const life = document.createElement("div");
    life.className = "shoe-life";

    let status = "使用中";

    if (percent >= 100) {
      life.classList.add("overdue");
      status = "交換目安到達";
    } else if (percent >= 80) {
      life.classList.add("warning");
      status = "交換検討";
    }

    const heading = document.createElement("div");
    heading.className = "life-heading";

    const label = document.createElement("span");
    label.className = "life-label";
    label.textContent = "使用率";

    const rate = document.createElement("span");
    rate.className = "life-percent";
    rate.textContent =
      (Math.floor(percent * 10) / 10).toFixed(1) + "%";

    heading.append(label, rate);

    // 使用率バー
    const track = document.createElement("div");
    track.className = "life-track";

    const fill = document.createElement("div");
    fill.className = "life-fill";

    fill.style.width =
      Math.min(100, Math.max(0, percent)) + "%";

    track.appendChild(fill);

    // 交換目安と使用状態
    const details = document.createElement("div");
    details.className = "life-details";

    const target = document.createElement("span");
    target.className = "life-target";
    target.textContent =
      "交換目安：" + formatDistance(shoe.target) + " km";

    const state = document.createElement("span");
    state.className = "life-status";
    state.textContent = status;

    details.append(target, state);

    // 交換目安までの残り距離
    const rest = document.createElement("div");
    rest.className = "life-remaining";

    if (remaining > 0) {
      rest.textContent =
        "交換目安まで残り " +
        formatDistance(remaining) + " km";
    } else if (remaining === 0) {
      rest.textContent = "交換目安に到達しました";
    } else {
      rest.textContent =
        "交換目安を " +
        formatDistance(Math.abs(remaining)) +
        " km 超過";
    }

    life.append(heading, track, details, rest);

    return life;
  }
  
  // ホーム画面の更新
  function renderHome() {

    $("shoe-count").textContent = shoes.length;

    const total = shoes.reduce(
      (sum, shoe) => sum + shoe.distance, 0
    );

    $("total-distance").textContent =
      formatDistance(total);

    $("empty-state").hidden = shoes.length > 0;

    const list = $("shoe-list");
    list.replaceChildren();

    shoes.forEach((shoe) => {

      const card = document.createElement("article");
      card.className = "shoe-card";

      const meta = document.createElement("div");
      meta.className = "shoe-meta";
      meta.textContent = [shoe.brand, shoe.usage]
        .filter(Boolean).join(" ／ ");

      const name = document.createElement("h3");
      name.textContent = shoe.name;

      const distance = document.createElement("div");
      distance.className = "shoe-distance";
      distance.textContent =
        formatDistance(shoe.distance) + " km";

      const target = document.createElement("div");
      target.className = "shoe-target";
      target.textContent =
        "交換目安：" + shoe.target + " km";

      const actions = document.createElement("div");
      actions.className = "shoe-actions";

      const edit = document.createElement("button");
      edit.className = "edit-button";
      edit.textContent = "編集";
      edit.addEventListener("click", () => {
        openForm(shoe);
      });

      const remove = document.createElement("button");
      remove.className = "delete-button";
      remove.textContent = "削除";
      remove.addEventListener("click", () => {
        deleteShoe(shoe.id);
      });

      actions.append(edit, remove);
            card.append(
        meta,
        name,
        distance,
        createLifeIndicator(shoe),
        actions
      );
      list.appendChild(card);

    });
  }

  // 画面の切り替え
  function showScreen(screenId) {

    ["home-screen", "form-screen", "run-screen"]
      .forEach((id) => {
        $(id).hidden = id !== screenId;
      });

    const isHome = screenId === "home-screen";

    $("bottom-nav").hidden = !isHome;
    $("add-shoe").hidden = !isHome;

    window.scrollTo(0, 0);
  }

  // ホーム画面に戻る
  function showHome() {
    editingId = null;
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

  // シューズ登録・編集内容の保存
  $("shoe-form").addEventListener("submit", (event) => {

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
      runs: existing?.runs ?? []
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

    const confirmed = confirm(
      shoe.name + "を削除しますか？\n" +
      "走行記録も削除されます。\n" +
      "削除したデータは元に戻せません。"
    );

    if (!confirmed) return;

    const nextShoes = shoes.filter(
      (item) => item.id !== id
    );

    if (saveData(nextShoes)) {
      renderHome();
    }
  }

  // 走行記録画面を開く
  function openRunForm() {

    if (shoes.length === 0) {
      alert("先にシューズを登録してください。");
      return;
    }

    $("run-form").reset();

    const select = $("run-shoe");
    select.replaceChildren();

    shoes.forEach((shoe) => {

      const option = document.createElement("option");

      option.value = shoe.id;
      option.textContent = [
        shoe.brand,
        shoe.name
      ].filter(Boolean).join(" ");

      select.appendChild(option);

    });

    $("run-date").value = today();
    $("run-date").max = today();

    showScreen("run-screen");
    updateRunPreview();
  }

  // 加算後の距離をプレビュー
  function updateRunPreview() {

    const shoe = shoes.find(
      (item) => item.id === $("run-shoe").value
    );

    const distance =
      $("run-distance").valueAsNumber;

    const validDistance =
      Number.isFinite(distance) && distance > 0;

    const current = shoe?.distance ?? 0;

    const next = current +
      (validDistance ? distance : 0);

    $("run-current-distance").textContent =
      formatDistance(current) + " km";

    $("run-next-distance").textContent =
      formatDistance(next) + " km";

    $("save-run").disabled =
      !shoe || !validDistance;
  }

  // 入力変更時にプレビューを更新
  $("run-shoe").addEventListener(
    "change", updateRunPreview
  );

  $("run-distance").addEventListener(
    "input", updateRunPreview
  );

  // 走行記録の保存
  $("run-form").addEventListener("submit", (event) => {

    event.preventDefault();

    const shoeId = $("run-shoe").value;
    const date = $("run-date").value;

    const distance =
      $("run-distance").valueAsNumber;

    const memo = $("run-memo").value.trim();

    const shoe = shoes.find(
      (item) => item.id === shoeId
    );

    if (!shoe) {
      alert("シューズを選択してください。");
      return;
    }

    if (!date || date > today()) {
      alert("走行日を正しく入力してください。");
      return;
    }

    if (!Number.isFinite(distance) ||
        distance <= 0) {
      alert("走行距離を正しく入力してください。");
      return;
    }

    // 走行記録を作成
    const run = {
      id: crypto.randomUUID(),
      date: date,
      distance: roundDistance(distance),
      memo: memo,
      source: "manual",
      externalId: null,
      createdAt: new Date().toISOString()
    };

    // 走行距離を加算
    const nextShoes = shoes.map((item) => {

      if (item.id !== shoeId) return item;

      return {
        ...item,
        distance: roundDistance(
          item.distance + run.distance
        ),
        runs: [...item.runs, run]
      };

    });

    $("save-run").disabled = true;

    if (saveData(nextShoes)) {
      showHome();
    } else {
      updateRunPreview();
    }

  });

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
    "click", showHome
  );

  $("run-cancel-button").addEventListener(
    "click", showHome
  );

  // 走行記録・未実装ボタン
  document.querySelectorAll("[data-feature]")
    .forEach((button) => {

      button.addEventListener("click", () => {

        if (button.dataset.feature === "走行記録") {
          openRunForm();
        } else {
          alert(
            button.dataset.feature +
            "は次の工程で実装します。"
          );
        }

      });

    });

  // 初期画面の表示
  showHome();

});
