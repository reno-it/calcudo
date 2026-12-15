<?php
// Calcudo API - Pi auth verification and Pi payments for plans (approve/complete)
declare(strict_types=1);
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const PLAN_PRICES = ['basic' => 43.0, 'business' => 66.0, 'pro' => 99.0];
const PLAN_DAYS = 30;
$ROOT = dirname(__DIR__);
$cfgF = $ROOT . '/pi-config.php';
$CFG = is_file($cfgF) ? (require $cfgF) : [];
if (!is_array($CFG)) $CFG = [];
$API = rtrim((string)($CFG['api_base'] ?? 'https://api.minepi.com/v2'), '/');
$KEY = (string)($CFG['api_key'] ?? '');
$DATA = $ROOT . '/data';

function out(array $a, int $c = 200): void { http_response_code($c); echo json_encode($a); exit; }

function pi_call(string $m, string $path, string $auth, ?array $body = null): array {
    global $API;
    $ch = curl_init($API . $path);
    $h = ['Authorization: ' . $auth, 'Accept: application/json'];
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_CUSTOMREQUEST => $m]);
    if ($body !== null) { $h[] = 'Content-Type: application/json'; curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body)); }
    elseif ($m === 'POST') { curl_setopt($ch, CURLOPT_POSTFIELDS, ''); }
    curl_setopt($ch, CURLOPT_HTTPHEADER, $h);
    $r = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $j = is_string($r) ? json_decode($r, true) : null;
    return [$code, is_array($j) ? $j : []];
}

function me(string $token): array {
    if ($token === '' || strlen($token) > 4096) out(['ok' => false, 'err' => 'auth'], 401);
    [$c, $j] = pi_call('GET', '/me', 'Bearer ' . $token);
    if ($c !== 200 || empty($j['uid'])) out(['ok' => false, 'err' => 'auth'], 401);
    return $j;
}

function plan_file(): string { global $DATA; if (!is_dir($DATA)) @mkdir($DATA, 0700, true); return $DATA . '/plans.json'; }
function plan_all(): array { $f = plan_file(); $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : []; return is_array($j) ? $j : []; }
function plan_of(string $uid): array {
    $a = plan_all(); $p = $a[$uid] ?? null;
    if (!is_array($p) || (int)($p['until'] ?? 0) < time()) return ['plan' => 'free', 'until' => 0];
    return ['plan' => (string)$p['plan'], 'until' => (int)$p['until']];
}
function set_plan(string $uid, string $plan, string $pid): array {
    $f = plan_file();
    $fp = fopen($f, 'c+'); if (!$fp) return plan_of($uid);
    flock($fp, LOCK_EX);
    $j = json_decode((string)stream_get_contents($fp), true); if (!is_array($j)) $j = [];
    $cur = $j[$uid] ?? ['plan' => 'free', 'until' => 0, 'pids' => []];
    $pids = is_array($cur['pids'] ?? null) ? $cur['pids'] : [];
    if (!in_array($pid, $pids, true)) {
        $now = time(); $until = (int)($cur['until'] ?? 0);
        $base = ($cur['plan'] ?? '') === $plan && $until > $now ? $until : $now;
        $pids[] = $pid; if (count($pids) > 50) $pids = array_slice($pids, -50);
        $j[$uid] = ['plan' => $plan, 'until' => $base + PLAN_DAYS * 86400, 'pids' => $pids, 't' => gmdate('c')];
        ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode($j)); fflush($fp);
    }
    flock($fp, LOCK_UN); fclose($fp);
    return plan_of($uid);
}

