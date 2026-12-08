# Solana Experiences — solanaexperiences.in

Brazilian-inspired craft beer experiences. *Beer. Barbecue. Bossa Nova.*

A fast static website (free hosting on GitHub Pages) with a full admin panel at **/admin**.
There is no build step. Upload the files and it works.

## What's inside

| Path | What it is |
|---|---|
| `index.html`, `about.html`, `products.html`, `events.html`, `experience.html`, `contact.html` | The main pages. All their content is edited in the admin. |
| `event.html?e=…` | Detail page for each event (map, schedule, gallery, share buttons, calendar links) |
| `page.html?p=…` | Any extra page you create in the admin |
| `admin/` | The admin panel |
| `assets/js/config.js` | **The only file you edit by hand:** database connection |
| `assets/img/` | Brand library: logos, label art, illustrations, social posts |
| `supabase/schema.sql` | Database setup (run once when you go live) |
| `CNAME` | Tells GitHub Pages to serve the site on solanaexperiences.in |

## What the admin can do

- **Pages and sections.** Edit every page and add new pages. You can add, hide, duplicate, delete and reorder sections, either by dragging them or with the ↑↓ buttons. There are 13 section types: hero, text and image, image, products, events, feature cards, carousel, gallery, call to action, contact form, scrolling ticker, custom HTML embed and spacer. A live preview shows on desktop and mobile.
- **Theme.** Change every brand colour, pick heading, script and body fonts from any Google Font, set corner roundness and button shape, choose the logos, and turn the illustrated parade on or off. The preview updates live.
- **Media library.** Drag-and-drop uploads. Each image is saved in up to four sizes (480, 960, 1600 and 2400 px). The site serves the right size for each screen, and every image placement has a display-size choice.
- **Carousels.** Create as many as you like and drop any of them into any page.
- **Popups.** Design them (colours, image placement, size, position, animation) with a live preview. Set the trigger (on load, after a delay, on scroll or on exit), how often it shows, which pages it appears on, and a start and end date. A popup can optionally collect email sign-ups.
- **Events.** Set the name, start and end date, start and end time, location and Google Maps link, and choose whether to embed a map. Add a description, schedule, price, tickets or RSVP link, tags, gallery and video. The **shareable event card** generator makes Instagram post, story, square and link-preview sizes, which you can download as PNG or share directly. Upcoming events appear on the home page automatically.
- **Products.** Set the name, type and sub-type (you manage the list of types), status (current, upcoming, limited or retired), pictures, description, tasting notes, pairing, size, ABV and card colour.
- **Messages.** Read contact-form messages and popup sign-ups, and export them as CSV.
- **Settings.** Contact details, footer, the 21+ age check, and backup or restore.

## Right now: preview mode

`config.js` is empty, so the site runs in **preview mode**. All admin edits are saved in *your browser only*. Use this mode to try everything.
**Site settings → Download backup** saves your work so you can restore it on the live site later.

---

## Going live

### 1. Put it on GitHub
1. On github.com, create a new **public** repository, for example `solana-website`.
2. Upload **everything inside this folder** to the root of the repo. That includes `CNAME` and `.nojekyll`.
3. In the repo, open **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, then **main**, then **/(root)**, and save.
4. Still on that page, set *Custom domain* to `solanaexperiences.in` and save.

### 2. Point the domain at GitHub (Hostinger)
In Hostinger, go to **Domains → solanaexperiences.in → DNS / Nameservers → DNS records**:

1. Delete any existing **A** and **AAAA** records for `@`. Hostinger's parking page usually adds these. Also delete any **CNAME** record for `www`.
2. Add four **A** records, each with Name `@`:
   `185.199.108.153` · `185.199.109.153` · `185.199.110.153` · `185.199.111.153`
3. Optional, for IPv6: add four **AAAA** records with Name `@`:
   `2606:50c0:8000::153` · `2606:50c0:8001::153` · `2606:50c0:8002::153` · `2606:50c0:8003::153`
4. Add a **CNAME** record with Name `www` pointing to `YOUR-GITHUB-USERNAME.github.io`.
5. Wait for DNS to propagate. This takes anywhere from minutes to a few hours.
6. Back in GitHub **Settings → Pages**, tick **Enforce HTTPS** once it becomes available.

Recommended: in your GitHub account go to **Settings → Pages → Add a domain** and verify `solanaexperiences.in`. This stops anyone else from claiming the domain on GitHub.

### 3. Connect the database (so admin edits go live)
1. Create a free project at supabase.com. The region **Mumbai (ap-south-1)** is closest to Pune.
2. Open **SQL Editor**, paste in `supabase/schema.sql`, and click Run.
3. Go to **Authentication → Users → Add user** to create each owner's login. Then run the `insert into public.admins …` line at the bottom of the schema file with each owner's email.
4. Turn off public sign-ups under **Authentication → Sign In / Providers**.
5. Under **Authentication → URL Configuration**, set the Site URL to `https://solanaexperiences.in`.
6. Copy the **Project URL** and the **publishable (anon) key** from **Project Settings → API** into `assets/js/config.js`. Commit the change.
   *Both values are safe to publish in a public repo, because the database rules in `schema.sql` control who can change what. Never put the `service_role` / secret key in this file.*
7. Open `solanaexperiences.in/admin` and sign in. Then either click **Load starter content** or use **Site settings → Restore backup** to load your preview-mode work.

## Notes
- The sample events (19 Dec and 9 Jan) and the "Next Pour" product are placeholders. Edit or delete them in the admin.
- Contact email is set to `hello@solanaexperiences.in`. Change it under Site settings if you use a different address.
- Fonts load from Google Fonts. The theme panel can use any Google Font by name.
- Images and illustrations in `assets/img` come from the Solana label artwork and social media calendar.
