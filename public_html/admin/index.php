<?php
// Calcudo admin panel: support tickets, shop directory, summary. Password is set with ~/domains/calcudo.shop/set-admin.sh
declare(strict_types=1);
header('X-Frame-Options: DENY');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');
$ROOT = dirname(__DIR__, 2);
$DATA = $ROOT . '/data';
$ACF = $ROOT . '/admin-config.php';
$AC = is_file($ACF) ? (require $ACF) : [];
$HASH = is_array($AC) ? (string)($AC['pass_hash'] ?? '') : '';
session_name('CCADM');
session_set_cookie_params(['lifetime' => 0, 'path' => '/admin/', 'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['SERVER_PORT'] ?? '') == 443, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function jload(string $f): array { $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : []; return is_array($j) ? $j : []; }
function jedit(string $f, callable $fn): void {
    $fp = fopen($f, 'c+'); if (!$fp) return; flock($fp, LOCK_EX);
    $j = json_decode((string)stream_get_contents($fp), true); if (!is_array($j)) $j = [];
    $j = $fn($j);
    ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode($j, JSON_UNESCAPED_UNICODE)); fflush($fp); flock($fp, LOCK_UN); fclose($fp); @chmod($f, 0600);
}
function tgl(int $t): string { return $t ? gmdate('d M Y H:i', $t + 7 * 3600) . ' WIB' : '-'; }
function go(string $q = ''): void { header('Location: ./' . $q); exit; }
$CATS = ['account' => 'Akun & masuk', 'plans' => 'Paket & pembayaran', 'qr' => 'Terima Pi QR', 'cashier' => 'Kasir & laporan', 'bug' => 'Ada yang rusak', 'other' => 'Lainnya'];
$ST = ['open' => 'Menunggu', 'answered' => 'Dijawab', 'closed' => 'Ditutup'];
$msg = '';

/* ---------- login ---------- */
if (isset($_GET['logout'])) { $_SESSION = []; session_destroy(); go(); }
$ok = !empty($_SESSION['adm']) && ($_SESSION['exp'] ?? 0) > time();
if (!$ok) {
    $err = '';
    if ($HASH === '') $err = 'Kata sandi admin belum dibuat. Jalankan di terminal: bash ~/domains/calcudo.shop/set-admin.sh';
    elseif (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
        $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '?'); $lf = $DATA . '/admin-login.json'; $now = time();
        $L = jload($lf); $L = array_filter($L, function ($v) use ($now) { return is_array($v) && ($v['t'] ?? 0) > $now - 900; });
        $n = (int)($L[$ip]['n'] ?? 0);
        if ($n >= 5) $err = 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.';
        elseif (password_verify((string)($_POST['p'] ?? ''), $HASH)) {
            unset($L[$ip]); jedit($lf, function () use ($L) { return $L; });
            session_regenerate_id(true); $_SESSION['adm'] = 1; $_SESSION['exp'] = $now + 12 * 3600; $_SESSION['csrf'] = bin2hex(random_bytes(16)); go();
        } else {
            $L[$ip] = ['n' => $n + 1, 't' => $now]; jedit($lf, function () use ($L) { return $L; }); $err = 'Kata sandi salah.';
        }
    }
    ?><!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Calcudo Admin</title><link rel="icon" href="../favicon.ico"><style><?php echo CSS(); ?></style></head><body>
<form method="post" class="login card"><img src="../logo.svg?v=2" alt="" width="56"><h1>Calcudo Admin</h1>
<?php if ($err) echo '<p class="bad">' . h($err) . '</p>'; ?>
<?php if ($HASH !== '') { ?><input type="password" name="p" placeholder="Kata sandi admin" autofocus required><button class="btn">Masuk</button><?php } ?>
</form></body></html><?php
    exit;
}

