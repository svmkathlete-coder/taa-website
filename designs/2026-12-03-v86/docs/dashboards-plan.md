# Dashboards redesign plan (2 Dec 2026)

Status: design only, preview boards. Nothing is built or live. Sai asked for each dashboard to be redesigned separately with its own features, and left the order to Claude.

## Order of work
1. Shared look for all six (sidebar, top bar, bell, read-only identity, "Design preview" strip). Built with the Athlete dashboard.
2. Athlete (done, board "DashAthlete")
3. District secretary (done, board "DashDistrict"; moved up after Sai's entry-flow message)
4. Coach (done, board "DashCoach")
5. Official (done, board "DashOfficial")
6. Technical Chairman (done, board "DashTC")
7. Admin (done, three boards: "DashAdminPeople", "DashAdminMeets", "DashAdminSite")
Then: mobile pass for all boards, real Telugu.

## What the live dashboards have today (read from the repo)
- Athlete: official meet performances, link active coach, coaching history, verified identity (read only), change of district, contact preferences.
- Coach: athlete roster, coaching credentials with upload, verified identity, contact preferences.
- Official: meet assignments, technical credentials with upload, verified identity, contact preferences.
- District: pending registrations (approve/reject), approved athletes, coaches, officials, active event registrations, add or edit athlete entries, submitted entries, update office bearers.
- Admin: create institutional accounts, academies, master registration directory, district change requests, date of birth verification, home page content, competitions (create, edit, calendar), EMM export, entry rules and age cut-off, online entry management, live meet manager, results import and publisher, circulars, media.

## What other federations' portals add (checked)
- England Athletics myAthletics: digital registration card, contact and email preferences, member benefits. https://www.englandathletics.org/take-part/athlete-registration/benefits/
- Scottish Athletics: family accounts, entries and membership in one place; coaches and officials see courses and qualifications and complete a record of experience; officials export an annual record. https://www.scottishathletics.org.uk/about/help-with-our-online-systems
- USATF coaches registry: public status needs current membership, background screen, safe-sport training (valid 365 days) and coach certification, shown as green or not. https://usatf.org/programs/coaches/coaches-registry

## Athlete dashboard (designed)
Views: Home, My meets, My results, My coach, My profile, Change of district.
New compared with today: registration card with QR for the call room; profile completeness; meet entries and entry confirmation; bib and report time once published; personal bests and progression chart; "something missing?" for missing results; coach safe-sport status; privacy switches (public profile, photo, coach, rankings; under 12 never ranked); document status; transfer tracker with the 3-year rule and the old district's no-objection; notifications bell.
Open: whether the registration card QR should open a public verification page.

## Coach dashboard (designed, board "DashCoach")
Views: Home, My athletes (with athlete detail), Credentials, Find a coach listing, Coach ranking, Learning, My profile.
- Home: athletes linked, link requests waiting, meets this season, credentials needing renewal; what is new; status card.
- My athletes: accept or decline link requests; roster by age group; athlete detail (personal bests, results, private notes, unlink). Coaches never make entries; the district does. Only athletes the coach has confirmed count for coach ranking. Contact details of under-18 athletes stay with the parent.
- Credentials: Indian Athletics registration, coaching certificate, safeguarding training, code of conduct; the listing is green when all four are current; first aid optional. Admin checks uploads.
- Find a coach listing: show/hide switch, accept introduction requests (TAA passes contact to the parent only after the coach says yes), event groups, one line about the coach, preview of the public card. Phone and email never shown publicly.
- Coach ranking: points from confirmed athletes' results (scale to be set by TAA), overall and per age group.
Open: points scale; whether Admin freezes the season ranking at season end.

## Official dashboard (designed, board "DashOfficial")
Views: Home, My assignments, Availability, Credentials and level, Record of experience, My profile.
- Assignments are given by the Technical Chairman; the official accepts or declines. Travel and stay are handled by the organising committee.
- Availability per upcoming meet, plus standing preferences (travel, multi-day, preferred roles).
- Credentials: technical licence, Indian Athletics registration, safeguarding training, code of conduct, optional seminars. Level (District, State, National) is set only by the Technical Chairman.
- Record of experience: days officiated per season and all time, volunteer hours from confirmed duties, downloadable season record. Days are added only after the Technical Chairman confirms attendance.

## Technical Chairman dashboard (designed, board "DashTC")
Views: Home, Official roster, Nominations (with a panel builder per meet), Attendance, Results to confirm, Programme checks, Levels and seminars, My profile.
- Roster: all officials by district, level, roles, private rating, credential status; filters and search. Ratings never shown to officials or the public.
- Nominations: needed/accepted/declined per meet; panel builder by role with suggested available officials at the right level; checks (referees State level or above, no double booking, safeguarding dates); fair spread across districts; Excel and PDF download; notify selected.
- Attendance: confirm who worked after a meet; only confirmed days enter an official's record; private rating and note.
- Results to confirm: results imported from the meet software wait for the chairman; checks flag wind over 2.0, marks out of range, athletes not entered; confirm or send back; then Admin publishes.
- Programme checks: draft timetable tested against rules (90 min between sprint rounds, 400m right after 100m, no time-basis progression in sprints, age cut-off). Rules come from Sai's saved scheduling preferences; to confirm they are TAA-wide.
- Levels and seminars: approve level requests (District, State, National) after experience and seminar; add seminars.
- Only Admin and the Technical Chairman can write staff records; every change is logged.
Open: confirm that programme rules apply to all TAA meets; who publishes results (chairman confirms, Admin publishes).

## Admin dashboard (designed, three boards)
- People: Registrations (Admin approves in 7 to 15 days; duplicate check by Aadhaar hash and Indian Athletics ID), Date of birth checks (locked after approval; changes need a reason), Transfers (3-year rule, old district's answer, remind after 15 days), Accounts and academies.
- Meets: Competitions (by season, age cut-off, caps), Entries (per district and academy, no double entry, reopen for correction, export for meet software), Live meet manager, Results to publish (import, chairman confirms, Admin publishes), National and international results (staff only, with source).
- Site and office: Circulars (linked to a meet, read status), Media and home page, Downloads and honours (nominations), Safeguarding inbox (restricted, Admin only), Audit trail (who, when, old value).
Open: safeguarding officer name and contact; who adds national and international results.

- Technical Chairman: official roster and ratings; nominations per meet; results awaiting confirmation; notify selected officials.

## District dashboard (redesigned in full, board "DashDistrict")
Sai's decisions (2 Dec 2026):
- Ages and age groups are worked out automatically from the verified date of birth; nobody updates them by hand.
- The secretary's dashboard lists every athlete registered under the district.
- Entries are sent from a competition page: circular (PDF), guidelines, meet details, age brackets, then pick age group and gender. The district's athletes who fit (age on the meet's cut-off date, and gender) are listed. A search by athlete ID finds an athlete and fills in surname, full name, father's name, gender and date of birth; the secretary selects the athlete and ticks the events.
Earlier decisions that the redesign now follows:
- Admin approves registrations (7 to 15 days), not the district. The district sees them as read-only "New registrations" with status. (The live dashboard still has Approve/Reject buttons; the design removes them.)
- Athletes at academies stay on the district list with the academy shown; an entry comes from the academy or the district, never both (locked row in the entry page).
- Places per district and per academy are set per meet (shown as "3 of 40").
- No relay entries; relay teams are confirmed at the meet. (Removed from the design.)
- Meets are grouped by season (March to February).
- Age cut-off: 31 December of the year (international rule), or the nationals' end date, or the state meet's end date.
Views: Home, Athletes, Coaches and officials, New registrations, Meets and entries (with the competition entry page), Circulars (with read status), Send results, Transfers (no-objection), Office bearers.
Also: the entry sheet can be downloaded; entries are reused for the meet software (EMM) export.
Sample values still to confirm: age brackets, event limit, number of places.
Athlete dashboard also shows "Age group this season (worked out from date of birth)".

Office bearers (Sai, 3 Dec 2026): the secretary can add pictures of the district's office bearers and update their details. Designed as a card per person with photo upload and crop guidance, edit, remove, add member, a preview of the public page, and a record of who changed what. Open point: the live page requires photos only for the president, secretary and treasurer; the design lets every member have a photo, with the top three required. Please confirm.

## Gap check against the live repo (3 Dec 2026)
Compared the six live dashboards (athlete, coach, official, district, technical-chairman, taa-admin) with the redesigns. Missing from the designs, to add:

Athlete: blood group in identity; DOB verification states (waiting / not submitted / sent back / verified) with resubmit of date and certificate (check wording); historical coaching record with coach AFI UID, period and status.
Coach: specialization, years of experience, academy or place, blood group, date of birth, primary level in profile and credentials.
Official: primary role, district affiliation, blood group, date of birth in profile.
District: athlete roster columns AFI UID, event, academy, contact; District Results tab (live tab exists; design has Send results only); office bearers phone and email per person; edit and remove entries; entries show "entered by" when academy or district.
Technical Chairman: roster needs UID and phone; nomination list needs manual role text, mobile number, selection tick and reorder up/down; Excel and PDF with S.No order.
Admin (largest gaps):
- Create institutional account form: role (District Secretary, Technical Chairman, Academy, Master Admin), district, name, email, generated password, email credentials.
- AFI auto-bot: nightly sync of circulars, press releases, national registration; force manual sync. (Decide: keep?)
- Website CMS: news ticker with link, featured article, top athletes marquee by athlete IDs, photo album and video URLs, wipe and push live.
- Institution manager: state executive body (President, Working President, General Secretary, Treasurer), history and constitution, public contact info, edit each district association's body.
- Competition create and edit: season, start and end date, venue, status (scheduled, postponed, cancelled, completed).
- Registration control: EMM export settings (date format, header row, event numbers, team initials, bib start, same-name handling, give bibs); entry rules (age cut-off choice, max events, max athletes per district per event, per academy per event, combined events, DOB verified required); entry deadline and portal open/close.
- Live meet manager: master meet documents (start lists, rejected athletes, bib list, event-wise list, day-wise results, complete results), multi-day schedule, live results page link, live stream link.
- Results: template download, check file, save, imported list, publisher and archives with link to event page and public status.
- Circulars: state or national, category (Events, AGM, Technical, General), number, issue date, PDF upload or link.
- Media: type (photo gallery, video, press release, press article), date, level, issued by, topic, publisher, photo count, cover image, link, summary; filters on the published list.
- Member database: edit profile.
Discrepancy to decide: live entry limits are per event (max athletes per district in one event, per academy in one event). The district design shows total places per meet ("3 of 40"). Need Sai's answer on which is right.

### Gap fixes added to the boards (3 Dec 2026, later)
Added: Admin create-account form; Entry rules and meet-software export page; richer competitions (status, create form); live meet documents and schedule; results template and check; circular and media fields; Website content; Institution; AFI check. Athlete blood group and DOB states; coach, official and TC identity and roster fields; TC nomination list with order; district athlete roster columns and District results tab.
Still open: per-event limits (live) versus total places (design); live stream link; National registration engine dropped (AFI has no listing page for it).

## AFI check (built as a draft, not installed)
Finding: the live "AFI Auto-Bot" tab was a placeholder (button showed an alert; "Active, last sync today 00:00" was typed text). No bot existed.
Draft in /home/claude/afi-bot (to move into the repo only with Sai's OK): nightly GitHub Actions job (free, 00:00 IST) reads indianathletics.in/circulars/ and /news-press-releases/ (public pages, 2 requests, identifies itself, respects robots.txt); saves new items to Firestore `afi_pending`; Admin approves in the AFI tab, which copies into `circulars` or `press_releases` with source AFI. Nothing auto-publishes. First run hides items older than 45 days. Failures show in the tab and GitHub emails the office.
To install: copy tools/afi-sync and the workflow, replace taa-admin.html with the new version, add two Firestore rules (admin only), add a GitHub secret FIREBASE_SERVICE_ACCOUNT, run the workflow once. Parser was tested on sample HTML only; AFI's real HTML could not be loaded from the workspace, so the first real run may need a selector tweak.

## Decisions (3 Dec 2026, morning)
- Entry limits are set per competition by the association (fields on each meet's rules page: most events per athlete, most athletes per district and per academy in one event, etc.). No fixed limit for all meets. The district entry page reads the limit from the meet.
- YouTube / live stream link: undecided; kept as an optional field for now.

## Mobile pass (started)
Phone-width (390px) versions published for Home, Live, Results, Events and Join (boards "... phone"). Menu button opens a full-width list; grids stack; large type is scaled down; footer in one column; no sideways scrolling. Still to do: the other public pages, the six dashboards on phone (sidebar becomes a bottom bar or a menu), and the Join form's sample names (pre-existing "Meghana Yadav" placeholders should become plain placeholders).

## Mobile pass, update (3 Dec 2026, midday)
Phone (390px) versions now exist for all 24 public pages and all eight dashboard boards (athlete, district, coach, official, technical chairman, three admin boards). Dashboards on a phone: the sidebar becomes a scrolling tab strip under the top bar, cards stack, tables scroll sideways inside their own box. Not tested on a real phone. Next: real Telugu (and Hindi labels), then final review before anything is built.
Live site check (3 Dec): home, join, results, events and profiles load with no errors; header and navigation could not be confirmed from a text fetch (likely added by script). robots.txt, sitemap.xml and login page could not be fetched from here. The scheduled health check failed because that task had no permission to fetch the site.

## Priority change (3 Dec 2026, 10:56)
Sai: Telugu translations come later; getting the site published is the priority now.
Telugu status for later: approach agreed (everyday spoken Telugu with common English terms in Telugu letters; Sai reviews a side-by-side list). A partial dictionary exists in the workspace (about 170 of about 470 strings for Home, Join, Events, Results, Live), not yet applied to any board.
Join form placeholders now read "First name" / "Last name".
Next: plan the build and publish order for the live site (design is still preview only; nothing goes live without Sai's approval).
