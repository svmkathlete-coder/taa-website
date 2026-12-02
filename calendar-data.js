// Single source for the built-in 2026-27 state calendar. Used by events, results and the admin panel.
// 'title' is the stable key (admin records and results match on it). Do not rename without migrating Firestore.
// Meet 10 (State Junior Championships, Hanumakonda, Sep 2026) now lives in Firestore as meet 18.
window.TAA_CALENDAR = [
    {"categoryYear": "2026", "title": "1. State Meet for Relay Teams", "fullTitle": "1. State Meet for Relay Teams", "venue": "Hanumakonda", "date": "MAR 2026", "fullDate": "March 15, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "2. State Athletics Championships for Federation Cup", "fullTitle": "2. State Athletics Championships for Federation Cup (U-20, Men, Women & Combined Events)", "venue": "Mulugu/Hanumakonda", "date": "APR 2026", "fullDate": "April 11 - 12, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "3. State Athletics Championship for All Age Groups", "fullTitle": "3. State Athletics Championship for All Age Groups(Jumps and Throws)", "venue": "Jangaon", "date": "MAY 2026", "fullDate": "May 10, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "4. State Athletics Sub-Jr, Juniors & All Age Groups", "fullTitle": "4. State Athletics Sub-Jr, Juniors & All Age Group Athletics Championships", "venue": "Gaudium School, Hyderabad", "date": "MAY 2026", "fullDate": "May 31, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "5. State Sub-Jr, Juniors & Men Athletics Championships", "fullTitle": "5. State Sub-Jr, Juniors (U12 to U20) & Men Athletics Championships", "venue": "Badradri Kothagudem", "date": "JUN 2026", "fullDate": "June 06 - 07, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "6. State Championships for Inter-State Nationals", "fullTitle": "6. State Championships for Inter-State Nationals(Men & Women) & U16, U18, U20", "venue": "Osmania University, Hyderabad", "date": "JUN 2026", "fullDate": "June 27 - 28, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "7. State All Age Groups Middle & Long Distance", "fullTitle": "7. State All Age Groups Middle & Long Distance Championship and Triathlon A,B,C", "venue": "Medak", "date": "JUL 2026", "fullDate": "July 19, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "8. National Javelin Day & South Zone Junior", "fullTitle": "8. National Javelin Day & South Zone Junior Championship & Youth Championship", "venue": "Hanumakonda/Khammam", "date": "AUG 2026", "fullDate": "August 07 - 08, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "9. Indian Athletics Series-13", "fullTitle": "9. Indian Athletics Series-13 (Seniors & Juniors)", "venue": "Hanumakonda", "date": "AUG 2026", "fullDate": "August 14, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "11. Coaching Camp for Jr.Nationals", "fullTitle": "11. Coaching Camp for Jr.Nationals, Open Nationals and U-23 Men & Women", "venue": "Hanumakonda", "date": "SEP 2026", "fullDate": "Sept 27 - Oct 21, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "12. State Sub-Jr Athletics Championships", "fullTitle": "12. State Sub-Jr Athletics Championships (10, 12, 14 Age groups)", "venue": "Komurambheem Asifabad", "date": "OCT 2026", "fullDate": "October 04, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "13. State Sub-Jr & Juniors Open", "fullTitle": "13. State Sub-Jr & Juniors Open Athletics Championships", "venue": "Nizamabad", "date": "NOV 2026", "fullDate": "November 21 - 22, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "14. State Sub Jr. and Junior Athletics", "fullTitle": "14. State Sub Jr. and Junior Athletics Championships(8, 10, 12, 14, 16, 18, 20 Age groups)", "venue": "Bhupalapally", "date": "DEC 2026", "fullDate": "December 6 - 7, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "15. State Selection Trials for Cross Country", "fullTitle": "15. State Selection Trials for Cross Country Nationals", "venue": "Narayanpet", "date": "DEC 2026", "fullDate": "December 20, 2026", "isLive": false},
    {"categoryYear": "2026", "title": "16. State Relay Championships (All Groups)", "fullTitle": "16. State Relay Championships for All Age groups (4x100, 4x400, 4x100 Mixed, 4x400 Mixed)", "venue": "IIT Hyderabad", "date": "JAN 2027", "fullDate": "January 10, 2027", "isLive": false},
    {"categoryYear": "2026", "title": "17. State Sub Juniors and Juniors Athletics", "fullTitle": "17. State Sub Juniors and Juniors Athletics Championship", "venue": "Karimnagar", "date": "FEB 2027", "fullDate": "February 07, 2027", "isLive": false}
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
