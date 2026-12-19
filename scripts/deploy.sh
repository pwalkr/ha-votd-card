#!/bin/sh
# Copy the build to a Home Assistant host for testing, served at /local/dev/ha-votd-card.js.
# HA_SSH is the ssh destination of a shell with /homeassistant, e.g. the SSH add-on;
# HA_SUDO=sudo when that user cannot write /homeassistant/www.
# Piped through cat because scp fails against the add-on's shell.
set -eu
: "${HA_SSH:?set HA_SSH, e.g. HA_SSH=hassio@homeassistant.local}"
ssh "$HA_SSH" "${HA_SUDO:-} sh -c 'mkdir -p /homeassistant/www/dev && cat > /homeassistant/www/dev/ha-votd-card.js'" < dist/ha-votd-card.js
echo "deployed; bump the dashboard resource's ?v= and reload"