function pid(array $in): string {
    $p = (string)($in['paymentId'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{4,128}$/', $p)) out(['ok' => false, 'err' => 'payment id'], 400);
    return $p;
}
function payment(string $pid): array {
    global $KEY;
    [$c, $p] = pi_call('GET', '/payments/' . $pid, 'Key ' . $KEY);
    if ($c !== 200 || empty($p['identifier'])) out(['ok' => false, 'err' => 'payment lookup'], 502);
    return $p;
}
function plan_payment(array $p, string $uid): string {
    $plan = (string)($p['metadata']['plan'] ?? '');
    if (($p['user_uid'] ?? '') !== $uid || ($p['metadata']['kind'] ?? '') !== 'plan' || !isset(PLAN_PRICES[$plan])) return '';
    return abs((float)($p['amount'] ?? 0) - PLAN_PRICES[$plan]) < 1e-7 ? $plan : '';
}
function plan_out(array $pl): array { return ['ok' => true, 'plan' => $pl['plan'], 'until' => $pl['until'] * 1000]; }

$a = (string)($_GET['a'] ?? '');
if ($a === 'ping') out(['ok' => true, 'app' => 'calcudo', 'key' => $KEY !== '']);
/* ---------- Pi shop directory ---------- */
const SHOP_TYPES = ['grocery', 'food', 'store', 'service', 'coffee', 'fashion', 'phone', 'bakery'];
function dir_file(): string { global $DATA; if (!is_dir($DATA)) @mkdir($DATA, 0700, true); return $DATA . '/shops.json'; }
function dir_all(): array { $f = dir_file(); $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : []; return is_array($j) ? $j : []; }
function clean_txt($v, int $max): string {
    $s = strip_tags((string)$v);
    $s = preg_replace('~(https?://|www\.)\S*~i', '', $s);
    $s = preg_replace('/[\x00-\x1F\x7F<>]/u', ' ', $s);
    $s = trim(preg_replace('/\s+/u', ' ', (string)$s));
    return mb_substr($s, 0, $max);
}
function dir_pub(array $r): array { return ['id' => $r['id'], 'name' => $r['name'], 'type' => $r['type'], 'city' => $r['city'], 'country' => $r['country'], 'cc' => (string)($r['cc'] ?? ''), 'note' => $r['note'], 'since' => $r['since']]; }
function city_key(string $c): string { return mb_strtolower(trim(preg_replace('/\s+/u', ' ', $c))); }
if ($a === 'shops_map') {
    $C = [];
    foreach (dir_all() as $r) {
        if (!is_array($r) || !empty($r['hidden'])) continue;
        $cc = (string)($r['cc'] ?? ''); $ck = $cc !== '' ? $cc : '~' . mb_strtolower((string)$r['country']);
        if (!isset($C[$ck])) $C[$ck] = ['cc' => $cc, 'name' => (string)$r['country'], 'n' => 0, 'cities' => []];
        $C[$ck]['n']++;
        $k = city_key((string)$r['city']);
        if (!isset($C[$ck]['cities'][$k])) $C[$ck]['cities'][$k] = ['city' => mb_convert_case(trim((string)$r['city']), MB_CASE_TITLE, 'UTF-8'), 'n' => 0];
        $C[$ck]['cities'][$k]['n']++;
    }
    $list = array_values(array_map(function ($c) { $ci = array_values($c['cities']); usort($ci, function ($x, $y) { return $y['n'] <=> $x['n'] ?: strcmp($x['city'], $y['city']); }); $c['cities'] = $ci; return $c; }, $C));
    usort($list, function ($x, $y) { return $y['n'] <=> $x['n'] ?: strcmp($x['name'], $y['name']); });
    out(['ok' => true, 'total' => array_sum(array_column($list, 'n')), 'countries' => $list]);
}
if ($a === 'shops') {
    $q = mb_strtolower(clean_txt($_GET['q'] ?? '', 40));
    $fcc = preg_match('/^[A-Z]{2}$/', (string)($_GET['cc'] ?? '')) ? (string)$_GET['cc'] : '';
    $fco = mb_strtolower(clean_txt($_GET['country'] ?? '', 40)); $fci = city_key(clean_txt($_GET['city'] ?? '', 40));
    $list = array_values(array_filter(dir_all(), function ($r) use ($q, $fcc, $fco, $fci) {
        if (!is_array($r) || !empty($r['hidden'])) return false;
        if ($fcc !== '' && ($r['cc'] ?? '') !== $fcc) return false;
        if ($fcc === '' && $fco !== '' && (($r['cc'] ?? '') !== '' || mb_strtolower((string)$r['country']) !== $fco)) return false;
        if ($fci !== '' && city_key((string)$r['city']) !== $fci) return false;
        if ($q === '') return true;
        return mb_strpos(mb_strtolower($r['name'] . ' ' . $r['city'] . ' ' . $r['country']), $q) !== false;
    }));
    usort($list, function ($x, $y) { return strcmp((string)$y['updated'], (string)$x['updated']); });
    out(['ok' => true, 'count' => count($list), 'shops' => array_map('dir_pub', array_slice($list, 0, 100))]);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(['ok' => false, 'err' => 'method'], 405);
$in = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($in)) $in = [];
$u = me((string)($in['accessToken'] ?? ''));
$uid = (string)$u['uid'];

if ($a === 'me') { $pl = plan_of($uid); out(['ok' => true, 'uid' => $uid, 'username' => (string)($u['username'] ?? ''), 'plan' => $pl['plan'], 'until' => $pl['until'] * 1000]); }

if ($a === 'shop_me') { $all = dir_all(); out(['ok' => true, 'shop' => isset($all[$uid]) ? dir_pub($all[$uid]) : null]); }
if ($a === 'shop_save' || $a === 'shop_del') {
    $fp = fopen(dir_file(), 'c+'); if (!$fp) out(['ok' => false, 'err' => 'storage'], 500);
    flock($fp, LOCK_EX);
    $all = json_decode((string)stream_get_contents($fp), true); if (!is_array($all)) $all = [];
    $res = ['ok' => true, 'shop' => null];
    if ($a === 'shop_del') { unset($all[$uid]); }
    else {
        $name = clean_txt($in['name'] ?? '', 40); $city = clean_txt($in['city'] ?? '', 40); $country = clean_txt($in['country'] ?? '', 40);
        $type = (string)($in['type'] ?? ''); $note = clean_txt($in['note'] ?? '', 120);
        $cc = preg_match('/^[A-Z]{2}$/', (string)($in['cc'] ?? '')) ? (string)$in['cc'] : '';
        if ($name === '' || $city === '' || $country === '' || !in_array($type, SHOP_TYPES, true)) { flock($fp, LOCK_UN); fclose($fp); out(['ok' => false, 'err' => 'fields'], 400); }
        $old = $all[$uid] ?? null;
        $all[$uid] = ['id' => substr(sha1('mdn' . $uid), 0, 12), 'name' => $name, 'type' => $type, 'city' => $city, 'country' => $country, 'cc' => $cc, 'note' => $note,
            'since' => $old['since'] ?? gmdate('Y-m-d'), 'updated' => gmdate('c'), 'hidden' => !empty($old['hidden'])];
        $res['shop'] = dir_pub($all[$uid]);
    }
    ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode($all)); fflush($fp); flock($fp, LOCK_UN); fclose($fp);
    out($res);
}

/* ---------- support tickets ---------- */
const TK_CATS = ['account', 'plans', 'qr', 'cashier', 'bug', 'other'];
function tk_file(): string { global $DATA; if (!is_dir($DATA)) @mkdir($DATA, 0700, true); return $DATA . '/tickets.json'; }
function clean_msg($v, int $max): string {
    $s = str_replace("\r", '', strip_tags((string)$v));
    $s = preg_replace('/[\x00-\x09\x0B-\x1F\x7F<>]/u', ' ', $s);
    $s = preg_replace("/\n{3,}/", "\n\n", (string)$s);
    return trim(mb_substr((string)$s, 0, $max));
}
function tk_pub(array $t): array {
    return ['id' => $t['id'], 'cat' => $t['cat'], 'subject' => $t['subject'], 'status' => $t['status'], 'created' => $t['created'], 'updated' => $t['updated'],
        'msgs' => array_map(function ($m) { return ['from' => $m['from'], 't' => $m['t'], 'text' => $m['text']]; }, $t['msgs'])];
}
if (in_array($a, ['ticket_list', 'ticket_new', 'ticket_reply', 'ticket_close'], true)) {
    $fp = fopen(tk_file(), 'c+'); if (!$fp) out(['ok' => false, 'err' => 'storage'], 500);
    flock($fp, $a === 'ticket_list' ? LOCK_SH : LOCK_EX);
    $all = json_decode((string)stream_get_contents($fp), true); if (!is_array($all)) $all = [];
    $mine = function () use (&$all, $uid) { $r = []; foreach ($all as $t) if (($t['uid'] ?? '') === $uid) $r[] = tk_pub($t); usort($r, function ($x, $y) { return $y['updated'] <=> $x['updated']; }); return array_slice($r, 0, 30); };
    $now = time(); $err = '';
    if ($a === 'ticket_new') {
        $cat = in_array($in['cat'] ?? '', TK_CATS, true) ? $in['cat'] : 'other';
        $sub = clean_txt($in['subject'] ?? '', 80); $txt = clean_msg($in['text'] ?? '', 1500);
        $open = 0; $today = 0;
        foreach ($all as $t) if (($t['uid'] ?? '') === $uid) { if ($t['status'] !== 'closed') $open++; if ($t['created'] > $now - 86400) $today++; }
        if ($sub === '' || $txt === '') $err = 'empty';
        elseif ($open >= 3 || $today >= 5) $err = 'limit';
        else {
            $id = strtoupper(substr(bin2hex(random_bytes(4)), 0, 6));
            $all[$id] = ['id' => $id, 'uid' => $uid, 'user' => (string)($u['username'] ?? ''), 'cat' => $cat, 'subject' => $sub, 'status' => 'open',
                'created' => $now, 'updated' => $now, 'msgs' => [['from' => 'user', 't' => $now, 'text' => $txt]]];
        }
    } elseif ($a === 'ticket_reply' || $a === 'ticket_close') {
        $id = (string)($in['id'] ?? '');
        if (!isset($all[$id]) || ($all[$id]['uid'] ?? '') !== $uid) $err = 'notfound';
        elseif ($a === 'ticket_close') { $all[$id]['status'] = 'closed'; $all[$id]['updated'] = $now; }
        else {
            $txt = clean_msg($in['text'] ?? '', 1500);
            if ($txt === '') $err = 'empty';
            elseif (count($all[$id]['msgs']) >= 40) $err = 'limit';
            else { $all[$id]['msgs'][] = ['from' => 'user', 't' => $now, 'text' => $txt]; $all[$id]['status'] = 'open'; $all[$id]['updated'] = $now; }
        }
    }
    if ($a !== 'ticket_list' && $err === '') {
        ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode($all, JSON_UNESCAPED_UNICODE)); fflush($fp); @chmod(tk_file(), 0600);
    }
    $list = $mine(); flock($fp, LOCK_UN); fclose($fp);
    if ($err !== '') out(['ok' => false, 'err' => $err, 'tickets' => $list], 400);
    out(['ok' => true, 'tickets' => $list]);
}

