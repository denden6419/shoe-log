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

  // 数値の表示形式
  function formatDistance(value) {
    return Number(value.toFixed(2))
      .toLocaleString("ja-JP");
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
      card.append(meta, name, distance, target, actions);
      list.appendChild(card);

    });
  }

  // ホーム画面に戻る
  function showHome() {
    $("home-screen").hidden = false;
    $("form-screen").hidden = true;
    $("bottom-nav").hidden = false;
    $("add-shoe").hidden = false;
    editingId = null;
    renderHome();
    window.scrollTo(0, 0);
  }

  // 登録・編集画面を開く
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

    $("home-screen").hidden = true;
    $("form-screen").hidden = false;
    $("bottom-nav").hidden = true;
    $("add-shoe").hidden = true;

    window.scrollTo(0, 0);
  }

  // 登録・編集内容の保存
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
      distance: initialDistance + recordedDistance,
      target: target,
      purchaseDate: $("purchase-date").value,
      purchasePrice: $("purchase-price").value,
      memo: $("memo").value.trim()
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

  // 未実装機能の案内
  document.querySelectorAll("[data-feature]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        alert(
          button.dataset.feature +
          "は次の工程で実装します。"
        );
      });
    });

  // 初期画面の表示
  showHome();

});
