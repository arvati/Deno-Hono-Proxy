#!/usr/bin/env bash
#export DENO_INSTALL="${HOME}/.deno"
#export DENO_DIR="${HOME}/${REPL_SLUG}/.deno"

# Include bin folder in PATH if not already
#[[ ! ":$PATH:" == *":${DENO_INSTALL}/bin:"* ]] && export PATH="${PATH}:${DENO_INSTALL}/bin";

if ! command -v deno >/dev/null; then
  echo "Installing Deno ..."
  # nix-shell -p deno
  bash <(curl -fsSL https://deno.land/install.sh || echo "exit 1") >/dev/null
  [[ $? -ne 0 ]] && { echo "Failed!"; exit 1; } || echo "Done!"
fi

if ! command -v deployctl >/dev/null; then
  echo "Installing deployctl ..."
  bash <(deno install --global -Arf jsr:@deno/deployctl || echo "exit 1") >/dev/null
  [[ $? -ne 0 ]] && { echo "Failed!"; exit 1; } || echo "Done!"
fi

# get Replit database URL 
DBURL=$([ -f "/tmp/replitdb" ] && cat /tmp/replitdb || echo $REPLIT_DB_URL)
# check if ACCESS_TOKEN => curl $REPLIT_DB_URL/ACCESS_TOKEN has been passed as argument
[ $# -eq 0 ] && export TOKEN="$(curl -s $DBURL/ACCESS_TOKEN)"

if [ -z "$TOKEN" ] ; then
  [ $# -eq 0 ] && TOKEN="error" || export TOKEN="${1}"
  curl -XDELETE $DBURL/ACCESS_TOKEN
  curl -XPOST $DBURL/ACCESS_TOKEN=$TOKEN
fi


