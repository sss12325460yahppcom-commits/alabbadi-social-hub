SUPABASE_URL=http://db ALLOWED_USER_ID=me TELEGRAM_CHAT_IDS=@ok,@bad PORT=3999 node --import ./test/mock.mjs server/index.mjs & P=$!
sleep 1
for d in '"@ok","@bad"' '"@other"'; do curl -s -w ' %{http_code}\n' -d "{\"body\":\"x\",\"destinations\":[$d]}" http://localhost:3999/posts; done
sleep 1; kill $P
SUPABASE_URL=http://db ALLOWED_USER_ID=me TELEGRAM_CHAT_IDS=@ok PORT=3999 node --import ./test/mock.mjs server/index.mjs & P=$!
sleep 1
curl -s -w ' %{http_code}\n' -d '{"body":"x","destinations":["@ok"],"media_url":"http://db/storage/v1/object/public/media/me/1.mp4"}' http://localhost:3999/posts
sleep 1; kill $P