/* ---------- actions ---------- */
$tf = $DATA . '/tickets.json'; $sf = $DATA . '/shops.json';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    if (!hash_equals((string)($_SESSION['csrf'] ?? ''), (string)($_POST['csrf'] ?? ''))) { http_response_code(400); exit('CSRF'); }
    $act = (string)($_POST['act'] ?? ''); $id = (string)($_POST['id'] ?? '');
    if ($act === 'reply' || $act === 'close' || $act === 'reopen') {
        $txt = trim(mb_substr(str_replace("\r", '', strip_tags((string)($_POST['text'] ?? ''))), 0, 3000));
        jedit($tf, function ($all) use ($act, $id, $txt) {
            if (!isset($all[$id])) return $all; $now = time();
            if ($act === 'reply' && $txt !== '') { $all[$id]['msgs'][] = ['from' => 'admin', 't' => $now, 'text' => $txt]; $all[$id]['status'] = 'answered'; }
            if ($act === 'close') $all[$id]['status'] = 'closed';
            if ($act === 'reopen') $all[$id]['status'] = 'open';
            $all[$id]['updated'] = $now; return $all;
        });
        go('?t=' . rawurlencode($id));
    }
    if ($act === 'hide' || $act === 'show' || $act === 'del') {
        jedit($sf, function ($all) use ($act, $id) {
            foreach ($all as $k => $r) if (($r['id'] ?? '') === $id) {
                if ($act === 'del') unset($all[$k]); else $all[$k]['hidden'] = $act === 'hide';
            }
            return $all;
        });
        go('?v=dir');
    }
}
$csrf = h($_SESSION['csrf']);
$tickets = jload($tf); $shops = jload($sf); $plans = jload($DATA . '/plans.json');
uasort($tickets, function ($a, $b) { return ($b['updated'] ?? 0) <=> ($a['updated'] ?? 0); });
$nOpen = count(array_filter($tickets, function ($t) { return ($t['status'] ?? '') === 'open'; }));
$v = (string)($_GET['v'] ?? 'tk'); $tid = (string)($_GET['t'] ?? '');
function planLabel(array $plans, string $uid): string {
    $p = $plans[$uid] ?? null; if (!is_array($p) || ($p['until'] ?? 0) < time()) return 'Free';
    return ucfirst((string)$p['plan']) . ' s/d ' . gmdate('d M', (int)$p['until'] + 7 * 3600);
}
?><!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Calcudo Admin</title><link rel="icon" href="../favicon.ico"><style><?php echo CSS(); ?></style></head><body>
<header><a class="brand" href="./"><img src="../logo.svg?v=2" alt="" width="28"><b>Calcudo Admin</b></a><a class="out" href="?logout=1">Keluar</a></header>
<nav><a href="./" class="<?php echo $v === 'tk' ? 'on' : ''; ?>">Tiket<?php if ($nOpen) echo ' <i>' . $nOpen . '</i>'; ?></a><a href="?v=dir" class="<?php echo $v === 'dir' ? 'on' : ''; ?>">Direktori toko</a><a href="?v=sum" class="<?php echo $v === 'sum' ? 'on' : ''; ?>">Ringkasan</a></nav>
<main>
<?php
if ($tid !== '' && isset($tickets[$tid])) {
    $t = $tickets[$tid];
    echo '<p><a href="./">&lsaquo; Semua tiket</a></p><div class="card"><h2>' . h($t['subject']) . '</h2>';
    echo '<p class="mut">#' . h($t['id']) . ' &middot; ' . h($CATS[$t['cat']] ?? $t['cat']) . ' &middot; <span class="st ' . h($t['status']) . '">' . h($ST[$t['status']] ?? $t['status']) . '</span><br>@' . h($t['user']) . ' &middot; ' . h(planLabel($plans, (string)$t['uid'])) . ' &middot; uid ' . h(substr((string)$t['uid'], 0, 8)) . '&hellip;</p>';
    foreach ($t['msgs'] as $m) echo '<div class="msg ' . ($m['from'] === 'admin' ? 'adm' : '') . '"><small>' . ($m['from'] === 'admin' ? 'Admin Calcudo' : '@' . h($t['user'])) . ' &middot; ' . tgl((int)$m['t']) . '</small><div>' . nl2br(h($m['text'])) . '</div></div>';
    echo '<form method="post"><input type="hidden" name="csrf" value="' . $csrf . '"><input type="hidden" name="id" value="' . h($tid) . '">';
    echo '<textarea name="text" rows="5" placeholder="Tulis balasan (bahasa pengguna). Jangan pernah meminta passphrase."></textarea>';
    echo '<button class="btn" name="act" value="reply">Kirim balasan</button> ';
    echo $t['status'] === 'closed' ? '<button class="btn gray" name="act" value="reopen">Buka lagi</button>' : '<button class="btn gray" name="act" value="close">Tutup tiket</button>';
    echo '</form></div>';
} elseif ($v === 'dir') {
    echo '<div class="card"><h2>Direktori toko (' . count($shops) . ')</h2><p class="mut">Toko yang disembunyikan tidak tampil di aplikasi.</p>';
    if (!$shops) echo '<p class="mut">Belum ada toko.</p>';
    foreach ($shops as $r) {
        $hid = !empty($r['hidden']);
        echo '<div class="row"><div><b>' . h($r['name'] ?? '') . '</b>' . ($hid ? ' <span class="st closed">disembunyikan</span>' : '') . '<br><small>' . h(($r['city'] ?? '') . ', ' . ($r['country'] ?? '')) . ' &middot; ' . h($r['type'] ?? '') . '</small>';
        if (!empty($r['note'])) echo '<br><small class="mut">' . h($r['note']) . '</small>';
        echo '</div><form method="post"><input type="hidden" name="csrf" value="' . $csrf . '"><input type="hidden" name="id" value="' . h($r['id'] ?? '') . '">';
        echo $hid ? '<button class="btn sm" name="act" value="show">Tampilkan</button>' : '<button class="btn sm gray" name="act" value="hide">Sembunyikan</button>';
        echo ' <button class="btn sm gray" name="act" value="del" onclick="return confirm(\'Hapus toko ini?\')">Hapus</button></form></div>';
    }
    echo '</div>';
} elseif ($v === 'sum') {
    $act = ['basic' => 0, 'business' => 0, 'pro' => 0]; $all = 0;
    foreach ($plans as $p) { if (!is_array($p)) continue; $all++; if (($p['until'] ?? 0) > time() && isset($act[$p['plan'] ?? ''])) $act[$p['plan']]++; }
    $bk = is_dir($DATA . '/backup') ? count(glob($DATA . '/backup/*.json') ?: []) : 0;
    $cnt = ['open' => 0, 'answered' => 0, 'closed' => 0]; foreach ($tickets as $t) if (isset($cnt[$t['status'] ?? ''])) $cnt[$t['status']]++;
    echo '<div class="card"><h2>Ringkasan</h2><div class="grid">';
    foreach (['Basic aktif' => $act['basic'], 'Business aktif' => $act['business'], 'Pro aktif' => $act['pro'], 'Pernah bayar paket' => $all, 'Tiket menunggu' => $cnt['open'], 'Tiket dijawab' => $cnt['answered'], 'Tiket ditutup' => $cnt['closed'], 'Toko di direktori' => count($shops), 'Cadangan cloud' => $bk] as $k => $n)
        echo '<div><small>' . h($k) . '</small><b>' . (int)$n . '</b></div>';
    echo '</div></div>';
} else {
    $f = (string)($_GET['f'] ?? 'open'); $q = mb_strtolower(trim((string)($_GET['q'] ?? '')));
    echo '<div class="card"><h2>Tiket bantuan</h2><div class="chips">';
    foreach (['open' => 'Menunggu', 'answered' => 'Dijawab', 'closed' => 'Ditutup', 'all' => 'Semua'] as $k => $l) echo '<a href="?f=' . $k . '" class="' . ($f === $k ? 'on' : '') . '">' . $l . '</a>';
    echo '</div><form class="srch"><input type="hidden" name="f" value="' . h($f) . '"><input name="q" value="' . h($q) . '" placeholder="Cari subjek, @username, #id"></form>';
    $n = 0;
    foreach ($tickets as $t) {
        if ($f !== 'all' && ($t['status'] ?? '') !== $f) continue;
        if ($q !== '' && mb_strpos(mb_strtolower($t['subject'] . ' ' . $t['user'] . ' ' . $t['id']), ltrim($q, '@#')) === false) continue;
        $n++; $last = end($t['msgs']);
        echo '<a class="row tk" href="?t=' . rawurlencode($t['id']) . '"><div><b>' . h($t['subject']) . '</b><br><small>#' . h($t['id']) . ' &middot; @' . h($t['user']) . ' &middot; ' . h($CATS[$t['cat']] ?? '') . ' &middot; ' . tgl((int)$t['updated']) . '</small><br><small class="mut">' . h(mb_substr((string)($last['text'] ?? ''), 0, 90)) . '</small></div><span class="st ' . h($t['status']) . '">' . h($ST[$t['status']] ?? '') . '</span></a>';
    }
    if (!$n) echo '<p class="mut">Tidak ada tiket.</p>';
    echo '</div>';
}
?>
</main></body></html>
<?php
function CSS(): string { return <<<'CSS'
*{box-sizing:border-box}body{margin:0;background:#f6f7f9;color:#1d2330;font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:#14213D}header{background:#14213D;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:10px 14px}
.brand{display:flex;align-items:center;gap:8px;color:#fff;text-decoration:none;font-size:17px}.out{color:#F2B705}
nav{display:flex;gap:4px;background:#fff;border-bottom:1px solid #e3e6ea;padding:0 8px;overflow-x:auto}nav a{padding:12px 10px;text-decoration:none;font-weight:600;color:#6b7280;border-bottom:3px solid transparent;white-space:nowrap}
nav a.on{color:#14213D;border-color:#F2B705}nav i{font-style:normal;background:#b42318;color:#fff;border-radius:10px;padding:0 7px;font-size:12px}
main{max-width:760px;margin:0 auto;padding:14px}.card{background:#fff;border:1px solid #e3e6ea;border-radius:14px;padding:14px;margin-bottom:12px}
h1{font-size:22px;margin:8px 0 14px}h2{font-size:18px;margin:0 0 8px}.mut,small.mut{color:#6b7280}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #f0f1f3;text-decoration:none;color:inherit}.row:last-child{border:0}
.st{font:700 11px system-ui;border-radius:6px;padding:2px 7px;white-space:nowrap}.st.open{background:#fff4d6;color:#7a5800}.st.answered{background:#dff5e8;color:#0a6b39}.st.closed{background:#e9ecf0;color:#6b7280}
.msg{background:#f6f7f9;border-radius:12px;padding:9px 11px;margin:8px 0}.msg.adm{background:#fff6d6}.msg div{margin-top:3px;word-wrap:break-word}
textarea,input{width:100%;padding:11px 12px;border:1px solid #d9dde2;border-radius:10px;font:15px system-ui;margin:8px 0}
.btn{background:#F2B705;color:#14213D;border:0;border-radius:10px;padding:11px 16px;font:700 15px system-ui;cursor:pointer}.btn.gray{background:#e9ecf0}.btn.sm{padding:7px 11px;font-size:13px}
.row form{display:flex;gap:6px;flex-shrink:0}.chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}.chips a{border:1px solid #d9dde2;border-radius:20px;padding:6px 12px;text-decoration:none;font-weight:600;font-size:13px}
.chips a.on{background:#14213D;color:#fff;border-color:#14213D}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.grid div{background:#f6f7f9;border-radius:10px;padding:10px}.grid b{display:block;font-size:22px}
.login{max-width:360px;margin:12vh auto;text-align:center}.bad{color:#b42318}
CSS; }
