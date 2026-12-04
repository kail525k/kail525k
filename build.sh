#!/bin/sh
# 정적 파일을 dist로 모으고, ElevenLabs 효과음을 받아 dist/sfx에 넣는다.
# 서명 주소가 만료되면 현재 운영 중인 사이트의 sfx를 그대로 이어받는다.
rm -rf dist && mkdir -p dist/sfx
cp -r index.html shim.js supabase.js manifest.json og.jpg *.png img dist/
dl() {
  n=$1; u=$2
  if [ -f "sfx/$n.mp3" ]; then cp "sfx/$n.mp3" dist/sfx/; return; fi
  curl -sfL --max-time 25 -o "dist/sfx/$n.mp3" "$u" && echo "ok $n (elevenlabs)" && return
  curl -sfL --max-time 25 -o "dist/sfx/$n.mp3" "https://mungseok-woad.vercel.app/sfx/$n.mp3" && echo "ok $n (prev)" && return
  rm -f "dist/sfx/$n.mp3"; echo "miss $n"
}
B=https://elevenlabsusercontent.com/database/workspace/a3ca1335264d410cbec942af3aadc165/content_generation
dl jab    "$B/UHVuZnyGFaYoAa8FMkUQ/3M8qCxdDHbjMxPH6Xsga/content.mp3?Expires=1796392800&KeyName=assets-cdn-key-1&Signature=nId5AcrRht0J5mXgHhglXQgyx3s="
dl heavy  "$B/7GQGvpuMKA1kd2obw5GY/KshdGJvVg2DhE0m8lnap/content.mp3?Expires=1796392800&KeyName=assets-cdn-key-1&Signature=zulugARhbb-ckDbw1-Zbgd6aS90="
dl bonk   "$B/7hBj1wt2wofbeWXAhfSt/aZLt0RIBfwM7zDtp3AiX/content.mp3?Expires=1796392800&KeyName=assets-cdn-key-1&Signature=4rJTDF5mr42OcNwC26rUmnGak4s="
dl splash "$B/5U7G7iVNgiIpINe3vysW/94i62eDgz6OxHQqmt8bw/content.mp3?Expires=1796392800&KeyName=assets-cdn-key-1&Signature=XlJZhy0gUmfJw0upnpUJ3jXFM78="
dl pie    "$B/NiRcOrcHK3TcoL0L97eR/Q0GhUekylZY6w6rCX1qr/content.mp3?Expires=1796392800&KeyName=assets-cdn-key-1&Signature=Fb7hRDPPhwsGWr8sMCOT_ktShKs="
dl paper  "$B/FNNTBsMkHnq67QS3hPQW/Spv25qCWbPfhYNB4dZVN/content.mp3?Expires=1796392800&KeyName=assets-cdn-key-1&Signature=TrnieI3K-wPSeAw6OvGojmmZ6Qg="
dl ult    "$B/Fzh7NklQPJMa0Ifgv5Xm/ZPVITQTWcc3yDd1xSx3f/content.mp3?Expires=1796392800&KeyName=assets-cdn-key-1&Signature=Ny6mMdCMwuw8UFiYyv4lxfESK6U="
ls -la dist/sfx