/* ---------- cloud backup (paid plans) ---------- */
if ($a === 'backup_put' || $a === 'backup_get' || $a === 'backup_info') {
    $bdir = $DATA . '/backup'; if (!is_dir($bdir)) @mkdir($bdir, 0700, true);
    $bf = $bdir . '/' . substr(hash('sha256', 'calcudo-bk:' . $uid), 0, 32) . '.json';
    if ($a === 'backup_info') { out(['ok' => true, 't' => is_file($bf) ? filemtime($bf) : 0]); }
    if ($a === 'backup_get') {
        if (!is_file($bf)) out(['ok' => false, 'err' => 'none'], 404);
        $j = json_decode((string)file_get_contents($bf), true);
        out(['ok' => true, 't' => (int)($j['t'] ?? 0), 'data' => $j['data'] ?? null]);
    }
    if (plan_of($uid)['plan'] === 'free') out(['ok' => false, 'err' => 'plan'], 402);
    if (!isset($in['data']) || !is_array($in['data'])) out(['ok' => false, 'err' => 'data'], 400);
    $enc = json_encode(['t' => time(), 'data' => $in['data']]);
    if (strlen($enc) > 4 * 1024 * 1024) out(['ok' => false, 'err' => 'too big'], 413);
    $tmp = $bf . '.tmp'; file_put_contents($tmp, $enc, LOCK_EX); @chmod($tmp, 0600); rename($tmp, $bf);
    out(['ok' => true, 't' => time()]);
}

