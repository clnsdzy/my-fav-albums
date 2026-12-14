<img width="1889" height="997" alt="image" src="https://github.com/user-attachments/assets/a90d1819-a435-46d9-9402-04d880447b18" />

---

A personally curated archive showcasing my all-time favorite music records. This app provides a gallery-like experience for exploring my personal collection of music that has defined my journey in life through sound.

## Features

- Explore a ranked collection with album summaries and shareable detail pages.
- Filter the collection by genre, year, or rating.
- **Dynamic Sorting**: Sort albums by Rank, Year, Rating, or Album Name.
- **Spotify Integration**: Preview tracks directly within the app via embedded Spotify players in the album detail view.

## Tech Stack

- Built with React 19 and TypeScript
- **Styling**: Tailwind CSS for utility-first, artistic styling
- **Animations**: Motion (formerly Framer Motion) for layout and entrance animations
- **Icons**: Lucide React for consistent, crisp SVG icons
- **Data**: Static album data with Spotify and Apple Music integration (Supabase Integration soon ⏳)

## Getting Started

1.  Clone the repository.
2.  Run `npm ci` to install dependencies.
3.  Start the development server: `npm run dev`
4.  Open your browser to `http://localhost:3000/my-fav-albums/`

## Deploying

The Vercel build serves clean URLs from the domain root and upgrades old hash links. Use `npm run deploy` to publish the hash-routed build at `/my-fav-albums/` on GitHub Pages.

## Managing albums

Set `ALBUM_ADMIN_PIN` to a 6–12 digit PIN in the gitignored `.env.local` file and start Vite. On localhost, follow **Manage albums** in the footer or open `/my-fav-albums/#/admin`. After unlocking, search or filter the collection, add and edit albums, replace covers, archive and restore entries, or save a new order. Cover uploads generate a WebP thumbnail.

The local form writes to `src/album-catalog.json` and `public/images/`. Review the changes and run `npm run check:catalog` before publishing.

On Vercel, open the [Album Manager](https://my-fav-albums.vercel.app/admin). The online editor commits catalog and artwork changes together on `main` and shows the deployment status. Open an album’s history to review its GitHub revisions and restore earlier details and artwork. Archived albums are hidden from the gallery and return at the end of the active order when restored. Pull `main` before editing the catalog locally.

To enable the Vercel editor, add a new random 12-digit `ALBUM_ADMIN_PIN` and a fine-grained `ALBUM_ADMIN_GITHUB_TOKEN` as Production Secrets. Scope the token to `clnsdzy/my-fav-albums` with Contents read and write. Enable a Vercel Firewall rate limit on `POST /api/album-admin/session` before setting `VITE_ALBUM_ADMIN_ENABLED=true` for Production and redeploying.

For a manual edit, keep each album's `slug` stable and leave `legacy_rank` intact for existing entries. Save a WebP thumbnail with the same base name in `public/images/thumbnails/`, with a longest edge of up to 480 pixels.

## Spotify listening status

The homepage displays the current Spotify track when one is playing. It shows the most recently played song otherwise. Only the track title, artist, artwork URL, and Spotify link appear in the public response.

1. Create a Web API app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard). Register `http://127.0.0.1:8888/spotify/callback` as its redirect URI.
2. Run `npm run spotify:authorize -- YOUR_CLIENT_ID` and open the URL printed in the terminal. Approve access to playback state and recent tracks. The command saves the Client ID and refresh token in the gitignored `.env.local` file. Restart Vite to check the status locally.
3. Deploy the [`spotify-status`](./spotify-status) directory as a Vercel project using the **Other** framework preset. Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_REFRESH_TOKEN` as server environment variables for Production, then deploy the function with those settings.
4. Set `VITE_SPOTIFY_STATUS_URL` in the gallery's `.env.local` to the deployed HTTPS endpoint, including `/api/now-playing`. Run the existing GitHub Pages publishing workflow so that the build includes the endpoint URL.

Spotify requires the owner of a Development Mode app to have Premium. Refresh tokens expire after six months. Run `npm run spotify:authorize` again and update the hosted refresh token when it expires.

## Collection goal

The aim is to get to 50 music albums by the end of 2026.

## Footnotes
* and counting. The aim is to get to 50 music albums by the end of 2026.

## Featured Spotify playlists

Deploy the updated spotify-status project alongside the gallery. Its /api/playlists route uses the same server credentials as /api/now-playing. Set VITE_SPOTIFY_STATUS_URL to the full now-playing URL for both the gallery build and the online admin functions. Local development uses the credentials in .env.local.

Open #/admin and expand Spotify playlists. Paste a full open.spotify.com playlist URL. Each add, reorder or removal saves immediately. The online editor commits the ordered IDs to src/playlist-catalog.json on main. Local edits update that file on disk. Removing a feature leaves Spotify unchanged.

The gallery at #/playlists reads the current order from /api/featured on entry and when the window regains focus. The standalone Spotify service handles public playlists by clnsdzy. Its response can be cached for one minute. The Spotify embed supplies the tracklist. Duration appears when Spotify returns timings for every track in the initial response.

For private playlists, run `npm run spotify:authorize -- --playlists` after configuring SPOTIFY_CLIENT_ID. Grant read-only playlist access and set SPOTIFY_PLAYLIST_TOKEN from .env.local as a sensitive production variable on the gallery project. Keep that token separate from playback credentials. Redeploy the gallery after changing credentials.

The dashboard checkbox allows public display of the selected playlist’s details even when Spotify marks it private. It stores a private: prefix on the ID in Git. The public metadata route checks that exact entry on main and verifies ownership before returning details. Removing the entry stops future lookups but does not erase Git history. Private playlists have no embedded player. To change sharing for an existing playlist, submit its link again with the desired option selected.

Run node --import tsx --test scripts/playlists.test.ts for offline checks.
