#!/bin/bash
# Calcudo: buat / ganti kata sandi panel admin (https://calcudo.shop/admin/)
set -u
D="$HOME/domains/calcudo.shop"; F="$D/admin-config.php"
[ -d "$D" ] || { echo "GAGAL: $D tidak ada"; exit 1; }
read -r -s -p "Kata sandi admin baru (minimal 10 karakter): " P1; echo
read -r -s -p "Ulangi kata sandi: " P2; echo
[ "$P1" = "$P2" ] || { echo "GAGAL: kata sandi tidak sama"; exit 1; }
[ ${#P1} -ge 10 ] || { echo "GAGAL: minimal 10 karakter"; exit 1; }
H=$(P="$P1" php -r 'echo password_hash(getenv("P"), PASSWORD_DEFAULT);')
case "$H" in '$2y$'*|'$argon'*) ;; *) echo "GAGAL: hash tidak terbentuk"; exit 1;; esac
umask 077
printf "<?php return ['pass_hash' => '%s'];\n" "$H" > "$F.tmp" && mv "$F.tmp" "$F" && chmod 600 "$F"
php -l "$F" >/dev/null || { echo "GAGAL: file config rusak"; exit 1; }
echo "OK  kata sandi admin disimpan (hanya hash) di $F"
echo "Buka https://calcudo.shop/admin/ lalu masuk dengan kata sandi tadi."
