# Library download helper – setup (about 5 minutes, free)

**Why:** Project Gutenberg and Internet Archive don't let web pages download books. On your PC the
local server handles this, but GitHub Pages and the iPhone app have no server. This small helper
runs for free on Cloudflare and does the downloading for your Library.

**What it costs:** nothing. Cloudflare's free plan allows 100 000 requests a day, which is far
more than a reading library needs.

**Is it safe?** Only your Library can use it: every request needs your secret key, and browsers may
only use it from your Card Hub site. The key is kept as a *secret* in Cloudflare and in your Library,
never in the code or on GitHub. See [`worker.js`](worker.js) for every check.

---

## 1. Create the key (in the Library)
1. Open Card Hub → **Library** → **Sources** → **Download helper**.
2. Press **Create a new key**. A long random key is created and copied to your clipboard.
   Keep this page open – you'll paste the key in step 3.

## 2. Create the helper on Cloudflare
1. Sign up or log in at <https://dash.cloudflare.com> (free account).
2. Go to **Workers & Pages** → **Create application** → choose the **Hello World** worker → name it
   `card-hub-helper` → **Deploy**.
3. Press **Edit code**. Delete everything in the editor and paste the full contents of
   [`worker.js`](worker.js) (open it on GitHub → **Raw** → select all → copy).
4. Press **Deploy**.

## 3. Add the key as a secret
1. Open the worker → **Settings** → **Variables and Secrets** → **Add**.
2. Type: **Secret** · Name: `HELPER_KEY` · Value: paste the key from step 1.
3. Press **Deploy**.

*(Optional)* Add a plain variable `ALLOWED_HOSTS` with the value
`gutendex.com,gutenberg.org,archive.org,standardebooks.org` to allow only these book sites.
If you later use your own domain for Card Hub, add a variable `ALLOWED_ORIGINS` with
`https://your-domain,https://kavun221.github.io`.

## 4. Connect the Library
1. Copy the worker's address from Cloudflare, e.g. `https://card-hub-helper.yourname.workers.dev`.
2. In **Library → Sources → Download helper**, paste the address (the key is already there) → **Test** → **Save**.
3. Done. With GitHub Sync on, the address and key reach your other devices automatically. Without
   sync, enter them on each device.

Now **Get books** → search → **+ Add** works on the website and in the iPhone app.

---

### If something goes wrong
| Message | What to do |
|---|---|
| *Wrong key* | The key in the Library and `HELPER_KEY` in Cloudflare are different. Paste it again in Cloudflare (Settings → Variables and Secrets) and deploy. |
| *Helper not set up* | The secret `HELPER_KEY` is missing in Cloudflare (step 3). |
| *This site may not use the helper* | You opened Card Hub from an address not in `ALLOWED_ORIGINS`. Add it (step 3, optional part). |
| *could not be reached* | Check the address: it must start with `https://` and end with `.workers.dev`. |
| *Error 1027* | The free daily limit was used up. It resets at midnight UTC. |

**Change the key** (for example if you think someone saw it): press **Create a new key** in the
Library, paste it as `HELPER_KEY` in Cloudflare, deploy, then **Save** in the Library.
