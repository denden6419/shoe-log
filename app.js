// 画面の読み込み完了後に実行
document.addEventListener("DOMContentLoaded", () => {

  // 操作ボタンを取得
  const buttons = document.querySelectorAll(
    "[data-feature]"
  );

  // 各ボタンに動作を設定
  buttons.forEach((button) => {
    button.addEventListener("click", () => {

      const feature = button.dataset.feature;

      alert(feature + "は次の工程で実装します。");

    });
  });

});
