<?php
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>手放し</title>
    <link rel="icon" type="image/svg+xml" href="./img/favicon.svg?v=2">
    <link rel="stylesheet" href="css/reset.css">
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
<main class="stage">
    <canvas id="fx" aria-hidden="true"></canvas>

    <section class="card" id="card">
      <div class="card__inner">
        <header class="head">
          <h1 class="title">手放して</h1>
          <p class="desc">もう考えなくても大丈夫</p>
        </header>

        <form id="confessForm" class="form" method="post" action="save.php" autocomplete="off">
  
          <div class="field">
            <textarea id="text" name="text" class="textarea" maxlength="10000"
              placeholder="誰にも言わないこと、言えないこと"></textarea>
            <div id="overlay" class="overlay" aria-hidden="true"></div>
          </div>

          <div class="row">
            <button type="submit" id="sealBtn" class="btn">
              <span class="btn__text">手放す</span>
            </button>

            <button type="button" id="clearBtn" class="btn btn--ghost">
              クリア
            </button>

            <button id="secretKey" class="secretKey" type="button" aria-label="解除">
                🔑
            </button>
            <button id="trashBtn" class="trashBtn" type="button" aria-label="完全に消す">
              ⌫
            </button>
          </div>
        </form>
      </div>
    </section>
    <div id="hole" class="hole" aria-hidden="true"></div>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  </main>

  <script src="js/anim.js"></script>
  <script src="js/app.js"></script>
    
</body>
</html>