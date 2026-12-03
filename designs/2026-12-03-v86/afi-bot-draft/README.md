# AFI nightly check (draft, not installed)

What it does: once a night reads indianathletics.in/circulars/ and /news-press-releases/ (public pages, two requests), saves new items to Firestore `afi_pending`. Admin approves in the "AFI Auto-Bot" tab; approval copies the item to `circulars` or `press_releases` (source AFI). Nothing is published automatically.

To switch on (needs Sai's OK):
1. Copy `tools/afi-sync/` and `.github/workflows/afi-sync.yml` into the repo.
2. Replace `taa-admin.html` with `taa-admin.new.html` (only the AFI tab, its loader and one line in switchTab change).
3. Add the two rules in `firestore.rules.afi-addition.txt` to `firestore.rules` and publish them.
4. Firebase console > Project settings > Service accounts > Generate new private key. In GitHub: repo Settings > Secrets and variables > Actions > New secret named FIREBASE_SERVICE_ACCOUNT, paste the whole JSON file. Then delete the downloaded file.
5. GitHub > Actions > "AFI sync" > Run workflow once. It will show what it found. If it fails with "found no items", send me the log: the AFI page layout needs a selector tweak (I could not load their pages from my workspace, so the parser was tested on sample HTML only).
