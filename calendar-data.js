// Single source for the built-in 2026-27 state calendar. Used by events, results and the admin panel.
// 'title' is the stable key (admin records and results match on it). Do not rename without migrating Firestore.
// 2024 and 2025 seasons are past meets: status Completed, with the cleaned results sheet in /results.
// Meet 10 (State Junior Championships, Hanumakonda, Sep 2026) now lives in Firestore as meet 18.
// Jangaon (10 May) and Kothagudem (6-7 Jun) were on the tentative schedule but not conducted, so they are removed. Upcoming meets stay as scheduled until the association confirms them.
window.TAA_CALENDAR = [
    {"categoryYear": "2026", "title": "1. State Meet for Relay Teams", "fullTitle": "1. State Meet for Relay Teams", "venue": "J.N. Stadium, Hanumakonda", "date": "MAR 2026", "fullDate": "March 15, 2026", "isLive": false, "resultsPdf": "results/2026/3rd-state-relay-carnival-hanumakonda-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "2. State Athletics Championships for Federation Cup", "fullTitle": "2. State Athletics Championships for Federation Cup (U-20, Men, Women & Combined Events)", "venue": "J.N. Stadium, Hanumakonda", "date": "APR 2026", "fullDate": "April 11 - 12, 2026", "isLive": false, "resultsPdf": "results/2026/state-fed-cup-u20-senior-hanumakonda-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "4. State Athletics Sub-Jr, Juniors & All Age Groups", "fullTitle": "4. State Athletics Sub-Jr, Juniors & All Age Group Athletics Championships", "venue": "Gaudium Sportopia School, Kollur, Hyderabad", "date": "JUL 2026", "fullDate": "July 12, 2026", "isLive": false, "resultsPdf": "results/2026/12th-state-sub-junior-junior-open-kolluru-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "6. State Championships for Inter-State Nationals", "fullTitle": "6. State Championships for Inter-State Nationals(Men & Women) & U16, U18, U20", "venue": "Osmania University, Hyderabad", "date": "JUN 2026", "fullDate": "June 11 - 12, 2026", "isLive": false, "resultsPdf": "results/2026/12th-state-men-women-juniors-osmania-university-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "7. State All Age Groups Middle & Long Distance", "fullTitle": "7. State All Age Groups Middle & Long Distance Championship and Triathlon A,B,C", "venue": "Indira Gandhi Stadium, Medak", "date": "JUL 2026", "fullDate": "July 18, 2026", "isLive": false, "resultsPdf": "results/2026/4th-state-middle-long-distance-medak-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "8. National Javelin Day & South Zone Junior", "fullTitle": "8. National Javelin Day & South Zone Junior Championship & Youth Championship", "venue": "J.N. Stadium, Hanumakonda", "date": "AUG 2026", "fullDate": "August 07 - 08, 2026", "isLive": false, "resultsPdf": "results/2026/5th-national-javelin-day-kids-youth-hanumakonda-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "19. 12th Telangana State Junior (South Zone) Athletics Championships", "venue": "J.N. Stadium, Hanumakonda", "date": "AUG 2026", "fullDate": "August 26 - 27, 2026", "isLive": false, "status": "Completed"},
    {"categoryYear": "2026", "title": "18. 12th Telangana State Junior Athletics Championships", "venue": "J.N. Stadium, Hanumakonda", "date": "SEP 2026", "fullDate": "September 26 - 27, 2026", "isLive": false, "status": "Completed", "resultsPdf": "results/2026/12th-state-junior-championships-hanumakonda-2026.pdf"},
    {"categoryYear": "2026", "title": "9. Indian Athletics Series-13", "fullTitle": "9. Indian Athletics Series-13 (Seniors & Juniors)", "venue": "Hanumakonda", "date": "AUG 2026", "fullDate": "August 14, 2026", "isLive": false, "status": "Completed", "resultsPdf": "https://indianathletics.in/wp-content/uploads/2026/08/Final-Results__Indian-Athletics-Series-%E2%80%93-13-.pdf", "resultsCredit": "Indian Athletics"},
    {"categoryYear": "2026", "title": "11. Coaching Camp for Jr.Nationals", "fullTitle": "11. Coaching Camp for Jr.Nationals, Open Nationals and U-23 Men & Women", "venue": "Hanumakonda", "date": "SEP 2026", "fullDate": "Sept 27 - Oct 21, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "12. State Sub-Jr Athletics Championships", "fullTitle": "12. State Sub-Jr Athletics Championships (10, 12, 14 Age groups)", "venue": "TW Model Sports School (Girls), Komarambheem Asifabad", "date": "OCT 2026", "fullDate": "October 11, 2026", "isLive": false, "resultsPdf": "results/2026/12th-state-sub-junior-asifabad-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "13. State Sub-Jr & Juniors Open", "fullTitle": "13. State Sub-Jr & Juniors Open Athletics Championships", "venue": "CTC Ground, Nizamabad", "date": "NOV 2026", "fullDate": "November 30 - December 1, 2026", "isLive": false, "status": "Completed", "resultsPdf": "results/2026/12th-state-sub-junior-junior-open-nizamabad-2026.pdf"},
    {"categoryYear": "2026", "title": "15. 12th Telangana State Cross Country Championships", "fullTitle": "15. 12th Telangana State Cross Country Championships", "venue": "Narayanpet", "date": "DEC 2026", "fullDate": "December 6, 2026", "isLive": false, "resultsPdf": "results/2026/12th-state-cross-country-championships-narayanpet-2026.pdf", "status": "Completed"},
    {"categoryYear": "2026", "title": "16. State Relay Championships (All Groups)", "fullTitle": "16. State Relay Championships for All Age groups (4x100, 4x400, 4x100 Mixed, 4x400 Mixed)", "venue": "IIT Hyderabad", "date": "JAN 2027", "fullDate": "January 10, 2027", "isLive": false},
    {"categoryYear": "2026", "title": "17. State Sub Juniors and Juniors Athletics", "fullTitle": "17. State Sub Juniors and Juniors Athletics Championship", "venue": "Karimnagar", "date": "FEB 2027", "fullDate": "February 07, 2027", "isLive": false},
    {"categoryYear": "2024", "title": "1. 3rd Telangana State Sprints, Middle & Long Distance Athletics Meet", "venue": "S.V. Degree College Grounds, Suryapet", "date": "APR 2024", "fullDate": "April 28, 2024", "isLive": false, "status": "Completed", "resultsPdf": "results/2024/3rd-state-sprints-middle-long-distance-suryapet-2024.pdf"},
    {"categoryYear": "2024", "title": "2. Telangana State Kids Athletics Championships (Under 8, 10 & 12 Years)", "venue": "Pullela Gopichand Academy, Gachibowli, Hyderabad", "date": "JUL 2024", "fullDate": "July 07, 2024", "isLive": false, "status": "Completed", "resultsPdf": "results/2024/state-kids-athletics-championships-hyderabad-2024.pdf"},
    {"categoryYear": "2024", "title": "3. 10th Telangana State U-12, U-23, Senior Men & Women Championships", "venue": "Indira Gandhi Stadium, Medak", "date": "AUG 2024", "fullDate": "August 17 - 18, 2024", "isLive": false, "status": "Completed", "resultsPdf": "results/2024/10th-state-u12-u23-senior-championships-medak-2024.pdf"},
    {"categoryYear": "2024", "title": "4. 10th Telangana State Junior Athletics Championships (Under 14, 16, 18 & 20) - Osmania University", "venue": "Osmania University, Hyderabad", "date": "SEP 2024", "fullDate": "September 19 - 20, 2024", "isLive": false, "status": "Completed", "resultsPdf": "results/2024/10th-state-junior-championships-osmania-university-day2-2024.pdf"},
    {"categoryYear": "2024", "title": "5. 10th Telangana State Junior Athletics Championships (Under 14, 16, 18 & 20)", "venue": "J.N. Stadium, Hanumakonda", "date": "OCT 2024", "fullDate": "October 07 - 08, 2024", "isLive": false, "status": "Completed"},
    {"categoryYear": "2024", "title": "6. 10th Telangana State Sub Junior Athletics Championships", "venue": "Sri Ushodaya High School, Mancherial", "date": "DEC 2024", "fullDate": "December 01, 2024", "isLive": false, "status": "Completed", "resultsPdf": "results/2024/10th-state-sub-junior-championships-mancherial-2024.pdf"},
    {"categoryYear": "2024", "title": "7. 10th Telangana State Cross Country Championships", "venue": "Kalwakurthy, Nagarkurnool", "date": "DEC 2024", "fullDate": "December 22, 2024", "isLive": false, "status": "Completed", "resultsPdf": "results/2024/10th-state-cross-country-championships-2024.pdf"},
    {"categoryYear": "2025", "title": "1. 11th Telangana State Youth Championships, U14 Triathlon, 400m, Jumps & Throws (All Age Groups)", "venue": "Osmania University Athletics Grounds, Hyderabad", "date": "FEB 2025", "fullDate": "February 18 - 19, 2025", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/11th-state-youth-championships-hyderabad-2025.pdf"},
    {"categoryYear": "2025", "title": "2. Telangana State 100m, 400m & Javelin Throw Meet (All Age Groups)", "venue": "Gaudium Sportopia School, Kolluru, Hyderabad", "date": "MAR 2025", "fullDate": "March 23, 2025", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/state-100m-400m-javelin-meet-hyderabad-2025.pdf"},
    {"categoryYear": "2025", "title": "3. 11th Telangana State Sub Junior Athletics Championships (Under 8, 10 & 12)", "venue": "Zimkhana Grounds, Secunderabad", "date": "JUN 2025", "fullDate": "June 01, 2025", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/11th-state-sub-junior-championships-secunderabad-2025.pdf"},
    {"categoryYear": "2025", "title": "4. Telangana State Triathlon (A, B, C) for U14 & Sub Junior Athletics", "venue": "J.N. Stadium, Hanumakonda", "date": "JUL 2025", "fullDate": "July 06, 2025", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/state-triathlon-sub-junior-hanumakonda-2025.pdf"},
    {"categoryYear": "2025", "title": "5. 11th Telangana State Junior & Senior Athletics Championships", "venue": "J.N. Stadium, Hanumakonda", "date": "AUG 2025", "fullDate": "August 03 - 04, 2025", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/11th-state-junior-senior-championships-hanumakonda-2025.pdf"},
    {"categoryYear": "2025", "title": "6. 4th National Javelin Day Celebrations & Kids Athletics", "venue": "Mini Stadium, Dharmakancha, Jangaon", "date": "AUG 2025", "fullDate": "August 07, 2025", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/4th-national-javelin-day-kids-athletics-jangaon-2025.pdf"},
    {"categoryYear": "2025", "title": "7. 11th Telangana State Junior Athletics Championships", "venue": "Mahabubnagar Stadium, Mahabubnagar", "date": "AUG 2025", "fullDate": "August 30 - 31, 2025", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/11th-state-junior-championships-mahabubnagar-2025.pdf"},
    {"categoryYear": "2025", "title": "8. 11th Telangana State Sub Junior Athletics Championships (Adilabad)", "venue": "Indira Priyadarshini Stadium, Adilabad", "date": "JAN 2026", "fullDate": "January 18, 2026", "isLive": false, "status": "Completed", "resultsPdf": "results/2025/11th-state-sub-junior-championships-adilabad-2026.pdf"}
];

// Helpers shared by the events and results pages: put meets in date order and number them 1, 2, 3 ... for display.
// The stored title (with its old number) stays the key; only the copy shown on screen is renumbered.
window.TAA_CAL = {
    MONTHS: ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"],
    sortKey: function (m) {
        var iso = /^\d{4}-\d{2}-\d{2}/.exec(String(m.startDate || ""));
        if (iso) return iso[0];
        var p = String(m.date || "").trim().split(/\s+/);
        var mi = this.MONTHS.indexOf((p[0] || "").slice(0, 3).toUpperCase());
        var yr = parseInt(p[1], 10) || parseInt(m.categoryYear, 10) || 9999;
        var dm = /(\d{1,2})/.exec(String(m.fullDate || "").replace(/^[A-Za-z]+\.?\s*/, ""));
        var day = dm ? parseInt(dm[1], 10) : 1;
        return yr + "-" + String((mi < 0 ? 12 : mi + 1)).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    },
    tidy: function (list) {
        var self = this;
        return list.slice().sort(function (a, b) { return self.sortKey(a).localeCompare(self.sortKey(b)); })
            .map(function (m, i) {
                var c = Object.assign({}, m);
                c.title = (i + 1) + ". " + String(m.title || "").replace(/^\d+\.\s*/, "");
                c.origTitle = m.title;
                return c;
            });
    }
};

// Date helpers shared by the home page and the meet pages.
window.TAA_CAL.range = function (m) {
    var mo = this.MONTHS, t = String(m.fullDate || "");
    var r = /([A-Za-z]+)\.?\s+(\d{1,2})(?:\s*-\s*(?:([A-Za-z]+)\.?\s+)?(\d{1,2}))?,\s*(\d{4})/.exec(t);
    if (!r) { var k = this.sortKey(m).split("-"); var d0 = new Date(+k[0], +k[1] - 1, +k[2], 7, 0); return { start: d0, end: new Date(+k[0], +k[1] - 1, +k[2], 23, 59) }; }
    var y = +r[5], m1 = Math.max(0, mo.indexOf(r[1].slice(0, 3).toUpperCase())), d1 = +r[2];
    var m2 = r[3] ? Math.max(0, mo.indexOf(r[3].slice(0, 3).toUpperCase())) : m1, d2 = r[4] ? +r[4] : d1;
    return { start: new Date(y, m1, d1, 7, 0), end: new Date(y, m2, d2, 23, 59) };
};
window.TAA_CAL.upcoming = function (list, now) {
    var self = this, n = now || new Date();
    return list.filter(function (m) { return m.status !== "Cancelled" && m.status !== "Completed" && self.range(m).end >= n; })
        .sort(function (a, b) { return self.range(a).start - self.range(b).start; });
};

// The 33 districts, in alphabetical order, for display.
window.TAA_DISTRICTS = ["Adilabad","Bhadradri Kothagudem","Hanumakonda","Hyderabad","Jagtial","Jangaon","Jayashankar Bhupalpally","Jogulamba Gadwal","Kamareddy","Karimnagar","Khammam","Komaram Bheem Asifabad","Mahabubabad","Mahabubnagar","Mancherial","Medak","Medchal-Malkajgiri","Mulugu","Nagarkurnool","Nalgonda","Narayanpet","Nirmal","Nizamabad","Peddapalli","Rajanna Sircilla","Ranga Reddy","Sangareddy","Siddipet","Suryapet","Vikarabad","Wanaparthy","Warangal","Yadadri Bhuvanagiri"];

// Seasons run from March to February: a meet in January 2027 belongs to season 2026-27.
window.TAA_CAL.seasonOf = function (d) { var t = new Date(d); if (isNaN(t)) return null; return String(t.getMonth() >= 2 ? t.getFullYear() : t.getFullYear() - 1); };
window.TAA_CAL.seasonLabel = function (y) { return y + "\u2013" + String(+y + 1).slice(2); };
window.TAA_CAL.seasonSpan = function (y) { return "March " + y + " \u2013 February " + (+y + 1); };