if ($KEY === '') out(['ok' => false, 'err' => 'server not configured'], 500);

if ($a === 'approve') {
    $id = pid($in); $p = payment($id);
    if (plan_payment($p, $uid) === '') out(['ok' => false, 'err' => 'invalid payment'], 400);
    [$c] = pi_call('POST', '/payments/' . $id . '/approve', 'Key ' . $KEY);
    out(['ok' => $c === 200], $c === 200 ? 200 : 502);
}

if ($a === 'complete') {
    $id = pid($in);
    $tx = (string)($in['txid'] ?? '');
    if (!preg_match('/^[A-Za-z0-9]{8,128}$/', $tx)) out(['ok' => false, 'err' => 'txid'], 400);
    $p = payment($id);
    $plan = plan_payment($p, $uid);
    if ($plan === '') out(['ok' => false, 'err' => 'invalid payment'], 400);
    if (empty($p['status']['developer_completed'])) {
        [$c] = pi_call('POST', '/payments/' . $id . '/complete', 'Key ' . $KEY, ['txid' => $tx]);
        if ($c !== 200) out(['ok' => false, 'err' => 'complete failed'], 502);
    }
    out(plan_out(set_plan($uid, $plan, $id)));
}

if ($a === 'incomplete') {
    $id = pid($in); $p = payment($id);
    if (($p['user_uid'] ?? '') !== $uid) out(['ok' => false, 'err' => 'not yours'], 403);
    $tx = (string)($p['transaction']['txid'] ?? '');
    if ($tx !== '') {
        if (empty($p['status']['developer_completed'])) {
            [$c] = pi_call('POST', '/payments/' . $id . '/complete', 'Key ' . $KEY, ['txid' => $tx]);
            if ($c !== 200) out(['ok' => false, 'err' => 'complete failed'], 502);
        }
        $plan = plan_payment($p, $uid);
        if ($plan !== '') out(plan_out(set_plan($uid, $plan, $id)));
        out(plan_out(plan_of($uid)));
    }
    pi_call('POST', '/payments/' . $id . '/cancel', 'Key ' . $KEY);
    out(plan_out(plan_of($uid)) + ['cancelled' => true]);
}

out(['ok' => false, 'err' => 'unknown action'], 404);
