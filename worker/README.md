# Moondiety verify backend

Cloudflare Worker + D1. Lives at `api.moondiety.com`. It links a Discord account to a device, puts the user in the Discord server, and tells the loader yes or no.

No OAuth tokens are stored. The token is used once to join the server and then thrown away.

## Discord portal

1. Go to https://discord.com/developers/applications and make a new application.
2. Copy the Application ID. That is `DISCORD_CLIENT_ID`.
3. Open OAuth2. Copy the Client Secret. That is `DISCORD_CLIENT_SECRET`.
4. Under Redirects add `https://api.moondiety.com/auth/callback`.
5. Open Bot, press Reset Token, copy it. That is `DISCORD_BOT_TOKEN`.
6. Open OAuth2, URL Generator, tick `bot` and the `Create Instant Invite` permission, open the link it makes and add the bot to your server.
7. Turn on Developer Mode in Discord, right click your server, Copy Server ID. That is `GUILD_ID`.

## Cloudflare

1. Moondiety.com must be on Cloudflare (nameservers pointed there).
2. In DNS, add a record for `api` (type AAAA, name `api`, value `100::`, proxied on). The Worker route catches the traffic, the IP is just a placeholder.
3. Do not add any route for `moondiety.com/*`. Only `api.moondiety.com/*` is used.
4. In Security -> WAF -> Rate limiting rules, add 1 free rule matching `api.moondiety.com/*` (or hostname equals `api.moondiety.com`) that blocks an IP if it sends more than 30 requests in 10 seconds so spam gets stopped before hitting the Worker.

## Deploy

```
cd web/worker
npx wrangler login
npx wrangler d1 create moondiety-verify
```

Copy the `database_id` it prints into `wrangler.toml`.

```
npx wrangler d1 execute moondiety-verify --remote --file=schema.sql
npx wrangler secret put DISCORD_CLIENT_ID
npx wrangler secret put DISCORD_CLIENT_SECRET
npx wrangler secret put DISCORD_BOT_TOKEN
npx wrangler secret put GUILD_ID
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```

`SESSION_SECRET` is any long random string (at least 32 characters).

## Routes

- `GET /auth/login?hwid=` starts Discord login
- `GET /auth/callback` Discord sends the user back here
- `GET /api/device/status?hwid=&recheck=1` returns `{verified:true|false}`
- `GET /api/me` account info and devices (needs login)
- `POST /api/devices/unlink` body `{hwid}` removes a device (needs login)
- `POST /auth/logout` logs out

Errors send the user to `https://moondiety.com/verified?error=` with `bad`, `denied`, `busy` or `full`.
